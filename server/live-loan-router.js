import express from 'express';
import sample from 'lodash/sample.js';
import { error, warn } from './util/log.js';
import { getFromCache, setToCache } from './util/memJsUtils.js';
import drawLoanCard from './util/live-loan/live-loan-draw.js';
import fetchLoansByType, { QUERY_TYPE } from './util/live-loan/live-loan-fetch.js';
import { trace } from './util/mockTrace.js';
import { resolveBundleSize, DEFAULT_BUNDLE_COUNT, MAX_BUNDLE_COUNT } from './util/live-loan/bundle-size.js';
import { getRandomPoolSize } from './util/live-loan/random-pool.js';
import {
	getExperimentVersionForRequest,
	removeExperimentVersionFromQuery,
	setLandingExperimentCookie,
} from './util/live-loan/experiment-version.js';
import {
	generateGoogleFeed,
	ADS_FEED_FRESH_KEY,
	ADS_FEED_LAST_GOOD_KEY,
	ADS_FEED_FRESH_TTL,
	ADS_FEED_LAST_GOOD_TTL,
	ADS_FEED_FAILURE_BACKOFF_TTL,
} from './util/live-loan/ads/google-display/google-feed.js';

// Letters, numbers, - and _ only, so a path built from a link can never leave the site
const PATH_PART = '[a-zA-Z0-9_-]+';
const SITE_PATH = new RegExp(`^${PATH_PART}(/${PATH_PART})*$`);
const EXPERIMENT_DEFAULT_CONTROL_PATH = 'lp/home';
const EXPERIMENT_CONTROL_QUERY_PARAM = 'control';
const EXPERIMENT_VARIANT_VERSION = 'b';

async function fetchRecommendedLoans(
	type,
	id,
	cache,
	queryType = QUERY_TYPE.DEFAULT,
	count = DEFAULT_BUNDLE_COUNT,
	isRandomPool = false,
) {
	const queryTypeSuffix = queryType !== QUERY_TYPE.DEFAULT ? `-${queryType}` : '';
	// Separate entry so the pool holds the top N, not the shorter list img routes cache
	const poolSuffix = isRandomPool ? '-pool' : '';
	const loanCachedName = `recommendations-by-${type}-id-${id}${queryTypeSuffix}${poolSuffix}`;
	// If we have loan data in memjscache return it quickly. For counts up to the default
	// (4), serve any cached array — matches pre-MP-2713 behavior so legacy URL/IMG and
	// no-balance bundle routes keep their original cache hit rate even if GraphQL
	// returned fewer than 4 loans. For counts above the default (balance-bearing bundle
	// requests), require the cache to hold at least `count` loans so the bundle isn't
	// short-served from a stale smaller entry.
	try {
		const cachedLoanData = await getFromCache(loanCachedName, cache);
		if (cachedLoanData) {
			const parsed = JSON.parse(cachedLoanData);
			if (Array.isArray(parsed)) {
				// Pool entries are fetched at this N, so a short one is still complete
				if (isRandomPool || count <= DEFAULT_BUNDLE_COUNT || parsed.length >= count) {
					return parsed;
				}
			}
		}
	} catch (err) {
		error(`Error reading from memjs, ${err}`, { error: err });
	}

	// Otherwise we need to hit the graphql endpoint.
	const loanData = await trace(
		'fetchLoansByType',
		{ resource: type },
		async () => fetchLoansByType(type, id, queryType, count)
	);

	// Set the loan data in memcache, return the loan data
	if (loanData && loanData.length) {
		const expires = 10 * 60; // 10 minutes
		setToCache(loanCachedName, JSON.stringify(loanData), expires, cache).catch(err => {
			error(`Error setting loan data to cache, ${err}`, { error: err, id, type });
		});
		// Return before setting to the cache completes to speed up response times
		return loanData;
	}

	// future improvement, return a default set of 4 loans here
	throw new Error('No loans returned');
}

