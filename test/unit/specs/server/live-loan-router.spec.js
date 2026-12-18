// @vitest-environment node
import express from 'express';
import liveLoanRouter from '#server/live-loan-router';
import * as liveLoanFetch from '#server/util/live-loan/live-loan-fetch';
import * as memJsUtils from '#server/util/memJsUtils';
import fetchGraphQL from '#server/util/fetchGraphQL';
import drawLoanCard from '#server/util/live-loan/live-loan-draw';
import { generateGoogleFeed } from '#server/util/live-loan/ads/google-display/google-feed';
import sample from 'lodash/sample';

// Mock out modules to prevent real network/cache calls
vi.mock('#server/util/live-loan/live-loan-fetch');
vi.mock('#server/util/memJsUtils');
vi.mock('#server/util/fetchGraphQL', () => ({ default: vi.fn() }));
// Mock out the heavy canvas render
vi.mock('#server/util/live-loan/live-loan-draw', () => ({ default: vi.fn() }));
vi.mock('#server/util/live-loan/ads/google-display/google-feed');
// Stub the random pick so each test controls it
vi.mock('lodash/sample', () => ({ default: vi.fn() }));
vi.mock('#server/util/log', () => ({
	log: vi.fn(),
	error: vi.fn(),
	warn: vi.fn(),
}));

// Mock argv to prevent CLI argument conflicts
vi.mock('#server/util/argv', () => ({ default: {} }));

// Helper: create a minimal Express app with the live-loan router mounted
function createApp(cache) {
	const app = express();
	app.use('/live-loan', liveLoanRouter(cache));
	return app;
}

// Helper: create a mock cache object
function createMockCache() {
	return {
		get: vi.fn(),
		set: vi.fn(),
	};
}

// Helper: make a request to the app and capture the redirect
function makeRequest(app, path, headers = {}) {
	return new Promise((resolve, reject) => {
		// Use node http to test the express app
		const server = app.listen(0, () => {
			const { port } = server.address();
			const http = require('http'); // eslint-disable-line global-require
			const options = {
				hostname: 'localhost',
				port,
				path,
				method: 'GET',
				headers,
			};
			const httpReq = http.request(options, res => {
				server.close();
				resolve({
					statusCode: res.statusCode,
					headers: res.headers,
					location: res.headers.location,
				});
			});
			httpReq.on('error', err => {
				server.close();
				reject(err);
			});
			httpReq.end();
		});
	});
}

