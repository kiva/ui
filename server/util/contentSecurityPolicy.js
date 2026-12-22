import { createHash } from 'crypto';

/*
 * Builds the Content-Security-Policy-Report-Only header, with the same rules and report endpoint as the monolith's
 * Kv\Security\ContentSecurityPolicy. To allow a new third-party host (including one a GTM tag loads), add it to the
 * matching directive below with the vendor and the reason, never as a wildcard unless the vendor requires one.
 *
 * Chrome repeats the whole policy in every report and sends all of a page's reports as one request, which the
 * monolith drops if it is over 256 KB, so keep the policy short.
 */

const NONCE_BYTES = 16;

const REPORT_GROUP = 'csp-endpoint';
// Same-origin path on www, handled by the monolith
const REPORT_PATH = '/ajax/cspReport';

const SELF = "'self'";

// Directives that are left out (style-src, font-src, media-src) are unrestricted, as there is no default-src
const DIRECTIVE_SOURCES = {
	'script-src': [
		SELF,
		'https://www.kiva.org', // First-party assets with hard-coded www URLs
		'https://cdn.optimizely.com', // Optimizely Web snippet
		'https://cdn.cookielaw.org', // OneTrust consent SDK
		'https://www.googletagmanager.com', // GTM container and gtag.js
		'https://static.hotjar.com', // Hotjar loader
		'https://script.hotjar.com', // Hotjar modules the loader fetches
		'https://connect.facebook.net', // Facebook pixel, loaded by GTM
		'https://cdn.jsdelivr.net', // Snowplow sp.js
		'https://www.google.com/recaptcha/', // reCAPTCHA Enterprise
		'https://www.gstatic.com/recaptcha/', // reCAPTCHA Enterprise
		'https://unpkg.com', // Leaflet and MapLibre, for KvMap
		'https://cdn.maptiler.com', // MapLibre, for KvMap
		'https://js.braintreegateway.com', // Braintree drop-in
		'https://assets.braintreegateway.com', // Braintree drop-in
		'https://www.paypalobjects.com', // PayPal button in the Braintree drop-in
		'https://*.paypal.com', // PayPal button and fraud data: Braintree's CSP docs require the wildcard
		'https://pay.google.com', // Google Pay button in the Braintree drop-in
	],
	'script-src-attr': [
		"'unsafe-hashes'", // Lets the hash below apply to an inline event handler
		"'sha256-uOkGXYJn57k2/SMrjFYlZKSGHv2ZU6eQ5PGYhp3vQ+g='", // onload of the Typekit stylesheet link in App.vue
	],
	'connect-src': [
		SELF,
		'https://cdn.optimizely.com', // Optimizely datafile
		'https://logx.optimizely.com', // Optimizely event logging
		'https://cdn.cookielaw.org', // OneTrust banner config
		'https://geolocation.onetrust.com', // OneTrust region lookup
		'https://*.google-analytics.com', // GA4 collect: regional subdomains, so Google requires a wildcard
		'https://*.analytics.google.com', // GA4 collect: same reason as above
		'https://www.googletagmanager.com', // gtag.js
		'https://*.hotjar.com', // Hotjar: vendor CSP docs require the wildcard
		'https://*.hotjar.io', // Hotjar: vendor CSP docs require the wildcard
		'wss://*.hotjar.com', // Hotjar websocket: vendor CSP docs require the wildcard
		'https://www.facebook.com', // Facebook pixel events
		'https://www.google.com/recaptcha/', // reCAPTCHA Enterprise
		'https://api.maptiler.com', // KvMap styles and tiles
		'https://*.braintree-api.com', // Braintree: vendor CSP docs require the wildcard
		'https://*.paypal.com', // PayPal in the Braintree drop-in: same reason as above
		'https://pay.google.com', // Google Pay
		'https://google.com/pay', // Google Pay
	],
	'img-src': [
		SELF,
		'data:',
		'blob:', // MapLibre
		'https://www.kiva.org', // First-party images with hard-coded www URLs
		'https://*.google-analytics.com', // GA4 pixel fallback, regional subdomains
		'https://www.googletagmanager.com', // GTM and gtag pixels
		'https://www.facebook.com', // Facebook pixel
		'https://cdn.cookielaw.org', // OneTrust banner logos
		'https://static.hotjar.com', // Hotjar assets
		'https://api.maptiler.com', // KvMap raster tiles
		'https://assets.braintreegateway.com', // Braintree drop-in card icons
		'https://checkout.paypal.com', // PayPal in the Braintree drop-in
		'https://www.paypalobjects.com', // PayPal button
	],
	'frame-src': [
		SELF,
		'https://www.googletagmanager.com', // GTM noscript iframe
		'https://www.facebook.com', // Facebook plugins
		'https://vars.hotjar.com', // Hotjar
		'https://www.google.com/recaptcha/', // reCAPTCHA Enterprise
		'https://recaptcha.google.com/recaptcha/', // reCAPTCHA Enterprise
		'https://assets.braintreegateway.com', // Braintree hosted card fields
		'https://*.paypal.com', // PayPal in the Braintree drop-in: vendor CSP docs require the wildcard
		'https://pay.google.com', // Google Pay
		'https://www.youtube.com', // Borrower and thanks page videos
		'https://player.vimeo.com', // 15 Years page videos
		'https://kiva.tfaforms.net', // FormAssembly campaign verification form
	],
	'worker-src': [
		SELF,
		'blob:', // MapLibre
	],
	'form-action': [SELF],
	'object-src': ["'none'"],
	'base-uri': [SELF],
	'frame-ancestors': [SELF],
};