async function getLoanForRequest(type, cache, req, queryType = QUERY_TYPE.DEFAULT, count = DEFAULT_BUNDLE_COUNT) {
	// Use default values for id and offset if they are not numeric
	const id = req.params?.id || 0;
	const offset = req.params?.offset || 1;

	const loanData = await trace(
		'fetchRecommendedLoans',
		async () => fetchRecommendedLoans(type, id, cache, queryType, count)
	);

	// if there are fewer loan results than the offset, return the last result
	if (offset > loanData.length) {
		return loanData[loanData.length - 1];
	}
	return loanData[offset - 1];
}

async function getRandomLoanForRequest(type, id, cache, queryType, poolSize) {
	const loanData = await trace(
		'fetchRecommendedLoans',
		async () => fetchRecommendedLoans(type, id, cache, queryType, poolSize, true)
	);
	return sample(loanData);
}

function getRequestQueryParams(req) {
	const requestUrl = new URL(`${req.protocol}://${req.get('host')}${req.originalUrl}`);
	return new URLSearchParams(requestUrl.search);
}

async function redirectToUrl(
	type,
	cache,
	req,
	res,
	queryType = QUERY_TYPE.DEFAULT,
	queryParams = getRequestQueryParams(req),
) {
	try {
		const poolSize = type === 'filter' ? getRandomPoolSize(req.params?.id) : null;
		let loan;
		if (poolSize) {
			loan = await trace('getRandomLoanForRequest', async () => (
				getRandomLoanForRequest(type, req.params.id, cache, queryType, poolSize)
			));
			// Caching would replay one pick for every click
			res.set('Cache-Control', 'no-store');
		} else {
			loan = await trace('getLoanForRequest', async () => getLoanForRequest(type, cache, req, queryType));
		}
		// Standard destination is the borrower profile page
		let redirect = `/lend/${loan.id}`;
		// If the original request had query params on it, forward those along
		if (queryParams) {
			// Update redirect destination for an Instant Lending add to basket flow
			if (queryParams.get('atb') === 'true') {
				const loanShareAmount = queryParams.get('amount') || '25';
				redirect = `/process-instant-lending/${loan.id}/${loanShareAmount}`;
			}
			// Apply and Pass all original query params
			redirect += `?${queryParams}`;
		}
		res.redirect(302, redirect);
	} catch (err) {
		error(`Error redirecting to url, ${err}`, { error: err, params: req.params, type });
		res.redirect(302, '/lend-by-category/');
	}
}

function redirectToPath(res, path, queryParams, hash = '') {
	const query = queryParams.toString();
	res.redirect(302, `${path}${query ? `?${query}` : ''}${hash}`);
}