describe('live-loan-router bundle-url routes', () => {
	let cache;

	beforeEach(() => {
		vi.resetAllMocks();
		cache = createMockCache();

		// Default: no cached data
		memJsUtils.getFromCache.mockResolvedValue(null);

		// setToCache must return a Promise so the .catch() call in fetchRecommendedLoans
		// doesn't throw a synchronous TypeError
		memJsUtils.setToCache.mockResolvedValue(undefined);
	});

	describe('redirectToBundleUrl - user bundle-url route', () => {
		it('redirects to /add-loan-bundle with all loan IDs on success', async () => {
			const loans = [{ id: 100 }, { id: 200 }, { id: 300 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=100,200,300');
		});

		it('falls back to /lend-by-category/ on fetch error', async () => {
			liveLoanFetch.default.mockRejectedValue(new Error('Network error'));

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend-by-category/');
		});

		it('falls back to /lend-by-category/ when no loans returned', async () => {
			liveLoanFetch.default.mockResolvedValue([]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend-by-category/');
		});

		it('filters out loans with missing or null IDs', async () => {
			const loans = [{ id: 100 }, { id: null }, { id: undefined }, { id: 200 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=100,200');
		});

		it('falls back to /lend-by-category/ when all loan IDs are null/missing', async () => {
			const loans = [{ id: null }, { id: undefined }, {}];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend-by-category/');
		});

		it('uses cached loan data when available', async () => {
			const loans = [{ id: 10 }, { id: 20 }];
			memJsUtils.getFromCache.mockResolvedValue(JSON.stringify(loans));

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/99/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=10,20');
			// Should not have called fetchLoansByType since data came from cache
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
		});
	});

	describe('redirectToBundleUrl - FLSS bundle-url route', () => {
		it('redirects to /add-loan-bundle for FLSS user route', async () => {
			const loans = [{ id: 111 }, { id: 222 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=111,222');
		});

		it('calls fetchLoansByType with the default query type', async () => {
			const loans = [{ id: 111 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			await makeRequest(app, '/live-loan/flss/u/42/bundle-url');

			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				4,
			);
		});

		it('shares the /u/:id loan cache entry', async () => {
			const loans = [{ id: 111 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			await makeRequest(app, '/live-loan/flss/u/42/bundle-url');

			expect(memJsUtils.getFromCache).toHaveBeenCalledWith('recommendations-by-user-id-42', cache);
			expect(memJsUtils.setToCache).toHaveBeenCalledWith(
				'recommendations-by-user-id-42',
				JSON.stringify(loans),
				10 * 60,
				cache,
			);
		});
	});

	describe('redirectToBundleUrl - recommendations bundle-url route', () => {
		it('redirects to /add-loan-bundle for recommendations route', async () => {
			const loans = [{ id: 333 }, { id: 444 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=333,444');
		});

		it('calls fetchLoansByType with recommendations query type', async () => {
			const loans = [{ id: 333 }];
			liveLoanFetch.default.mockResolvedValue(loans);

			const app = createApp(cache);
			await makeRequest(app, '/live-loan/recommendations/u/42/bundle-url');

			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.RECOMMENDATIONS,
				4,
			);
		});
	});

	describe('balance-aware bundle size', () => {
		it('balance=75 on /u/:id/bundle-url returns 3 loans', async () => {
			const fresh = [{ id: 11 }, { id: 12 }, { id: 13 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=75');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=11,12,13');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 3);
		});

		it('balance=130 returns 6 loans', async () => {
			const fresh = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=130');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2,3,4,5,6');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 6);
		});

		it('balance=200 redirects to /lend/filter without fetching loans', async () => {
			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=200');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend/filter');
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
			expect(memJsUtils.getFromCache).not.toHaveBeenCalled();
		});

		it('no balance preserves 4-loan default behavior', async () => {
			const fresh = [{ id: 100 }, { id: 200 }, { id: 300 }, { id: 400 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=100,200,300,400');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 4);
		});

		it('strips balance from forwarded query params, keeps others', async () => {
			const fresh = [{ id: 1 }, { id: 2 }, { id: 3 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(
				app,
				'/live-loan/u/42/bundle-url?balance=75&utm_source=email&utm_campaign=weekly',
			);

			expect(result.statusCode).toBe(302);
			const loc = new URL(`http://x${result.location}`);
			expect(loc.pathname).toBe('/add-loan-bundle');
			expect(loc.searchParams.get('loanIds')).toBe('1,2,3');
			expect(loc.searchParams.get('utm_source')).toBe('email');
			expect(loc.searchParams.get('utm_campaign')).toBe('weekly');
			expect(loc.searchParams.has('balance')).toBe(false);
		});

		it('invalid balance (non-numeric) falls back to 4 loans', async () => {
			const fresh = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=abc');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2,3,4');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 4);
		});

		it('balance=75 on /flss/u/:id/bundle-url returns 3 loans with the default query type', async () => {
			const fresh = [{ id: 1 }, { id: 2 }, { id: 3 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-url?balance=75');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2,3');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 3);
		});

		it('balance=200 on /flss/u/:id/bundle-url redirects to /lend/filter', async () => {
			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-url?balance=200');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend/filter');
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
		});

		it('balance=130 on /recommendations route returns 6 loans', async () => {
			const fresh = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-url?balance=130');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2,3,4,5,6');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'recommendations', 6);
		});

		it('balance=200 on /recommendations/u/:id/bundle-url redirects to /lend/filter', async () => {
			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-url?balance=200');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lend/filter');
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
		});
	});

	describe('length-aware cache for bundle-url', () => {
		it('serves cached array when cached.length >= requested count', async () => {
			const cached = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
			memJsUtils.getFromCache.mockResolvedValue(JSON.stringify(cached));

			const app = createApp(cache);
			// balance=50 -> 2 loans; cache has 4 -> sufficient; slice to 2
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=50');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2');
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
		});

		it('refetches and overwrites when cached.length < requested count', async () => {
			const cached = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
			memJsUtils.getFromCache.mockResolvedValue(JSON.stringify(cached));
			const fresh = [{ id: 11 }, { id: 12 }, { id: 13 }, { id: 14 }, { id: 15 }, { id: 16 }];
			liveLoanFetch.default.mockResolvedValue(fresh);

			const app = createApp(cache);
			// balance=130 -> 6 loans; cache has 4 -> insufficient
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url?balance=130');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=11,12,13,14,15,16');
			expect(liveLoanFetch.default).toHaveBeenCalledWith('user', '42', 'default', 6);
			expect(memJsUtils.setToCache).toHaveBeenCalledWith(
				'recommendations-by-user-id-42',
				JSON.stringify(fresh),
				10 * 60,
				cache,
			);
		});

		it('slices cached array to count when cache has more than requested', async () => {
			const cached = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 }];
			memJsUtils.getFromCache.mockResolvedValue(JSON.stringify(cached));

			const app = createApp(cache);
			// No balance -> default 4 loans; cache has 6 -> slice
			const result = await makeRequest(app, '/live-loan/u/42/bundle-url');

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/add-loan-bundle?loanIds=1,2,3,4');
			expect(liveLoanFetch.default).not.toHaveBeenCalled();
		});
	});

	describe('serveImg - bundle-img routes', () => {
		beforeEach(() => {
			drawLoanCard.mockResolvedValue({ buffer: Buffer.from('jpeg-bytes'), hasBorrowerImage: true });
		});

		it('serves jpeg for /u/:id/bundle-img/:offset with bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([
				{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 },
			]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-img/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 1 }, 'bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('FLSS bundle-img route passes the default query type and bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 11 }, { id: 22 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-img/2');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 22 }, 'bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('recommendations bundle-img route passes recommendations query type and bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 33 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-img/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 33 }, 'bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.RECOMMENDATIONS,
				6,
			);
		});

		it('legacy /u/:id/img2/:offset route still fetches the 4-loan default', async () => {
			liveLoanFetch.default.mockResolvedValue([
				{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 },
			]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/img2/1');

			expect(result.statusCode).toBe(200);
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				4,
			);
		});
	});

	describe('serveImg - bundle-img-compact routes', () => {
		beforeEach(() => {
			drawLoanCard.mockResolvedValue({ buffer: Buffer.from('jpeg-bytes'), hasBorrowerImage: true });
		});

		it('serves jpeg for /u/:id/bundle-img-compact/:offset with compact-bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([
				{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 },
			]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-img-compact/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 1 }, 'compact-bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('FLSS bundle-img-compact route passes the default query type and compact-bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 11 }, { id: 22 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-img-compact/2');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 22 }, 'compact-bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('recommendations bundle-img-compact route uses recs query type and compact-bundle style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 33 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-img-compact/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 33 }, 'compact-bundle');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.RECOMMENDATIONS,
				6,
			);
		});
	});

	describe('serveImg - bundle-img-legacy routes', () => {
		beforeEach(() => {
			drawLoanCard.mockResolvedValue({ buffer: Buffer.from('jpeg-bytes'), hasBorrowerImage: true });
		});

		it('serves jpeg for /u/:id/bundle-img-legacy/:offset with bundle-legacy style', async () => {
			liveLoanFetch.default.mockResolvedValue([
				{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }, { id: 6 },
			]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/u/42/bundle-img-legacy/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 1 }, 'bundle-legacy');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('FLSS bundle-img-legacy route passes the default query type and bundle-legacy style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 11 }, { id: 22 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/flss/u/42/bundle-img-legacy/2');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 22 }, 'bundle-legacy');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.DEFAULT,
				6,
			);
		});

		it('recommendations bundle-img-legacy route uses recs query type and bundle-legacy style', async () => {
			liveLoanFetch.default.mockResolvedValue([{ id: 33 }]);

			const app = createApp(cache);
			const result = await makeRequest(app, '/live-loan/recommendations/u/42/bundle-img-legacy/1');

			expect(result.statusCode).toBe(200);
			expect(result.headers['content-type']).toBe('image/jpeg');
			expect(drawLoanCard).toHaveBeenCalledWith({ id: 33 }, 'bundle-legacy');
			expect(liveLoanFetch.default).toHaveBeenCalledWith(
				'user',
				'42',
				liveLoanFetch.QUERY_TYPE.RECOMMENDATIONS,
				6,
			);
		});
	});
});

