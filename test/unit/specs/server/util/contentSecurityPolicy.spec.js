import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import {
	getPageNonce,
	getPolicy,
	getReportOnlyHeaders,
} from '#server/util/contentSecurityPolicy';

const NONCE = 'abcdefghijklmnopqrstuv';
const CONFIG = {
	auth0: { domain: 'login.kiva.org' },
	btTokenKey: 'production_abc_def',
	graphqlUri: 'https://marketplace-api.k1.kiva.org/graphql',
	optimizelyProjectId: '123',
	paypal: { url: 'www.paypal.com' },
	photoPath: 'https://www.kiva.org/img/',
	sentryURI: 'https://key@o7540.ingest.sentry.io/1201288',
	snowplowUri: 'webhooks.matia.io/snowplow/123',
	stellateGraphqlUri: 'https://kiva.stellate.sh/',
};

// The monolith's CspReportCollector drops a request body over this size
const COLLECTOR_MAX_BODY_BYTES = 262144;
// Generous: one page load on www sent 14
const REPORTS_PER_BATCH = 50;
// Room for the other fields of a report, on top of the policy
const REPORT_OVERHEAD_BYTES = 1000;

function getDirective(policy, name) {
	return policy.split('; ').find(directive => directive.startsWith(`${name} `))?.split(' ').slice(1);
}

describe('contentSecurityPolicy.js', () => {
	describe('getPolicy', () => {
		it('allows scripts by host and nonce, without the unsafe keywords', () => {
			const policy = getPolicy(CONFIG, NONCE);

			expect(getDirective(policy, 'script-src')).toContain(`'nonce-${NONCE}'`);
			expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|strict-dynamic/);
		});

		it('reduces configured URLs to their origin', () => {
			const policy = getPolicy(CONFIG, NONCE);

			expect(getDirective(policy, 'connect-src')).toEqual(expect.arrayContaining([
				'https://login.kiva.org',
				'https://marketplace-api.k1.kiva.org',
				'https://kiva.stellate.sh',
				'https://webhooks.matia.io',
				'https://o7540.ingest.sentry.io',
			]));
			expect(getDirective(policy, 'frame-src')).toContain('https://a123.cdn.optimizely.com');
			expect(getDirective(policy, 'form-action')).toEqual([
				"'self'", 'https://login.kiva.org', 'https://www.paypal.com',
			]);
		});

		it('allows the onload handler of the Typekit link by its hash', () => {
			const [, handler] = readFileSync('src/App.vue', 'utf8').match(/onload: '(.*)'/);
			const hash = createHash('sha256').update(handler).digest('base64');

			expect(getDirective(getPolicy(CONFIG, NONCE), 'script-src-attr')).toContain(`'sha256-${hash}'`);
		});

		it('skips hosts that are not configured', () => {
			expect(getPolicy({}, NONCE)).not.toMatch(/null|undefined/);
		});

		it.each([
			['production_abc_def', 'https://api.braintreegateway.com'],
			['sandbox_abc_def', 'https://api.sandbox.braintreegateway.com'],
		])('uses the Braintree hosts that match the %s token key', (btTokenKey, host) => {
			expect(getDirective(getPolicy({ ...CONFIG, btTokenKey }, NONCE), 'connect-src')).toContain(host);
		});

		it('is short enough for the collector to accept the reports of a whole page in one request', () => {
			const batchBytes = REPORTS_PER_BATCH * (getPolicy(CONFIG, NONCE).length + REPORT_OVERHEAD_BYTES);

			expect(batchBytes).toBeLessThan(COLLECTOR_MAX_BODY_BYTES);
		});
	});

	it('reports to the monolith endpoint through both reporting mechanisms', () => {
		const headers = getReportOnlyHeaders(CONFIG, NONCE);

		expect(headers['Content-Security-Policy-Report-Only'])
			.toContain('report-uri /ajax/cspReport; report-to csp-endpoint');
		expect(headers['Reporting-Endpoints']).toBe('csp-endpoint="/ajax/cspReport"');
	});

	describe('getPageNonce', () => {
		it('is the same for a path whatever its query string', () => {
			expect(getPageNonce('/lend/filter?b=1&a=2')).toBe(getPageNonce('/lend/filter'));
			expect(getPageNonce('/checkout')).not.toBe(getPageNonce('/lend/filter'));
		});

		it('needs no escaping in a header or an attribute, whatever the path', () => {
			expect(getPageNonce('/"><script>')).toMatch(/^[\w-]{22}$/);
		});
	});
});
