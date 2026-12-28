import CCLandingPage from '#src/pages/LandingPages/CorporateCampaign/CCLandingPage';

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const { getPromoInformationFromBasket, updateBasketState, validatePromoBasketState } = CCLandingPage.methods;
const { prioritizedBasketCredits, prioritizedTargetCampaignCredit, promoAmount } = CCLandingPage.computed;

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

	describe('getPromoInformationFromBasket', () => {
		const PAGE_ID = 'test-campaign';
		const CONTENTFUL_FUND_ID = '298';
		const BASKET_FUND_ID = '410';

		// Answers with the requested promo, or the first promo on the basket when no ID is passed
		const createShopApi = (credits = []) => ({
			query: async ({ variables }) => {
				if (!('promoFundId' in variables)) {
					return { data: { shop: { basket: { credits: { values: credits }, items: { values: [] } } } } };
				}
				const id = variables.promoFundId ?? credits[0]?.promoFund?.id;
				const promoCampaign = id ? { promoFund: { id }, managedAccount: { pageId: PAGE_ID } } : null;
				return { data: { shop: { promoCampaign } } };
			},
		});

		const createPromoContext = credits => ({
			apollo: createShopApi(credits),
			basketCredits: [],
			initialBasketCredits: [],
			cookieStore: { get: () => 'basket-id' },
			pageSettingData: { promoFundId: CONTENTFUL_FUND_ID },
			promoData: null,
			verifyPromoMatchesPageId: pageId => pageId === PAGE_ID,
			setInitialFilters: () => {},
			setAuthStatus: () => {},
			updateBasketState: () => {},
			get prioritizedBasketCredits() { return prioritizedBasketCredits.call(this); },
			get prioritizedTargetCampaignCredit() { return prioritizedTargetCampaignCredit.call(this); },
			get promoAmount() { return promoAmount.call(this); },
		});

		it('uses the promo on the basket when the page settings name a different promo', async () => {
			const context = createPromoContext([
				{ creditType: 'universal_code', available: '25.00', promoFund: { id: BASKET_FUND_ID } },
			]);

			await getPromoInformationFromBasket.call(context);

			expect(context.promoData.promoFund.id).toBe(BASKET_FUND_ID);
			expect(context.promoAmount).toBe('25.00');
			expect(context.promoApplied).toBe(true);
		});

		it('has no promo when the page settings name one but the basket has none', async () => {
			const context = createPromoContext([]);

			await getPromoInformationFromBasket.call(context);

			expect(context.promoData?.promoFund).toBeUndefined();
			expect(context.promoAmount).toBe('0');
		});
	});
});