// Helper: make a request and capture the full response body
function makeRequestFull(app, path) {
	return new Promise((resolve, reject) => {
		const server = app.listen(0, () => {
			const { port } = server.address();
			const http = require('http'); // eslint-disable-line global-require
			const httpReq = http.request({
				hostname: 'localhost', port, path, method: 'GET'
			}, res => {
				const chunks = [];
				res.on('data', chunk => chunks.push(chunk));
				res.on('end', () => {
					server.close();
					resolve({ statusCode: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) });
				});
			});
			httpReq.on('error', err => {
				server.close();
				reject(err);
			});
			httpReq.end();
		});
	});
}

const FRESH_KEY = 'google-ads-feed';
const LAST_GOOD_KEY = 'google-ads-feed-last-good';

describe('live-loan-router filter url randomization', () => {
	let cache;
	const loansWithIds = count => Array.from({ length: count }, (_, i) => ({ id: 101 + i }));

	beforeEach(() => {
		vi.resetAllMocks();
		cache = createMockCache();
		memJsUtils.getFromCache.mockResolvedValue(null);
		memJsUtils.setToCache.mockResolvedValue(undefined);
	});

	it('redirects to a random loan from the top N', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(10));
		sample.mockImplementation(items => items[5]);

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_10/url/1');

		expect(result.statusCode).toBe(302);
		expect(sample).toHaveBeenCalledWith(loansWithIds(10));
		expect(result.location).toBe('/lend/106?');
		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female,random_10', 'default', 10);
	});

	it('ignores the offset when randomizing', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(10));
		sample.mockImplementation(items => items[0]);

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_10/url/3');

		expect(result.location).toBe('/lend/101?');
	});

	it('caps the pool at 20', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(20));
		sample.mockImplementation(items => items[0]);

		await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_50/url/1');

		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female,random_50', 'default', 20);
	});

	it('picks among the loans returned when fewer than N come back', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(3));
		sample.mockImplementation(items => items[items.length - 1]);

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_10/url/1');

		expect(sample).toHaveBeenCalledWith(loansWithIds(3));
		expect(result.location).toBe('/lend/103?');
	});

	it('keeps offset behavior without the token', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(4));

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female/url/2');

		expect(result.location).toBe('/lend/102?');
		expect(result.headers['cache-control']).toBeUndefined();
		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female', 'default', 4);
	});

	it('keeps offset behavior for an unusable token', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(4));

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_1/url/2');

		expect(result.location).toBe('/lend/102?');
		expect(result.headers['cache-control']).toBeUndefined();
		expect(sample).not.toHaveBeenCalled();
	});

	it('ignores the token on img routes', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(4));
		drawLoanCard.mockResolvedValue({ buffer: Buffer.from('img'), hasBorrowerImage: true });

		await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_10/img/1');

		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female,random_10', 'default', 4);
		expect(drawLoanCard).toHaveBeenCalledWith({ id: 101 }, 'legacy');
	});

	it('serves a cached pool shorter than N without refetching', async () => {
		memJsUtils.getFromCache.mockImplementation(async name => (
			name.endsWith('-pool') ? JSON.stringify(loansWithIds(3)) : null
		));
		sample.mockImplementation(items => items[items.length - 1]);

		const result = await makeRequest(createApp(cache), '/live-loan/f/sector_arts,random_10/url/1');

		expect(liveLoanFetch.default).not.toHaveBeenCalled();
		expect(result.location).toBe('/lend/103?');
	});

	it('keeps the random pool out of the cache entry img routes use', async () => {
		memJsUtils.getFromCache.mockImplementation(async name => (
			name.endsWith('-pool') ? null : JSON.stringify(loansWithIds(4))
		));
		liveLoanFetch.default.mockResolvedValue(loansWithIds(2));
		sample.mockImplementation(items => items[items.length - 1]);

		const result = await makeRequest(createApp(cache), '/live-loan/f/gender_female,random_2/url/1');

		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female,random_2', 'default', 2);
		expect(result.location).toBe('/lend/102?');
		expect(memJsUtils.setToCache).toHaveBeenCalledWith(
			'recommendations-by-filter-id-gender_female,random_2-pool',
			JSON.stringify(loansWithIds(2)),
			600,
			cache,
		);
	});

	it('forwards query params and disables caching on a randomized redirect', async () => {
		liveLoanFetch.default.mockResolvedValue(loansWithIds(10));
		sample.mockImplementation(items => items[0]);

		const result = await makeRequest(
			createApp(cache),
			'/live-loan/f/gender_female,random_10/url/1?atb=true&amount=50&utm_source=x',
		);

		expect(result.location).toBe('/process-instant-lending/101/50?atb=true&amount=50&utm_source=x');
		expect(result.headers['cache-control']).toContain('no-store');
	});
});

