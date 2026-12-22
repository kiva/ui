import CCLandingPage from '#src/pages/LandingPages/CorporateCampaign/CCLandingPage';

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const { updateBasketState, validatePromoBasketState } = CCLandingPage.methods;

const createContext = overrides => ({
	$refs: { inContextCheckoutRef: {} },
	$route: { hash: '' },
	basketUpdating: false,
	totalsRefreshFailed: false,
	cookieStore: { get: vi.fn().mockReturnValue('basket-id'), set: vi.fn() },
	validatePromoBasketState,
	...overrides,
});

describe('CCLandingPage', () => {
	beforeEach(() => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('updateBasketState', () => {
		it('clears the updating state and flags the failure when the basket refresh fails to load', async () => {
			const context = createContext({
				apollo: { query: vi.fn().mockRejectedValue(new Error('Failed to fetch')) },
			});

			updateBasketState.call(context);
			expect(context.basketUpdating).toBe(true);

			await flushPromises();
			expect(context.basketUpdating).toBe(false);
			expect(context.totalsRefreshFailed).toBe(true);
		});

		it('clears the updating state and flags the failure when the basket validation fails', async () => {
			const context = createContext({
				apollo: { query: vi.fn().mockResolvedValue({ data: { shop: { basket: {} } } }) },
				validateBasket: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
			});

			updateBasketState.call(context);
			expect(context.basketUpdating).toBe(true);

			await flushPromises();
			expect(context.basketUpdating).toBe(false);
			expect(context.totalsRefreshFailed).toBe(true);
		});

		it('drops the failure flag when the refresh is retried', () => {
			const context = createContext({
				totalsRefreshFailed: true,
				apollo: { query: vi.fn().mockReturnValue(new Promise(() => {})) },
			});

			updateBasketState.call(context);

			expect(context.totalsRefreshFailed).toBe(false);
			expect(context.basketUpdating).toBe(true);
		});
	});
});