// Reads the control page from ?control= and removes it, so the page the visitor lands on never receives it
function takeExperimentControlPath(queryParams) {
	const controlPath = queryParams.get(EXPERIMENT_CONTROL_QUERY_PARAM)?.replace(/^\//, '');
	queryParams.delete(EXPERIMENT_CONTROL_QUERY_PARAM);
	return `/${SITE_PATH.test(controlPath ?? '') ? controlPath : EXPERIMENT_DEFAULT_CONTROL_PATH}`;
}

// redirectVariant sends a version b visitor to their page; everyone else goes to the control page
async function redirectToExperimentUrl(cache, req, res, redirectVariant) {
	const { experimentKey } = req.params;
	const queryParams = getRequestQueryParams(req);
	// A redirect cached by Fastly or the browser would replay one visitor's version for every click
	res.set('Cache-Control', 'no-store');

	let version;
	try {
		version = await getExperimentVersionForRequest(experimentKey, req, queryParams, cache);
	} catch (err) {
		error(`Error assigning experiment version, ${err}`, { error: err, experimentKey });
	}

	removeExperimentVersionFromQuery(queryParams, experimentKey);
	const controlPath = takeExperimentControlPath(queryParams);
	if (version) {
		setLandingExperimentCookie(res, experimentKey, version);
	}

	if (version === EXPERIMENT_VARIANT_VERSION) {
		await redirectVariant(queryParams);
		return;
	}

	redirectToPath(res, controlPath, queryParams);
}

async function redirectToBundleUrl(type, cache, req, res, queryType = QUERY_TYPE.DEFAULT) {
	try {
		const size = resolveBundleSize(req.query?.balance);
		if (size.redirect) {
			res.redirect(302, size.redirect);
			return;
		}

		const id = req.params?.id || 0;
		const { count } = size;
		const loanData = await trace(
			'fetchRecommendedLoans',
			async () => fetchRecommendedLoans(type, id, cache, queryType, count)
		);

		const loanIds = loanData
			.slice(0, count)
			.map(loan => loan.id)
			.filter(Boolean)
			.join(',');
		if (!loanIds) {
			res.redirect(302, '/lend-by-category/');
			return;
		}

		let redirect = `/add-loan-bundle?loanIds=${loanIds}`;

		// Forward original query params, stripping `balance`
		const requestUrl = new URL(`${req.protocol}://${req.get('host')}${req.originalUrl}`);
		const forwarded = new URLSearchParams(requestUrl.search);
		forwarded.delete('balance');
		if (forwarded.toString()) {
			redirect += `&${forwarded}`;
		}

		res.redirect(302, redirect);
	} catch (err) {
		error(`Error redirecting to bundle url, ${err}`, { error: err, params: req.params, type });
		res.redirect(302, '/lend-by-category/');
	}
}

async function serveImg(type, style, cache, req, res, queryType = QUERY_TYPE.DEFAULT, count = DEFAULT_BUNDLE_COUNT) {
	let loan;
	let loanImg;
	let hasBorrowerImage = true;

	try {
		loan = await trace('getLoanForRequest', async () => getLoanForRequest(type, cache, req, queryType, count));
		const queryTypeSuffix = queryType !== QUERY_TYPE.DEFAULT ? `-${queryType}` : '';
		const imgCachedName = `loan-card-img-${style}-${loan.id}${queryTypeSuffix}`;
		const cachedLoanImg = await getFromCache(imgCachedName, cache);
		if (cachedLoanImg) {
			loanImg = cachedLoanImg;
		} else {
			const result = await trace('drawLoanCard', { resource: loan.id }, async () => drawLoanCard(loan, style));
			loanImg = result.buffer;
			hasBorrowerImage = result.hasBorrowerImage;

			// Only cache if we have the actual borrower image
			if (hasBorrowerImage) {
				const expires = 10 * 60; // 10 minutes
				setToCache(imgCachedName, loanImg, expires, cache).catch(err => {
					error(`Error setting loan data to cache, ${err}`, {
						error: err,
						params: req.params,
						loan,
						style,
						type,
					});
				});
				// Continue before setting to the cache completes to speed up response times
			} else {
				warn('Not caching loan image as borrower image is missing', {
					params: req.params,
					loanId: loan.id,
					style,
					type,
				});
			}
		}
	} catch (err) {
		error(`Error getting served image, ${err}`, {
			error: err,
			params: req.params,
			style,
			type,
		});
		res.sendStatus(500);
		return;
	}

	// Separate out sending response to isolate exception catching
	try {
		res.contentType('image/jpeg');
		res.set('Cache-Control', [
			'no-store, no-cache, must-revalidate, max-age=0, private',
			'post-check=0, pre-check=0'
		]);
		res.send(loanImg);
	} catch (err) {
		error(`Error serving image response, ${err}`, {
			error: err,
			params: req.params,
			style,
			type,
			loanUrl: loan?.image?.retina || ''
		});
		res.sendStatus(500);
	}
}

export default function liveLoanRouter(cache) {
	const router = express.Router();

	// User URL Router
	router.use('/u/:id(\\d{0,})/url/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('user', cache, req, res);
		});
	});

	// User IMG Router (Legacy)
	router.use('/u/:id(\\d{0,})/img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'legacy', cache, req, res);
		});
	});

	// User IMG Router (Kiva Classic)
	router.use('/u/:id(\\d{0,})/img2/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'classic', cache, req, res);
		});
	});

	// User IMG Router (Bundle - no CTA)
	router.use('/u/:id(\\d{0,})/bundle-img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router (Bundle Legacy - no CTA)
	router.use('/u/:id(\\d{0,})/bundle-img-legacy/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle-legacy', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router (Compact Bundle - no CTA)
	router.use('/u/:id(\\d{0,})/bundle-img-compact/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'compact-bundle', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User URL Router FLSS
	router.use('/flss/u/:id(\\d{0,})/url/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('user', cache, req, res, QUERY_TYPE.DEFAULT);
		});
	});

	// User IMG Router FLSS (Legacy)
	router.use('/flss/u/:id(\\d{0,})/img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'legacy', cache, req, res, QUERY_TYPE.DEFAULT);
		});
	});

	// User IMG Router FLSS (Kiva Classic)
	router.use('/flss/u/:id(\\d{0,})/img2/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'classic', cache, req, res, QUERY_TYPE.DEFAULT);
		});
	});

	// User IMG Router FLSS (Bundle - no CTA)
	router.use('/flss/u/:id(\\d{0,})/bundle-img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router FLSS (Bundle Legacy - no CTA)
	router.use('/flss/u/:id(\\d{0,})/bundle-img-legacy/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle-legacy', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router FLSS (Compact Bundle - no CTA)
	router.use('/flss/u/:id(\\d{0,})/bundle-img-compact/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'compact-bundle', cache, req, res, QUERY_TYPE.DEFAULT, MAX_BUNDLE_COUNT);
		});
	});

	// User URL Router Recommendations
	router.use('/recommendations/u/:id(\\d{0,})/url/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.flss.user.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('user', cache, req, res, QUERY_TYPE.RECOMMENDATIONS);
		});
	});

	// User IMG Router Recommendations (Legacy)
	router.use('/recommendations/u/:id(\\d{0,})/img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.recommendations.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'legacy', cache, req, res, QUERY_TYPE.RECOMMENDATIONS);
		});
	});

	// User IMG Router Recommendations (Kiva Classic)
	router.use('/recommendations/u/:id(\\d{0,})/img2/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.recommendations.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'classic', cache, req, res, QUERY_TYPE.RECOMMENDATIONS);
		});
	});

	// User IMG Router Recommendations (Bundle - no CTA)
	router.use('/recommendations/u/:id(\\d{0,})/bundle-img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.recommendations.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle', cache, req, res, QUERY_TYPE.RECOMMENDATIONS, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router Recommendations (Bundle Legacy - no CTA)
	router.use('/recommendations/u/:id(\\d{0,})/bundle-img-legacy/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.recommendations.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'bundle-legacy', cache, req, res, QUERY_TYPE.RECOMMENDATIONS, MAX_BUNDLE_COUNT);
		});
	});

	// User IMG Router Recommendations (Compact Bundle - no CTA)
	router.use('/recommendations/u/:id(\\d{0,})/bundle-img-compact/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.recommendations.user.serveImg', { resource: req.path }, async () => {
			await serveImg('user', 'compact-bundle', cache, req, res, QUERY_TYPE.RECOMMENDATIONS, MAX_BUNDLE_COUNT);
		});
	});

	// Loan-to-loan URL Router
	router.use('/l/:id(\\d{0,})/url/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.loan.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('loan', cache, req, res);
		});
	});

	// Loan-to-loan IMG Router (Legacy)
	router.use('/l/:id(\\d{0,})/img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.loan.serveImg', { resource: req.path }, async () => {
			await serveImg('loan', 'legacy', cache, req, res);
		});
	});

	// Loan-to-loan IMG Router (Kiva Classic)
	router.use('/l/:id(\\d{0,})/img2/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.loan.serveImg', { resource: req.path }, async () => {
			await serveImg('loan', 'classic', cache, req, res);
		});
	});

	// Filter URL Router
	router.use('/f/:id([a-zA-Z0-9.%,_-]{0,})/url/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.filter.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('filter', cache, req, res);
		});
	});

	// Ads experiment URL Router (landing page vs a filtered loan)
	// Link: /live-loan/ab/<experiment key>/f/<loan filters>/url/<offset>
	// Example: /live-loan/ab/ads_lp_vs_bp/f/gender_female/url/1
	//   version a -> /lp/home
	//   version b -> /lend/<id of a loan that matches the filters>
	//   with ?control=lp/join-kiva, version a -> /lp/join-kiva
	router.use(
		'/ab/:experimentKey([a-zA-Z0-9_-]+)/f/:id([a-zA-Z0-9.%,_-]{0,})/url/:offset(\\d{0,})',
		async (req, res) => {
			await trace('live-loan.experiment.redirectToUrl', { resource: req.path }, async () => {
				await redirectToExperimentUrl(cache, req, res, queryParams => (
					redirectToUrl('filter', cache, req, res, QUERY_TYPE.DEFAULT, queryParams)
				));
			});
		}
	);

	// Ads experiment URL Router (landing page vs another landing page opened on a carousel slide)
	// Link: /live-loan/ab/<experiment key>/lp/<landing page>/<carousel section>/<slide number>
	// Example: /live-loan/ab/ads_homepage_vs_join_kiva/lp/join-kiva/kiva-home-1.0/3
	//   version a -> /lp/home
	//   version b -> /lp/join-kiva#kiva-home-1.0/3
	//   with ?control=parents or ?control=/parents, version a -> /parents
	router.use(
		`/ab/:experimentKey([a-zA-Z0-9_-]+)/lp/:page(${PATH_PART})/:section([a-zA-Z0-9._-]+)/:slide(\\d+)`,
		async (req, res) => {
			await trace('live-loan.experiment.redirectToLandingPage', { resource: req.path }, async () => {
				const { page, section, slide } = req.params;
				await redirectToExperimentUrl(cache, req, res, queryParams => (
					redirectToPath(res, `/lp/${page}`, queryParams, `#${section}/${slide}`)
				));
			});
		}
	);

	// Filter URL Router (refugees/displaced)
	router.use('/f/theme_refugees/displaced/url/:offset(\\d{0,})', async (req, res) => {
		// patch in hard-coded id
		req.params.id = 'theme_refugees/displaced';
		await trace('live-loan.filter.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('filter', cache, req, res);
		});
	});

	// Filter IMG Router (Legacy)
	router.use('/f/:id([a-zA-Z0-9.%,_-]{0,})/img/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.filter.serveImg', { resource: req.path }, async () => {
			await serveImg('filter', 'legacy', cache, req, res);
		});
	});

	// Filter IMG Router (Kiva Classic)
	router.use('/f/:id([a-zA-Z0-9.%,_-]{0,})/img2/:offset(\\d{0,})', async (req, res) => {
		await trace('live-loan.filter.serveImg', { resource: req.path }, async () => {
			await serveImg('filter', 'classic', cache, req, res);
		});
	});

	// Loan Id URL Router
	router.use('/lid/:id([0-9]{0,})/url', async (req, res) => {
		await trace('live-loan.loanid.redirectToUrl', { resource: req.path }, async () => {
			await redirectToUrl('loanid', cache, req, res);
		});
	});

	// Loan Id IMG Router (Legacy)
	router.use('/lid/:id([0-9]{0,})/img', async (req, res) => {
		await trace('live-loan.loanid.serveImg', { resource: req.path }, async () => {
			await serveImg('loanid', 'legacy', cache, req, res);
		});
	});

	// Loan Id IMG Router (Kiva Classic)
	router.use('/lid/:id([0-9]{0,})/img2', async (req, res) => {
		await trace('live-loan.loanid.serveImg', { resource: req.path }, async () => {
			await serveImg('loanid', 'classic', cache, req, res);
		});
	});

	// User Bundle URL Router
	// Example: /live-loan/u/12345/bundle-url -> redirects to /add-loan-bundle?loanIds=101,202,303,404
	// With balance: /live-loan/u/12345/bundle-url?balance=75 -> 3 loans (/add-loan-bundle?loanIds=101,202,303)
	// Balance > 150: /live-loan/u/12345/bundle-url?balance=200 -> redirects to /lend/filter
	router.use('/u/:id(\\d{0,})/bundle-url', async (req, res) => {
		await trace('live-loan.user.redirectToBundleUrl', { resource: req.path }, async () => {
			await redirectToBundleUrl('user', cache, req, res);
		});
	});

	// User Bundle URL Router FLSS
	// Example: /live-loan/flss/u/12345/bundle-url -> redirects to /add-loan-bundle?loanIds=101,202,303,404
	// eslint-disable-next-line max-len
	// With balance: /live-loan/flss/u/12345/bundle-url?balance=125 -> 5 loans (/add-loan-bundle?loanIds=101,202,303,404,505)
	// Balance > 150: /live-loan/flss/u/12345/bundle-url?balance=500 -> redirects to /lend/filter
	router.use('/flss/u/:id(\\d{0,})/bundle-url', async (req, res) => {
		await trace('live-loan.flss.user.redirectToBundleUrl', { resource: req.path }, async () => {
			await redirectToBundleUrl('user', cache, req, res, QUERY_TYPE.DEFAULT);
		});
	});

	// User Bundle URL Router Recommendations
	// Example: /live-loan/recommendations/u/12345/bundle-url -> redirects to /add-loan-bundle?loanIds=101,202,303,404
	// With balance: /live-loan/recommendations/u/12345/bundle-url?balance=25 -> 1 loan (/add-loan-bundle?loanIds=101)
	// Balance > 150: /live-loan/recommendations/u/12345/bundle-url?balance=300 -> redirects to /lend/filter
	router.use('/recommendations/u/:id(\\d{0,})/bundle-url', async (req, res) => {
		await trace('live-loan.recommendations.user.redirectToBundleUrl', { resource: req.path }, async () => {
			await redirectToBundleUrl('user', cache, req, res, QUERY_TYPE.RECOMMENDATIONS);
		});
	});

	// Google Ads live-loan feed (public TSV, fetched on Google's own schedule)
	router.get('/ads/google-feed.tsv', async (req, res) => {
		await trace('live-loan.ads.googleFeed', { resource: req.path }, async () => {
			const sendFeed = feed => {
				res.contentType('text/tab-separated-values');
				// no-store so a downstream cache (browser/CDN/Google) never holds a stale feed: the rows
				// must stay FLSS-fresh, or we'd keep advertising loans that have since funded or expired.
				// The server-side memjs cache below is the load/scraper protection, not the HTTP layer.
				res.set('Cache-Control', 'no-store');
				res.send(feed);
			};

			let cached;
			try {
				cached = await getFromCache(ADS_FEED_FRESH_KEY, cache);
			} catch (err) {
				error(`Error reading ad feed from cache, ${err}`, { error: err });
			}
			if (cached) {
				sendFeed(cached);
				return;
			}

			try {
				const feed = await generateGoogleFeed();
				setToCache(ADS_FEED_FRESH_KEY, feed, ADS_FEED_FRESH_TTL, cache).catch(err => {
					error(`Error caching ad feed, ${err}`, { error: err });
				});
				setToCache(ADS_FEED_LAST_GOOD_KEY, feed, ADS_FEED_LAST_GOOD_TTL, cache).catch(err => {
					error(`Error caching last-good ad feed, ${err}`, { error: err });
				});
				sendFeed(feed);
			} catch (err) {
				error(`Error generating ad feed, ${err}`, { error: err });
				let lastGood;
				try {
					lastGood = await getFromCache(ADS_FEED_LAST_GOOD_KEY, cache);
				} catch (readErr) {
					error(`Error reading last-good ad feed, ${readErr}`, { error: readErr });
				}
				if (lastGood) {
					// Re-prime the fresh key with last-good for a short backoff so an ongoing outage
					// re-runs the FLSS/freshness pipeline at most once per window, not on every request.
					setToCache(ADS_FEED_FRESH_KEY, lastGood, ADS_FEED_FAILURE_BACKOFF_TTL, cache).catch(backoffErr => {
						error(`Error backing off ad feed cache, ${backoffErr}`, { error: backoffErr });
					});
					sendFeed(lastGood);
					return;
				}
				res.set('Retry-After', '300');
				res.sendStatus(503);
			}
		});
	});

	// 404 any /live-loan/* routes that don't match above
	router.use((req, res) => {
		res.sendStatus(404);
	});

	return router;
}