describe('live-loan-router ads feed route', () => {
	let cache;

	beforeEach(() => {
		vi.resetAllMocks();
		cache = createMockCache();
		memJsUtils.getFromCache.mockResolvedValue(null);
		memJsUtils.setToCache.mockResolvedValue(undefined);
		generateGoogleFeed.mockResolvedValue('id\ttitle\n1\tSupport Maria');
	});

	it('generates, caches (fresh + last-good), and serves the feed on a cache miss', async () => {
		const result = await makeRequestFull(createApp(cache), '/live-loan/ads/google-feed.tsv');

		expect(result.statusCode).toBe(200);
		expect(result.body.toString()).toContain('Support Maria');
		expect(generateGoogleFeed).toHaveBeenCalledTimes(1);
		expect(memJsUtils.setToCache).toHaveBeenCalledWith(FRESH_KEY, expect.any(String), 300, cache);
		expect(memJsUtils.setToCache).toHaveBeenCalledWith(LAST_GOOD_KEY, expect.any(String), 259200, cache);
	});

	it('serves the feed as no-store so a downstream cache never holds stale rows', async () => {
		// A browser/CDN/Google copy holding an old feed would keep advertising loans that have since
		// funded or expired, so the rows must stay FLSS-fresh. The server-side memjs cache (TTL 300
		// above) is the load/scraper protection, not the HTTP layer.
		const rows = await makeRequestFull(createApp(cache), '/live-loan/ads/google-feed.tsv');
		expect(rows.headers['cache-control']).toBe('no-store');
	});

	it('serves the fresh cache without regenerating on a cache hit', async () => {
		memJsUtils.getFromCache.mockImplementation(async key => (key === FRESH_KEY ? 'CACHED_FEED' : null));

		const result = await makeRequestFull(createApp(cache), '/live-loan/ads/google-feed.tsv');

		expect(result.statusCode).toBe(200);
		expect(result.body.toString()).toEqual('CACHED_FEED');
		expect(generateGoogleFeed).not.toHaveBeenCalled();
		// no-store is the sole freshness guard now the kill switch is gone: even a cached copy must not
		// be held downstream, or a funded/expired loan would keep being advertised.
		expect(result.headers['cache-control']).toBe('no-store');
	});

	it('serves the last-good copy when generation fails and re-primes the fresh key with a backoff', async () => {
		memJsUtils.getFromCache.mockImplementation(async key => (key === LAST_GOOD_KEY ? 'LAST_GOOD_FEED' : null));
		generateGoogleFeed.mockRejectedValue(new Error('FLSS down'));

		const result = await makeRequestFull(createApp(cache), '/live-loan/ads/google-feed.tsv');

		expect(result.statusCode).toBe(200);
		expect(result.body.toString()).toEqual('LAST_GOOD_FEED');
		// outage backoff: fresh key re-primed with last-good for 60s so the pipeline isn't re-run every hit
		expect(memJsUtils.setToCache).toHaveBeenCalledWith(FRESH_KEY, 'LAST_GOOD_FEED', 60, cache);
	});

	it('returns 503 with Retry-After when generation fails and there is no last-good', async () => {
		generateGoogleFeed.mockRejectedValue(new Error('FLSS down'));

		const result = await makeRequestFull(createApp(cache), '/live-loan/ads/google-feed.tsv');

		expect(result.statusCode).toBe(503);
		expect(result.headers['retry-after']).toBe('300');
	});
});

