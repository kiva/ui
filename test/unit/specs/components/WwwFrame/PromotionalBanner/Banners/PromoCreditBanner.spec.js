import { render } from '@testing-library/vue';
import PromoCreditBanner from '#src/components/WwwFrame/PromotionalBanner/Banners/PromoCreditBanner';
import apolloPlugin from '#src/plugins/apollo-plugin';
import { globalOptions, getOperationName } from '../../../../../specUtils';

vi.mock('#src/util/animation/confettiUtils', () => ({ showConfetti: vi.fn() }));

const BASKET_ID = 'basket-with-upc';
const PROMO_FUND_ID = 77;
const CUSTOM_BANNER_COOKIE = { c: 'acme25', l: '/lp/try-kiva?upc=ACME25', t: 'Your $50 credit is waiting' };

const userPromoCreditsData = {
	my: { id: 1, userAccount: { id: 1, promoBalance: '0' } },
	shop: {
		id: 'shop',
		lendingRewardOffered: false,
		basket: {
			id: BASKET_ID,
			hasFreeCredits: true,
			totals: {
				bonusAvailableTotal: '0',
				freeTrialAvailableTotal: '0',
				redemptionCodeAvailableTotal: '0',
				universalCodeAvailableTotal: '50.00',
			},
			credits: {
				values: [{
					id: 'credit-1',
					available: '50.00',
					promoFund: { id: PROMO_FUND_ID, displayName: 'Acme Fund' },
				}],
			},
		},
	},
};

// isActive: a boolean, or undefined to leave the field out of the response
const promoCampaignData = (isActive, partnerName = 'Acme') => ({
	shop: {
		id: 'shop',
		promoCampaign: {
			promoFund: {
				id: PROMO_FUND_ID,
				displayName: 'Acme Fund',
				...(isActive !== undefined && { isActive }),
			},
			managedAccount: {
				id: 5,
				managementType: 'MANAGED',
				pageId: null,
				campaignInfo: { campaignPromoFundId: PROMO_FUND_ID, upc: 'ACME25' },
				strategicPartner: { id: 'sp-1', partnerName, partnerContentfulPage: 'acme' },
			},
		},
	},
});

// Answers each watched query at once, by operation name, as the live client does after its round trip
const apolloAnswering = responses => ({
	...globalOptions.provide.apollo,
	watchQuery: ({ query }) => ({
		setVariables: () => {},
		subscribe: ({ next }) => {
			const data = responses[getOperationName(query)];
			if (data) next({ data });
			return { unsubscribe: () => {} };
		},
	}),
});

const renderBanner = ({ isActive = true, cookie = null, partnerName = 'Acme' } = {}) => {
	// CookieStore.get hands over the decoded value on both server and client
	const cookieStore = {
		get: vi.fn(name => (name === 'kvupcbanner' && cookie ? JSON.stringify(cookie) : undefined)),
		set: vi.fn(),
		remove: vi.fn(),
	};
	return render(PromoCreditBanner, {
		global: {
			...globalOptions,
			plugins: [apolloPlugin],
			provide: {
				...globalOptions.provide,
				apollo: apolloAnswering({
					userPromoCredits: userPromoCreditsData,
					promoCampaign: promoCampaignData(isActive, partnerName),
				}),
				cookieStore,
			},
			directives: {
				kvTrackEvent: {
					mounted: (el, binding) => el.setAttribute('data-track', JSON.stringify(binding.value)),
				},
			},
			stubs: { RouterLink: true },
			mocks: {
				...globalOptions.mocks,
				$route: { path: '/', query: {} },
			},
		},
	});
};

describe('PromoCreditBanner', () => {
	it('links to the UPC campaign dashboard when the basket holds a universal code credit', async () => {
		const { findByTestId } = renderBanner();

		const banner = await findByTestId('upc-campaign-banner');

		expect(banner.textContent).toContain('You have Kiva credit from Acme to lend');
		expect(banner.querySelector('a').getAttribute('href')).toBe('/impact-dashboard/acme/upc/ACME25');
	});

	describe('custom UPC banner', () => {
		it('links back to the landing page with the configured copy when the cookie matches', async () => {
			const { findByTestId } = renderBanner({ cookie: CUSTOM_BANNER_COOKIE });

			const banner = await findByTestId('custom-upc-banner');

			expect(banner.textContent).toContain('Your $50 credit is waiting');
			const link = banner.querySelector('a');
			expect(link.getAttribute('href')).toBe('/lp/try-kiva?upc=ACME25');
			expect(link.getAttribute('data-track'))
				.toBe(JSON.stringify(['TopNav', 'click-Promo', 'UPC Campaign Banner']));
		});

		it('falls back to the dashboard bar copy when the cookie has no copy', async () => {
			const { findByTestId } = renderBanner({ cookie: { ...CUSTOM_BANNER_COOKIE, t: null } });

			const banner = await findByTestId('custom-upc-banner');

			expect(banner.textContent).toContain('You have Kiva credit from Acme to lend');
			expect(banner.querySelector('a').getAttribute('href')).toBe('/lp/try-kiva?upc=ACME25');
		});

		it('falls back to a generic sentence when the cookie has no copy and there is no partner name', async () => {
			const { findByTestId } = renderBanner({ cookie: { ...CUSTOM_BANNER_COOKIE, t: null }, partnerName: null });

			const banner = await findByTestId('custom-upc-banner');

			expect(banner.textContent).toContain('You have Kiva credit to lend');
			expect(banner.textContent).not.toContain('null');
		});

		it('renders copy with a percent sign from the decoded cookie value', async () => {
			const { findByTestId } = renderBanner({ cookie: { ...CUSTOM_BANNER_COOKIE, t: 'Save 50% today' } });

			const banner = await findByTestId('custom-upc-banner');

			expect(banner.textContent).toContain('Save 50% today');
		});

		it('keeps the impact dashboard bar when the cookie code differs', async () => {
			const { findByTestId, queryByTestId } = renderBanner({
				cookie: { ...CUSTOM_BANNER_COOKIE, c: 'summer25' },
			});

			const banner = await findByTestId('upc-campaign-banner');

			expect(banner.querySelector('a').getAttribute('href')).toBe('/impact-dashboard/acme/upc/ACME25');
			expect(queryByTestId('custom-upc-banner')).toBeNull();
		});

		it('falls back to the impact dashboard bar when the cookie matches and the fund is inactive', async () => {
			const { findByTestId, queryByTestId } = renderBanner({ cookie: CUSTOM_BANNER_COOKIE, isActive: false });

			const banner = await findByTestId('upc-campaign-banner');

			expect(banner.querySelector('a').getAttribute('href')).toBe('/impact-dashboard/acme/upc/ACME25');
			expect(queryByTestId('custom-upc-banner')).toBeNull();
		});

		it('treats a missing isActive as active', async () => {
			const { findByTestId } = renderBanner({ cookie: CUSTOM_BANNER_COOKIE, isActive: undefined });

			expect((await findByTestId('custom-upc-banner')).textContent).toContain('Your $50 credit is waiting');
		});

		it('keeps the impact dashboard bar for a campaign without a cookie when the fund is inactive', async () => {
			const { findByTestId, queryByTestId } = renderBanner({ isActive: false });

			const banner = await findByTestId('upc-campaign-banner');

			expect(banner.querySelector('a').getAttribute('href')).toBe('/impact-dashboard/acme/upc/ACME25');
			expect(queryByTestId('bonus-banner')).toBeNull();
		});
	});
});
