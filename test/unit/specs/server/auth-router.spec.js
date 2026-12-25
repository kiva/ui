// @vitest-environment node
import express from 'express';
import session from 'express-session';
import authRouter from '#server/auth-router';

vi.mock('#server/util/log', () => ({
	info: vi.fn(),
	error: vi.fn(),
	warn: vi.fn(),
}));

const config = {
	host: 'www.kiva.org',
	auth0: {
		domain: 'login.kiva.org',
		serverClientID: 'server-client-id',
		serverCallbackUri: 'https://www.kiva.org/process-ssr-auth',
		apiAudience: 'https://api.kivaws.org/graphql',
		scope: 'openid',
	},
};

// Requests /ui-login from an app with the auth router mounted and returns the Auth0 authorize params
async function authorizeParams(query, headers = {}, routerConfig = config) {
	const app = express();
	app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
	app.use(authRouter(routerConfig));

	const server = await new Promise(resolve => {
		const listening = app.listen(0, () => resolve(listening));
	});
	try {
		const { port } = server.address();
		const response = await fetch(`http://localhost:${port}/ui-login?${query}`, { headers, redirect: 'manual' });
		const location = new URL(response.headers.get('location'));
		expect(`${location.origin}${location.pathname}`).toBe('https://login.kiva.org/authorize');
		return location.searchParams;
	} finally {
		server.close();
	}
}

// Sends each /ui-login query in one session, fails the login callback, and returns where the visitor ends up
async function failedLoginLocation(loginQueries, sessionData = {}) {
	const app = express();
	app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
	app.use((req, res, next) => {
		if (req.path === '/process-ssr-auth') {
			Object.assign(req.session, sessionData);
		}
		next();
	});
	app.use(authRouter(config));

	const server = await new Promise(resolve => {
		const listening = app.listen(0, () => resolve(listening));
	});
	try {
		const origin = `http://localhost:${server.address().port}`;
		let cookie = '';
		await loginQueries.reduce(async (previous, query) => {
			await previous;
			const login = await fetch(`${origin}/ui-login?${new URLSearchParams(query)}`, {
				headers: { cookie },
				redirect: 'manual',
			});
			cookie = login.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
		}, Promise.resolve());

		const finished = await fetch(`${origin}/process-ssr-auth?code=code&state=bad`, {
			headers: { cookie },
			redirect: 'manual',
		});
		return finished.headers.get('location');
	} finally {
		server.close();
	}
}