describe('live-loan-router experiment url route', () => {
	const EXPERIMENT_KEY = 'ads_lp_vs_bp';
	const FILTER_URL = `/live-loan/ab/${EXPERIMENT_KEY}/f/gender_female,random_10/url/1`;
	// Visitor IDs that the 50/50 setting below puts in each version
	const VERSION_A_VISITOR = { 'fastly-kv-uiv': 'visitor-4' };
	const VERSION_B_VISITOR = { 'fastly-kv-uiv': 'visitor-1' };
	const landingVersionCookie = version => `kvexp_landing_version=${EXPERIMENT_KEY}.${version}`;
	let cache;

	const mockExperimentSettings = activeExperiments => {
		fetchGraphQL.mockResolvedValue({
			activeExperiments: { value: JSON.stringify(activeExperiments) },
			uiExperimentSetting: {
				value: JSON.stringify(JSON.stringify({ distribution: { a: 0.5, b: 0.5 }, population: 1 })),
			},
		});
	};

	beforeEach(() => {
		vi.resetAllMocks();
		cache = createMockCache();
		memJsUtils.getFromCache.mockResolvedValue(null);
		memJsUtils.setToCache.mockResolvedValue(undefined);
		liveLoanFetch.default.mockResolvedValue([{ id: 101 }, { id: 102 }]);
		sample.mockImplementation(items => items[0]);
		mockExperimentSettings(`other_experiment,${EXPERIMENT_KEY}`);
	});

	it('sends a version a visitor to the home page with the ad query params and a version cookie', async () => {
		const result = await makeRequest(createApp(cache), `${FILTER_URL}?utm_source=ad`, VERSION_A_VISITOR);

		expect(result.statusCode).toBe(302);
		expect(result.location).toBe('/lp/home?utm_source=ad');
		expect(result.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('a'))]);
		expect(result.headers['cache-control']).toContain('no-store');
	});

	it('sends a version b visitor to a filtered loan with the ad query params and a version cookie', async () => {
		const result = await makeRequest(createApp(cache), `${FILTER_URL}?utm_source=ad`, VERSION_B_VISITOR);

		expect(result.statusCode).toBe(302);
		expect(result.location).toBe('/lend/101?utm_source=ad');
		expect(result.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('b'))]);
		expect(result.headers['cache-control']).toContain('no-store');
		expect(liveLoanFetch.default).toHaveBeenCalledWith('filter', 'gender_female,random_10', 'default', 10);
	});

	it('gives a logged-in visitor the version of their account on any browser', async () => {
		// Account 1001 is in version a; both browsers alone would be in version b
		const loggedInOn = visitorId => ({ cookie: `kvu=1.2.3.1001; uiv=${visitorId}` });

		const firstBrowser = await makeRequest(createApp(cache), FILTER_URL, loggedInOn('visitor-1'));
		const secondBrowser = await makeRequest(createApp(cache), FILTER_URL, loggedInOn('visitor-3'));

		expect(firstBrowser.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('a'))]);
		expect(secondBrowser.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('a'))]);
	});

	describe('landing page link', () => {
		const LANDING_PAGE_URL = `/live-loan/ab/${EXPERIMENT_KEY}/lp/join-kiva/kiva-home-1.0/3?utm_source=ad`;
		const PARENTS_CONTROL_URL = `${LANDING_PAGE_URL}&control=parents`;

		it('sends a version b visitor to the landing page opened on the slide from the link', async () => {
			const result = await makeRequest(createApp(cache), LANDING_PAGE_URL, VERSION_B_VISITOR);

			expect(result.statusCode).toBe(302);
			expect(result.location).toBe('/lp/join-kiva?utm_source=ad#kiva-home-1.0/3');
			expect(result.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('b'))]);
		});

		it('sends a version a visitor to the home page without the slide', async () => {
			const result = await makeRequest(createApp(cache), LANDING_PAGE_URL, VERSION_A_VISITOR);

			expect(result.location).toBe('/lp/home?utm_source=ad');
			expect(result.headers['set-cookie']).toEqual([expect.stringContaining(landingVersionCookie('a'))]);
		});

		it('sends a version a visitor to the control page named in the link', async () => {
			const result = await makeRequest(createApp(cache), PARENTS_CONTROL_URL, VERSION_A_VISITOR);

			expect(result.location).toBe('/parents?utm_source=ad');
		});

		it('accepts a control page written with a leading slash', async () => {
			const result = await makeRequest(
				createApp(cache),
				`${LANDING_PAGE_URL}&control=/parents`,
				VERSION_A_VISITOR,
			);

			expect(result.location).toBe('/parents?utm_source=ad');
		});

		it('accepts a control page that sits under another path', async () => {
			const result = await makeRequest(
				createApp(cache),
				`${LANDING_PAGE_URL}&control=lp/join-kiva`,
				VERSION_A_VISITOR,
			);

			expect(result.location).toBe('/lp/join-kiva?utm_source=ad');
		});

		it('does not pass the control page on to a version b visitor', async () => {
			const result = await makeRequest(createApp(cache), PARENTS_CONTROL_URL, VERSION_B_VISITOR);

			expect(result.location).toBe('/lp/join-kiva?utm_source=ad#kiva-home-1.0/3');
		});

		it('keeps the home page as control when the link names a page outside the site', async () => {
			const result = await makeRequest(
				createApp(cache),
				`${LANDING_PAGE_URL}&control=%2F%2Fevil.example`,
				VERSION_A_VISITOR,
			);

			expect(result.location).toBe('/lp/home?utm_source=ad');
		});
	});

	it('sends everyone to the home page without a version when the experiment is not active', async () => {
		mockExperimentSettings('other_experiment');

		const result = await makeRequest(
			createApp(cache),
			`${FILTER_URL}?utm_source=ad&setuiab=${EXPERIMENT_KEY}.b`,
			VERSION_B_VISITOR,
		);

		expect(result.location).toBe('/lp/home?utm_source=ad');
		expect(result.headers['set-cookie']).toBeUndefined();
		expect(liveLoanFetch.default).not.toHaveBeenCalled();
	});
});
