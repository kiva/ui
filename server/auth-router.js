import { parseCookie } from 'cookie';
import express from 'express';
import passport from 'passport';
import Auth0Strategy from 'passport-auth0';
import { getSafeDoneUrl } from '../src/util/safeDoneUrl.js';
import { usingFakeAuth } from './util/fakeAuthentication.js';
import { isExpired } from './util/jwt.js';
import { error, info, warn } from './util/log.js';
import {
	clearNotedLoginState,
	getSyncCookie,
	isNotedLoggedIn,
	isNotedLoggedOut,
	isNotedUserRequestUser,
	noteLoggedIn,
	noteLoggedOut,
} from './util/syncCookie.js';

export default function authRouter(config = {}) {
	const router = express.Router();

	const checkDoneUrl = doneUrl => getSafeDoneUrl(doneUrl, {
		host: config.host,
		allowAdminHosts: true,
		fallback: null,
	});

	// Helper function to start slient authentication process
	function attemptSilentAuth(req, res, next) {
		res.set('Cache-Control', 'no-cache, no-store, max-age=0, no-transform, private');
		// Store current url to redirect to after auth
		req.session.doneUrl = req.originalUrl;
		req.session.silentAuth = true;
		// Attempt silent authentication (prompt=none)
		passport.authenticate('auth0', {
			audience: config.auth0.apiAudience,
			scope: config.auth0.scope,
			prompt: 'none',
		})(req, res, next);
	}

	// If no server-side auth0 secret is provided, skip setting up auth routes
	if (!process.env.UI_AUTH0_CLIENT_SECRET) {
		warn('UI server-side authentication setup skipped because UI_AUTH0_CLIENT_SECRET is not defined!');
		return router;
	}

	// Setup Passport.js using the Auth0 passport strategy
	passport.use(new Auth0Strategy({
		domain: config.auth0.domain,
		clientID: config.auth0.serverClientID,
		clientSecret: process.env.UI_AUTH0_CLIENT_SECRET,
		callbackURL: config.auth0.serverCallbackUri,
	}, (accessToken, refreshToken, extraParams, profile, done) => {
		return done(null, { ...profile, accessToken });
	}));
	passport.serializeUser((user, done) => done(null, user));
	passport.deserializeUser((user, done) => done(null, user));

	// Add passport to the router
	router.use(passport.initialize());
	router.use(passport.session());

	// Handle recoverable Auth0 errors
	router.use('/error', (req, res, next) => {
		res.set('Cache-Control', 'no-cache, no-store, max-age=0, no-transform, private');
		if (req.query.error_description) {
			if (req.query.error_description.indexOf('OIDC-conformant') > -1) {
				const loginRedirectUrl = config.auth0.loginRedirectUrls[req.query.client_id];
				return res.redirect(loginRedirectUrl);
			}
			if (req.query.error_description.indexOf('Registration captcha not valid') > -1) {
				const loginRedirectUrl = config.auth0.loginRedirectUrls[config.auth0.serverClientID];
				const loginHint = encodeURIComponent(
					`login|${JSON.stringify({
						msg: 'invalid-reg-captcha',
					})}`
				);
				return res.redirect(`${loginRedirectUrl}&loginHint=${loginHint}`);
			}
		}
		next();
	});

	// Handle login request
	router.get('/ui-login', (req, res, next) => {
		res.set('Cache-Control', 'no-cache, no-store, max-age=0, no-transform, private');
		const cookies = parseCookie(req.headers.cookie || '');
		const options = {
			audience: config.auth0.apiAudience,
			scope: config.auth0.scope,
		};
		let loginHint;
		if (req.query.force === 'true') {
			options.prompt = 'login';
		}
		// Go to register instead of login if the user has not logged in before
		if (req.query.autoPage === 'true' && !cookies.kvu) {
			loginHint = 'signUp';
		}
		// Used by guest checkout to start account claiming process (password reset)
		if (req.query.forgot === 'true') {
			options.prompt = 'login';
			const username = req.query.username || '';
			loginHint = `forgotPassword|${JSON.stringify({
				guest: true,
				username: encodeURIComponent(username),
			})}`;
		}
		// Override the login hint with whatever hint is set in the request
		if (req.query.loginHint) {
			loginHint = req.query.loginHint;
		}
		// Store url to redirect to after successful login
		if (req.query.doneUrl) {
			req.session.doneUrl = checkDoneUrl(req.query.doneUrl);
		}
		// Specify ssoRedirect url
		if (req.query.ssoRedirect) {
			options.ssoRedirect = req.query.ssoRedirect;
			options['ext-ssoRedirect'] = req.query.ssoRedirect;
		}
		// Enable Kiva Corp Partner version of the login UI
		if (req.query.kivaCorpPartner) {
			options.kiva_corp_partner = true;
			options['ext-kiva_corp_partner'] = true;
		}

		// Specify if login is meant to be passwordless
		if (req.query.passwordless) {
			options.passwordless = true;
			if (config.auth0.sendPasswordlessConnection) {
				options.connection = 'email';
			}
		}

		// Specify partnerContentId
		if (req.query.partnerContentId) {
			options.partnerContentId = req.query.partnerContentId;
			options['ext-partnerContentId'] = req.query.partnerContentId;
		}

		// Opt-In Communication Exp MP-271
		if (cookies.opt_in_comms) {
			options.optInComms = cookies.opt_in_comms;
			options['ext-optInComms'] = cookies.opt_in_comms;
		}

		// Badge Experiment MP-387
		if (req.query.earnBadge) {
			options.earn_badge = true;
			options['ext-earn_badge'] = true;
			loginHint = 'signUp';
		}

		// New Users Checkout Experiment MP-3655
		if (req.query.fromCheckout) {
			options.fromCheckout = true;
			options['ext-fromCheckout'] = true;
		}

		// Send signup as screen_hint and any other Kiva hint base64url-encoded as ext-kiva_login_hint
		if (loginHint === 'signUp') {
			options.screen_hint = 'signup';
		} else if (loginHint) {
			options['ext-kiva_login_hint'] = Buffer.from(loginHint).toString('base64url');
		}

		info(`LoginUI: attempt login, session id:${req.sessionID}, cookie:${getSyncCookie(req)}, done url:${req.query.doneUrl}`); // eslint-disable-line max-len
		passport.authenticate('auth0', options)(req, res, next);
	});

	// Handle logout request
	router.get('/ui-logout', (req, res) => {
		res.set('Cache-Control', 'no-cache, no-store, max-age=0, no-transform, private');
		info(`LoginUI: execute logout, session id:${req.sessionID}, cookie:${getSyncCookie(req)}, user id:${req.user && req.user.id}`); // eslint-disable-line max-len
		const returnUrl = encodeURIComponent(`https://${config.host}`);
		const logoutUrl = `https://${config.auth0.domain}/v2/logout?returnTo=${returnUrl}`;
		// removes req.user
		req.logout(err => {
			if (err) {
				error('LoginUI: logout callback error:', err);
			}
			noteLoggedOut(res);
			res.redirect(logoutUrl);
		});
	});

	// Callback redirected to after Auth0 authentication
	router.get('/process-ssr-auth', (req, res, next) => {
		passport.authenticate('auth0', (authErr, user, authInfo) => {
			res.set('Cache-Control', 'no-cache, no-store, max-age=0, no-transform, private');
			if (authErr) {
				info(`LoginUI: auth error, session id:${req.sessionID}, error: ${authErr}`, { error: authErr });

				const { profileRetried } = req.session;
				delete req.session.profileRetried;
				if (!profileRetried && authErr.message === 'failed to fetch user profile') {
					// This may be a guest user who just gave us their name. For some reason, that
					// always results in the profile failing to be fetched on the first redirect
					// back to the ui-server after the guest logged in (see GROW-556). The issue seems to
					// resolve itself once a new authorization request is made, so that's what we'll do for now.
					req.session.profileRetried = true;
					return res.redirect('/ui-login');
				}

				return next(authErr);
			}

			const { silentAuth } = req.session;
			delete req.session.silentAuth;

			// Handle errors
			if (req.query.error && !silentAuth) {
				// Re-attempt login with the login form forced to display if unauthorized error happened
				if (req.query.error === 'unauthorized'
					|| req.query.error_description?.toLowerCase() === 'session too old, login required'
				) {
					req.query = {}; // Remove query params from previous auth attempt
					return passport.authenticate('auth0', {
						audience: config.auth0.apiAudience,
						scope: config.auth0.scope,
						prompt: 'login',
					})(req, res, next);
				}
				// Redirect to error page to inform user of issue
				// eslint-disable-next-line max-len
				return res.redirect(`/error?error=${req.query.error}&error_description=${req.query.error_description}&client_id=${config.auth0.serverClientID}`);
			}

			let doneUrl = checkDoneUrl(req.session.doneUrl);
			delete req.session.doneUrl;

			if (!user) {
				if (req.user) {
					warn(`LoginSyncUI: login was attempted despite already having user, user id:${req.user.id}, session id:${req.sessionID}, state:${req.query.state}, last state:${req.session.lastUsedState}`); // eslint-disable-line max-len
					doneUrl = checkDoneUrl(req.session.lastUsedDoneUrl);
				} else {
					clearNotedLoginState(res);
				}
				info(`LoginSyncUI: user failed to login, session id:${req.sessionID}, previous cookie:${getSyncCookie(req)}, info:${JSON.stringify(authInfo)}`); // eslint-disable-line max-len
				return res.redirect(doneUrl || '/');
			}

			info(`LoginSyncUI: user logged in, session id:${req.sessionID}, previous cookie:${getSyncCookie(req)}, user id:${user.id}`); // eslint-disable-line max-len
			noteLoggedIn(res, user);
			req.session.lastUsedDoneUrl = doneUrl;
			req.session.lastUsedState = req.query && req.query.state;

			// req.login sets the given user as req.user, after passing through the
			// serializeUser function above, which may result in a serializeError.
			req.login(user, serializeError => {
				if (serializeError) return next(serializeError);
				// Redirect for post-authenticate actions
				if (doneUrl) {
					res.redirect(`/authenticate/ui?doneUrl=${encodeURIComponent(doneUrl)}`);
				} else {
					res.redirect('/authenticate/ui');
				}
			});
		})(req, res, next);
	});

	// For all other routes, check the login sync cookie to see if login or logout is needed
	router.use((req, res, next) => {
		// don't try to perform login sync for the following paths
		const bypassPaths = [
			'/error',
			'/process-browser-auth',
			'/register/social',
			'/register/guest',
			'/register/guest-redirect',
		];
		if (bypassPaths.includes(req.path)) {
			next();
		} else if (usingFakeAuth(config, req)) {
			// Skip login sync check if a fake authentication cookie is set
			info(`LoginSyncUI: FakeAuthentication cookie present, skipping sync, session id:${req.sessionID}`);
			next();
		} else if (isNotedLoggedIn(req) && !req.user) {
			info(`LoginSyncUI: attempt silent login, session id:${req.sessionID}, uri:${req.originalUrl}, cookie:${getSyncCookie(req)}, user:${req.user}`); // eslint-disable-line max-len
			attemptSilentAuth(req, res, next);
		} else if (isNotedLoggedIn(req) && !isNotedUserRequestUser(req)) {
			info(`LoginSyncUI: user id mismatch, session id:${req.sessionID}, uri:${req.originalUrl}, cookie:${getSyncCookie(req)}, user:${req.user.id}`); // eslint-disable-line max-len
			// removes req.user
			req.logout(err => {
				if (err) {
					error('LoginUI: logout callback error:', err);
				}
				attemptSilentAuth(req, res, next);
			});
		} else if (isNotedLoggedOut(req) && req.user) {
			info(`LoginSyncUI: execute logout, session id:${req.sessionID}, uri:${req.originalUrl}, cookie:${getSyncCookie(req)}, user id:${req.user.id}`); // eslint-disable-line max-len
			// removes req.user
			req.logout(err => {
				if (err) {
					error('LoginUI: logout callback error:', err);
				}
				next();
			});
		} else {
			next();
		}
	});

	// For all routes, check if the access token is expired and attempt to renew it
	router.use((req, res, next) => {
		if (usingFakeAuth(config, req)) {
			// Skip expiration check if a fake authentication cookie is set
			info(`LoginUI: FakeAuthentication cookie present, skipping token expiration check, session id:${req.sessionID}`); // eslint-disable-line max-len
			next();
		} else if (req.user && isExpired(req.user.accessToken)) {
			info(`LoginUI: access token expired, attempting silent authentication to renew, session id:${req.sessionID}`); // eslint-disable-line max-len
			// removes req.user + expired token from session
			req.logout(err => {
				if (err) {
					error('LoginUI: logout callback error:', err);
				}
				attemptSilentAuth(req, res, next);
			});
		} else {
			next();
		}
	});

	return router;
}