describe('auth-router /ui-login', () => {
	beforeEach(() => {
		vi.stubEnv('UI_AUTH0_CLIENT_SECRET', 'secret');
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('sends each Kiva login option with and without the ext- prefix', async () => {
		const params = await authorizeParams(
			'ssoRedirect=oidc-managed-lending&kivaCorpPartner=true&partnerContentId=partner-page&earnBadge=true',
			{ cookie: 'opt_in_comms=1' },
		);

		expect(params.get('ssoRedirect')).toBe('oidc-managed-lending');
		expect(params.get('ext-ssoRedirect')).toBe('oidc-managed-lending');
		expect(params.get('kiva_corp_partner')).toBe('true');
		expect(params.get('ext-kiva_corp_partner')).toBe('true');
		expect(params.get('partnerContentId')).toBe('partner-page');
		expect(params.get('ext-partnerContentId')).toBe('partner-page');
		expect(params.get('optInComms')).toBe('1');
		expect(params.get('ext-optInComms')).toBe('1');
		expect(params.get('earn_badge')).toBe('true');
		expect(params.get('ext-earn_badge')).toBe('true');
		expect(params.get('screen_hint')).toBe('signup');
		expect(params.has('login_hint')).toBe(false);
	});

	it('opens signup with screen_hint and no login_hint for autoPage without a kvu cookie', async () => {
		const params = await authorizeParams('autoPage=true');

		expect(params.get('screen_hint')).toBe('signup');
		expect(params.has('login_hint')).toBe(false);
		expect(params.has('ext-kiva_login_hint')).toBe(false);
	});

	it('opens signup with screen_hint for a signUp loginHint', async () => {
		const params = await authorizeParams('loginHint=signUp&force=true');

		expect(params.get('screen_hint')).toBe('signup');
		expect(params.has('login_hint')).toBe(false);
	});

	it('sends the guest claim hint base64url-encoded as ext-kiva_login_hint', async () => {
		const params = await authorizeParams('forgot=true&username=guest%40example.com');
		const encoded = params.get('ext-kiva_login_hint');

		expect(encoded).toMatch(/^[\w-]+$/);
		expect(Buffer.from(encoded, 'base64url').toString())
			.toBe(`forgotPassword|${JSON.stringify({ guest: true, username: 'guest%40example.com' })}`);
		expect(params.has('login_hint')).toBe(false);
		expect(params.get('prompt')).toBe('login');
	});

	it('sends a loginHint query base64url-encoded as ext-kiva_login_hint', async () => {
		const hint = `login|${JSON.stringify({ msg: 're-auth-acc-exists' })}`;
		const params = await authorizeParams(`force=true&loginHint=${encodeURIComponent(hint)}`);
		const encoded = params.get('ext-kiva_login_hint');

		expect(encoded).toMatch(/^[\w-]+$/);
		expect(Buffer.from(encoded, 'base64url').toString()).toBe(hint);
		expect(params.has('login_hint')).toBe(false);
		expect(params.has('screen_hint')).toBe(false);
	});

	it('tells Auth0 the visitor came from checkout only when the login request says so', async () => {
		const fromCheckout = await authorizeParams('fromCheckout=1');

		expect(fromCheckout.get('fromCheckout')).toBe('true');
		expect(fromCheckout.get('ext-fromCheckout')).toBe('true');
		expect(fromCheckout.has('screen_hint')).toBe(false);
		expect(fromCheckout.has('ext-kiva_login_hint')).toBe(false);

		const fromElsewhere = await authorizeParams('autoPage=true&force=true&doneUrl=/checkout');

		expect(fromElsewhere.has('fromCheckout')).toBe(false);
		expect(fromElsewhere.has('ext-fromCheckout')).toBe(false);
	});

	it('sends no ext- params when no Kiva login options are set', async () => {
		const params = await authorizeParams('force=true');

		expect([...params.keys()].filter(key => key.startsWith('ext-'))).toEqual([]);
		expect(params.get('prompt')).toBe('login');
	});

	it('sends the email connection for a passwordless login when sending the connection is on', async () => {
		const params = await authorizeParams('passwordless=true', {}, {
			...config,
			auth0: { ...config.auth0, sendPasswordlessConnection: true },
		});

		expect(params.get('connection')).toBe('email');
		expect(params.get('passwordless')).toBe('true');
	});

	it('sends no connection for a passwordless login when sending the passwordless connection is off', async () => {
		const params = await authorizeParams('passwordless=true');

		expect(params.has('connection')).toBe(false);
		expect(params.get('passwordless')).toBe('true');
	});

	it('sends no connection for a password login when sending the passwordless connection is on', async () => {
		const params = await authorizeParams('force=true', {}, {
			...config,
			auth0: { ...config.auth0, sendPasswordlessConnection: true },
		});

		expect(params.has('connection')).toBe(false);
	});
});

describe('auth-router /process-ssr-auth', () => {
	beforeEach(() => {
		vi.stubEnv('UI_AUTH0_CLIENT_SECRET', 'secret');
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns a visitor to checkout logged out when they finish on an older login page', async () => {
		const app = express();
		app.use(session({ secret: 'test', resave: false, saveUninitialized: true }));
		app.use(authRouter(config));

		const server = await new Promise(resolve => {
			const listening = app.listen(0, () => resolve(listening));
		});
		try {
			const origin = `http://localhost:${server.address().port}`;
			const loginFromCheckout = `${origin}/ui-login?autoPage=true&force=true&doneUrl=/checkout&fromCheckout=1`;

			const olderLogin = await fetch(loginFromCheckout, { redirect: 'manual' });
			const cookie = olderLogin.headers.getSetCookie()[0].split(';')[0];
			const olderState = new URL(olderLogin.headers.get('location')).searchParams.get('state');
			await fetch(loginFromCheckout, { headers: { cookie }, redirect: 'manual' });

			const finished = await fetch(
				`${origin}/process-ssr-auth?code=code&state=${olderState}`,
				{ headers: { cookie }, redirect: 'manual' },
			);

			expect(finished.headers.get('location')).toBe('/checkout');
			expect(finished.headers.getSetCookie().join()).toContain('kvls=deleted');
		} finally {
			server.close();
		}
	});

	it('returns to a Kiva path after a failed login', async () => {
		expect(await failedLoginLocation([{ doneUrl: '/withdraw' }])).toBe('/withdraw');
	});

	it('returns to another Kiva host after a failed login', async () => {
		const doneUrl = 'https://partners.kiva.org/pa2';

		expect(await failedLoginLocation([{ doneUrl }])).toBe(doneUrl);
	});

	it.each([
		['https://other-site.test/x', '/x'],
		['//other-site.test', '/'],
		// eslint-disable-next-line no-script-url
		['javascript:void(0)', '/'],
	])('stays on Kiva for %s', async (doneUrl, expected) => {
		expect(await failedLoginLocation([{ doneUrl }])).toBe(expected);
	});

	it('drops an earlier doneUrl when the new one is rejected', async () => {
		expect(await failedLoginLocation([
			{ doneUrl: '/withdraw' },
			// eslint-disable-next-line no-script-url
			{ doneUrl: 'javascript:void(0)' },
		])).toBe('/');
	});

	it('keeps the saved doneUrl when none is sent', async () => {
		expect(await failedLoginLocation([
			{ doneUrl: '/withdraw' },
			{ force: 'true' },
		])).toBe('/withdraw');
	});

	it('checks a doneUrl already in the session', async () => {
		expect(await failedLoginLocation([], { doneUrl: '//other-site.test/x' })).toBe('/x');
	});
});
