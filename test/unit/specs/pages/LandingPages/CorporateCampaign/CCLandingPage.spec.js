import CCLandingPage from '#src/pages/LandingPages/CorporateCampaign/CCLandingPage';

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const { updateBasketState, validatePromoBasketState } = CCLandingPage.methods;

const createContext = overrides => ({
	$refs: { inContextCheckoutRef: {} },
	$route: { hash: '' },
	basketUpdating: false,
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
		it('clears the updating state when the basket refresh fails to load', async () => {
			const context = createContext({
				apollo: { query: vi.fn().mockRejectedValue(new Error('Failed to fetch')) },
			});

			updateBasketState.call(context);
			expect(context.basketUpdating).toBe(true);

			await flushPromises();
			expect(context.basketUpdating).toBe(false);
		});

		it('clears the updating state when the basket validation fails', async () => {
			const context = createContext({
				apollo: { query: vi.fn().mockResolvedValue({ data: { shop: { basket: {} } } }) },
				validateBasket: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
			});

			updateBasketState.call(context);
			expect(context.basketUpdating).toBe(true);

			await flushPromises();
			expect(context.basketUpdating).toBe(false);
		});
	});
});