const BRAINTREE_PRODUCTION_HOSTS = [
	'https://api.braintreegateway.com',
	'https://client-analytics.braintreegateway.com',
];
const BRAINTREE_SANDBOX_HOSTS = [
	'https://api.sandbox.braintreegateway.com',
	'https://client-analytics.sandbox.braintreegateway.com',
];

// Turns a configured URL or bare host (e.g. "login.kiva.org" or "https://key@o1.ingest.sentry.io/1") into its origin
function toOrigin(value) {
	if (!value) return null;
	try {
		return new URL(value.includes('//') ? value : `https://${value}`).origin;
	} catch {
		return null;
	}
}

// Environment-specific sources, read from the app config
function getConfigSources(config) {
	const braintreeHosts = config.btTokenKey?.startsWith('production_')
		? BRAINTREE_PRODUCTION_HOSTS
		: BRAINTREE_SANDBOX_HOSTS;
	const auth0 = toOrigin(config.auth0?.domain);
	const paypal = toOrigin(config.paypal?.url);
	// Iframe the Optimizely snippet keeps its cross-domain storage in
	const optimizelyStorage = config.optimizelyProjectId
		? `https://a${config.optimizelyProjectId}.cdn.optimizely.com`
		: null;

	return {
		'connect-src': [
			auth0,
			toOrigin(config.graphqlUri),
			toOrigin(config.stellateGraphqlUri),
			toOrigin(config.snowplowUri),
			toOrigin(config.sentryURI),
			...braintreeHosts,
		],
		'img-src': [toOrigin(config.photoPath)],
		'frame-src': [auth0, optimizelyStorage],
		'form-action': [auth0, paypal],
	};
}

// Derived from the path, so that a page and its ESI fragments get the same nonce from separate requests.
// Predictable, so only good for Report-Only: enforcing the policy needs a nonce that is random for each response.
export function getPageNonce(url) {
	const [path] = url.split('?');
	return createHash('sha256').update(path).digest().subarray(0, NONCE_BYTES)
		.toString('base64url');
}

export function getPolicy(config, nonce) {
	const configSources = getConfigSources(config);
	const directives = Object.entries(DIRECTIVE_SOURCES).map(([directive, sources]) => {
		const allSources = [
			...sources,
			...(directive === 'script-src' ? [`'nonce-${nonce}'`] : []),
			...(configSources[directive] ?? []).filter(Boolean),
		];
		return `${directive} ${[...new Set(allSources)].join(' ')}`;
	});

	return [
		...directives,
		// For browsers without the Reporting API; report-to takes precedence where it is supported
		`report-uri ${REPORT_PATH}`,
		`report-to ${REPORT_GROUP}`,
	].join('; ');
}

export function getReportOnlyHeaders(config, nonce) {
	return {
		'Content-Security-Policy-Report-Only': getPolicy(config, nonce),
		'Reporting-Endpoints': `${REPORT_GROUP}="${REPORT_PATH}"`,
	};
}
