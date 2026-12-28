import * as mockTrace from '#server/util/mockTrace';
import createMiddleware from '#server/vue-middleware';
import * as vueRender from '#server/vue-render';
import { HOME_PAGE_EXPERIMENT_HEADER } from '#src/util/experiment/fastlyExperimentUtils';

describe('vue-middleware.js', () => {
	let req; let res; let next; let config; let vite; let middleware;
	let vueRenderSpy;

	beforeEach(() => {
		vi.resetAllMocks();
		vueRenderSpy = vi.spyOn(vueRender, 'default');
		req = {
			url: '/test',
			get: vi.fn(header => {
				if (header === 'Cookie') return 'kvls=testcookie';
				if (header === 'User-Agent') return 'TestAgent';
				if (header === 'Fastly-Top-Url') return 'https://test.com';
				if (header === 'Fastly-Noted-Logged-In') return 'true';
				return undefined;
			}),
			headers: { [`${HOME_PAGE_EXPERIMENT_HEADER.toLowerCase()}`]: 'b' },
			user: {},
			locale: 'en',
			session: {},
		};
		res = {
			set: vi.fn(),
			setHeader: vi.fn(),
			append: vi.fn(),
			send: vi.fn(),
		};
		next = vi.fn();

		config = {
			app: {
				locale: {
					supported: ['en'],
					default: 'en',
				},
			},
			server: {
				simulateCDN: false,
				userAgent: 'TestUserAgent',
				vueWorkerIdleTimeout: 1000,
				minVueWorkers: 1,
				maxVueWorkers: 2,
				vueWorkerRecordTiming: false,
			},
		};

		vite = {
			transformIndexHtml: vi.fn().mockResolvedValue('<html></html>'),
			ssrLoadModule: vi.fn().mockResolvedValue({ default: vi.fn() }),
		};

		vi.spyOn(mockTrace, 'wrap').mockImplementation((name, fn) => {
			// eslint-disable-next-line func-names
			return async function (_req, _res, _next) {
				return fn(_req, _res, _next);
			};
		});

		middleware = createMiddleware({ config, vite });
	});

	it(`should persist fastly "${HOME_PAGE_EXPERIMENT_HEADER}" header`, async () => {
		vueRenderSpy.mockReturnValueOnce({
			html: '<html>Test</html>',
			setCookies: ['cookie1=value1'],
		});

		await middleware(req, res, next);

		expect(vueRenderSpy).toHaveBeenCalledTimes(1);
		expect(vueRenderSpy).toHaveBeenCalledWith(expect.objectContaining({
			context: expect.objectContaining({
				forceHeader: 'b'
			})
		}));
		expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/html');
		expect(res.append).toHaveBeenCalledWith('Set-Cookie', 'cookie1=value1');
		expect(res.send).toHaveBeenCalledWith('<html>Test</html>');
	});

	it(
		`should not forward forceHeader if fastly "${HOME_PAGE_EXPERIMENT_HEADER}" header is not coming`,
		async () => {
			vueRenderSpy.mockReturnValueOnce({
				html: '<html>Test</html>',
				setCookies: ['cookie1=value1'],
			});
			req = {
				...req,
				headers: {},
			};

			await middleware(req, res, next);

			expect(vueRenderSpy).toHaveBeenCalledTimes(1);
			expect(vueRenderSpy).toHaveBeenCalledWith(expect.objectContaining({
				context: expect.objectContaining({
					forceHeader: undefined
				})
			}));
		}
	);

	describe('Content-Security-Policy-Report-Only', () => {
		const getContext = () => vueRenderSpy.mock.lastCall[0].context;

		beforeEach(() => {
			vueRenderSpy.mockReturnValue({ html: '<html>Test</html>' });
		});

		it('sends the nonce the page is rendered with', async () => {
			await middleware(req, res, next);

			expect(res.set).toHaveBeenCalledWith(expect.objectContaining({
				'Content-Security-Policy-Report-Only': expect.stringContaining(`'nonce-${getContext().nonce}'`),
			}));
		});

		it('renders an ESI fragment with the nonce of its page, without a header', async () => {
			req.url = '/lend/filter?a=1&b=2';
			await middleware(req, res, next);
			const pageNonce = getContext().nonce;
			res.set.mockClear();

			req.url = '/esi-ui/head';
			req.get = name => (name === 'Fastly-Top-Url' ? '/lend/filter?b=2&a=1' : undefined);
			await middleware(req, res, next);

			expect(getContext()).toMatchObject({ nonce: pageNonce, esi: { tagName: 'head' } });
			expect(res.set).not.toHaveBeenCalled();
		});
	});

	// TODO: Add more tests (as our code coverage is low at the moment)
});
