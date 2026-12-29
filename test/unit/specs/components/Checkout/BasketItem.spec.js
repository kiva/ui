import BasketItem from '#src/components/Checkout/BasketItem';
import { render, within } from '@testing-library/vue';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { flushPromises } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import routes from '#src/router/routes';
import { NEW_USERS_CHECKOUT_EXP_INJECT_KEY } from '#src/util/newUsersCheckoutExp';
import loanReservation from '../../../fixtures/MatchedPromoLoanReservation.json';
import basketLoanTeams from '../../../fixtures/BasketLoanTeams.json';
import { emptyComponent, globalOptions } from '../../../specUtils';

const router = createRouter({
	history: createWebHistory(),
	routes
});

// Test that the basket item renders the components it contains:
// Checkout Item Img/Borrower Link, Remove Basket Item Button, Loan Reservation, Team Attribution, Loan Promo Credits,
// Loan Price, Remove Basket Item, Matching Text
describe('BasketItem loan', () => {
	it('should contain these components and text', () => {
		loanReservation.expiryTime = '2050-09-19T19:02:10Z';
		const {
			getByText, getByTestId, getAllByTestId, getAllByRole, getByRole,
			getByDisplayValue, queryByText, queryByDisplayValue
		} = render(
			BasketItem,
			{
				global: {
					...globalOptions,
					stubs: {
						LoanReservation: { ...emptyComponent },
					},
					plugins: [router],
				},
				props: {
					disableMatching: false,
					disableRedirects: false,
					loan: loanReservation,
					teams: basketLoanTeams,
				},
			}
		);

		// not a component, but making sure this is showing
		const LoanTitle = getByText('Twubakane Cb Group in Rwanda');
		const LoanName = getByTestId('basket-loan-name');
		expect(LoanTitle).toBe(LoanName);

		// Can't use text 'reservation expires in' to select because it is inside a component rendered
		// by LoanReservation, which has not actually been rendered here.
		const LoanReservation = getByTestId('basket-loan-reservation-text');
		const LoanResEx = LoanReservation.getAttribute('expiry-time');
		// correct expiry time made it to component
		expect(LoanResEx).toBe('2050-09-19T19:02:10Z');

		const CheckoutItemImg = getByTestId('basket-loan-image');
		const BorrowerLink = getByRole('link');
		expect(BorrowerLink).toBe(CheckoutItemImg);
		const BorrowerLinkUrl = new URL(BorrowerLink.href);
		expect(BorrowerLinkUrl.pathname).toBe('/lend/2444883');

		const LoanPrice = document.getElementById('loan-price');
		const LoanPriceSelected = LoanPrice.options[LoanPrice.selectedIndex].getAttribute('value');
		getByTestId('basket-loan-price-selector');
		getByText('$25');
		getByText('$50');
		// 25 should be selected by default
		getByDisplayValue('$25');
		const LoanPriceDisplayValueNext = queryByDisplayValue('$50');
		expect(LoanPriceDisplayValueNext).toBe(null);
		expect(LoanPriceSelected).toBe('25');
		expect(LoanPrice.value).toBe('25');
		expect(LoanPrice.value).not.toBe('50');
		expect(within(LoanPrice).getByRole('option', { name: '$50' }));
		expect(within(LoanPrice).getByRole('option', { name: '$975' }));
		// 1000 should not exist in drop down
		const LoanPriceOptionNull = queryByText('$1000');
		expect(LoanPriceOptionNull).toBeNull();

		getAllByTestId('basket-loan-team-selector');

		getAllByTestId('removeBasketItem');
		getByTestId('basket-loan-info');
		const RemoveButton = getAllByRole('button', { name: 'Close' });
		expect(within(RemoveButton[0]).getByTitle('Remove from cart'));
		expect(within(RemoveButton[1]).getByTitle('Remove from cart'));
		expect(RemoveButton[0].classList.contains('md:tw-hidden')).toBe(true); // mobile version
		expect(RemoveButton[1].classList.contains('md:tw-flex')).toBe(true); // tablet and up sizes

		getByText('Matched by Coca Cola Foundation');

		const LoanPromoCredit = getByTestId('basket-loan-promo-credit');
		expect(within(LoanPromoCredit).getByText('25.00 credit applied'));
		expect(within(LoanPromoCredit).getByText('AppDynamics'));
		expect(within(LoanPromoCredit).getByText('Sponsored by:'));
	});

	it('should not show a promo credit badge when applied is 0', () => {
		const loan = {
			...loanReservation,
			creditsUsed: [{
				...loanReservation.creditsUsed[0],
				applied: '0.00',
			}]
		};
		const { queryByTestId } = render(
			BasketItem,
			{
				global: {
					...globalOptions,
					stubs: { LoanReservation: { ...emptyComponent } },
					plugins: [router],
				},
				props: {
					disableRedirects: false,
					loan,
					teams: [],
				},
			}
		);

		expect(queryByTestId('basket-loan-promo-credit')).toBeNull();
	});

	it('should show the applied amount on the promo credit badge, not the total amount', () => {
		const loan = {
			...loanReservation,
			creditsUsed: [{
				...loanReservation.creditsUsed[0],
				amount: '25.00',
				applied: '15.00',
			}]
		};
		const { getByTestId } = render(
			BasketItem,
			{
				global: {
					...globalOptions,
					stubs: { LoanReservation: { ...emptyComponent } },
					plugins: [router],
				},
				props: {
					disableRedirects: false,
					loan,
					teams: [],
				},
			}
		);

		const LoanPromoCredit = getByTestId('basket-loan-promo-credit');
		expect(within(LoanPromoCredit).getByText('15.00 credit applied'));
		expect(within(LoanPromoCredit).queryByText('25.00 credit applied')).toBeNull();
	});

	describe('simultaneous matching', () => {
		const matchers = [
			{
				managedAccountId: 203995508, displayName: 'Capital One', ratio: 3, logo: null
			},
			{
				managedAccountId: 204181523, displayName: 'the Tripadvisor Foundation', ratio: 1, logo: null
			},
		];

		// Mock apollo returning the multiMatchingEnabled setting that useMultiMatching reads.
		function matchingApollo(multiMatchingEnabled = true) {
			const data = {
				general: {
					multiMatchingEnabled: {
						key: 'multiMatchingEnabled',
						value: String(multiMatchingEnabled),
					},
				},
			};
			return {
				readFragment: () => {},
				readQuery: () => {},
				query: () => Promise.resolve({ data }),
				watchQuery: () => ({
					subscribe: observer => {
						observer.next({ data });
						return { unsubscribe: () => {} };
					},
				}),
				mutate: () => Promise.resolve({}),
			};
		}

		function renderWithFlag(loan, multiMatchingEnabled = true) {
			return render(BasketItem, {
				global: {
					...globalOptions,
					provide: { ...globalOptions.provide, apollo: matchingApollo(multiMatchingEnabled) },
					stubs: { LoanReservation: { ...emptyComponent } },
					plugins: [router],
				},
				props: { disableRedirects: false, loan, teams: [] },
			});
		}

		it('shows simultaneous matching text when the flag is on, simultaneousMatching is present '
			+ 'and matchingText is empty', async () => {
			const loan = {
				...loanReservation,
				loan: {
					...loanReservation.loan,
					matchingText: '',
					simultaneousMatching: matchers,
				},
			};
			const { getByTestId } = renderWithFlag(loan);
			await flushPromises();
			// 1 base + Capital One ratio 3 + Tripadvisor ratio 1 = 5x
			const matchingText = getByTestId('basket-loan-matching-text').textContent;
			expect(matchingText).toContain('5x matching by contributing partners');
		});

		it('shows simultaneous matching text even when matchingText is also present', async () => {
			const loan = {
				...loanReservation,
				loan: {
					...loanReservation.loan,
					matchingText: 'Coca Cola Foundation',
					simultaneousMatching: matchers,
				},
			};
			const { getByTestId } = renderWithFlag(loan);
			await flushPromises();
			const matchingText = getByTestId('basket-loan-matching-text').textContent;
			expect(matchingText).toContain('5x matching by contributing partners');
		});

		it('falls back to matchingText when the multiMatching flag is off, even if matchers are present', async () => {
			const loan = {
				...loanReservation,
				loan: {
					...loanReservation.loan,
					matchingText: 'Coca Cola Foundation',
					simultaneousMatching: matchers,
				},
			};
			const { getByTestId } = renderWithFlag(loan, false);
			await flushPromises();
			expect(getByTestId('basket-loan-matching-text').textContent).toContain('Matched by Coca Cola Foundation');
		});

		it('does not render the matcher when the flag is off and only simultaneousMatching is present', async () => {
			const loan = {
				...loanReservation,
				loan: {
					...loanReservation.loan,
					matchingText: '',
					simultaneousMatching: matchers,
				},
			};
			const { queryByTestId } = renderWithFlag(loan, false);
			await flushPromises();
			expect(queryByTestId('basket-loan-matching-text')).toBeNull();
		});

		it('falls back to matchingText when simultaneousMatching is empty', async () => {
			const loan = {
				...loanReservation,
				loan: {
					...loanReservation.loan,
					matchingText: 'Coca Cola Foundation',
					simultaneousMatching: [],
				},
			};
			const { getByTestId } = renderWithFlag(loan);
			await flushPromises();
			expect(getByTestId('basket-loan-matching-text').textContent).toContain('Matched by Coca Cola Foundation');
		});
	});

	it('should show amounts 1,000 and over for logged in user and huge amount enabled', () => {
		loanReservation.expiryTime = '2050-09-19T19:02:10Z';
		render(
			BasketItem,
			{
				global: {
					...globalOptions,
					stubs: {
						LoanReservation: { ...emptyComponent },
					},
					plugins: [router],
				},
				props: {
					disableMatching: false,
					disableRedirects: false,
					loan: loanReservation,
					teams: basketLoanTeams,
					isLoggedIn: true,
				},
			},
		);

		const LoanPrice = document.getElementById('loan-price');
		expect(within(LoanPrice).getByRole('option', { name: '$1,000' }));
		expect(within(LoanPrice).getByRole('option', { name: '$2,000' }));
		expect(within(LoanPrice).getByRole('option', { name: '$3,685' }));
	});

	describe('achievement / goal pill suppression', () => {
		const renderItem = (props = {}) => render(BasketItem, {
			global: {
				...globalOptions,
				plugins: [router],
				stubs: {
					LoanReservation: { ...emptyComponent },
					KvCartPill: {
						name: 'KvCartPill',
						props: ['customMessage'],
						template: '<div data-testid="cart-pill">{{ customMessage }}<slot name="icon" /></div>',
					},
				},
			},
			props: {
				disableMatching: false,
				disableRedirects: false,
				loan: loanReservation,
				teams: basketLoanTeams,
				...props,
			},
		});

		it('shows the achievement pill when nudges are not suppressed and loan contributes to an achievement', () => {
			const { queryByTestId } = renderItem({
				contributesInAchievement: true,
				suppressAchievementNudges: false,
				loadingGoalData: false,
			});
			expect(queryByTestId('cart-pill')).not.toBeNull();
		});

		it('hides the achievement pill when nudges are suppressed and the loan does not contribute to the goal', () => {
			const { queryByTestId } = renderItem({
				contributesInAchievement: true,
				suppressAchievementNudges: true,
				loanContributesToGoal: false,
				loadingGoalData: false,
			});
			expect(queryByTestId('cart-pill')).toBeNull();
		});

		it('does not show the first-loan pill while nudges are suppressed', () => {
			const { queryByTestId } = renderItem({
				contributesInAchievement: false,
				suppressAchievementNudges: true,
				loanContributesToGoal: false,
				isFirstLoan: true,
				loadingGoalData: false,
			});
			expect(queryByTestId('cart-pill')).toBeNull();
		});

		it('still shows the goal-progress pill when nudges are suppressed and the loan contributes to the goal', () => {
			const { queryByTestId, getByText } = renderItem({
				contributesInAchievement: false,
				suppressAchievementNudges: true,
				loanContributesToGoal: true,
				loadingGoalData: false,
			});
			expect(queryByTestId('cart-pill')).not.toBeNull();
			expect(getByText('Supporting this loan reaches your annual goal!')).toBeTruthy();
		});

		it('hides the pill while goal data is still loading even when nudges are not suppressed', () => {
			const { queryByTestId } = renderItem({
				contributesInAchievement: true,
				suppressAchievementNudges: false,
				loadingGoalData: true,
			});
			expect(queryByTestId('cart-pill')).toBeNull();
		});
	});
});

describe('BasketItem in the new users checkout', () => {
	const renderItem = ({ isVariant, loan = loanReservation, teams = [] } = {}) => render(BasketItem, {
		global: {
			...globalOptions,
			stubs: { LoanReservation: { ...emptyComponent } },
			plugins: [router],
			provide: {
				...globalOptions.provide,
				[NEW_USERS_CHECKOUT_EXP_INJECT_KEY]: isVariant,
			},
		},
		props: {
			loan,
			teams,
			isFirstLoan: true,
			loadingGoalData: false,
		},
	});

	it('shows the achievement pill and both remove icons in control', () => {
		const { getByText, getAllByTestId } = renderItem({ isVariant: false });

		getByText('Supporting this loan reaches an achievement!');
		expect(getAllByTestId('removeBasketItem')).toHaveLength(2);
	});

	it('hides the achievement pill', () => {
		const { queryByText } = renderItem({ isVariant: true });

		expect(queryByText('Supporting this loan reaches an achievement!')).toBeNull();
	});

	it('replaces both remove icons with one Remove link', () => {
		const { getAllByTestId } = renderItem({ isVariant: true });

		const removes = getAllByTestId('removeBasketItem');
		expect(removes).toHaveLength(1);
		expect(removes[0].textContent.trim()).toBe('Remove');
	});

	it('shows the loan image at every size', () => {
		const { getByTestId } = renderItem({ isVariant: true });

		expect(getByTestId('basket-loan-image').closest('.tw-hidden')).toBeNull();
	});

	const sponsoredLoan = {
		...loanReservation,
		creditsUsed: [{
			...loanReservation.creditsUsed[0],
			amount: '20.00',
			applied: '20.00',
			promoFund: { id: 1, displayName: 'Hamilton Family foundation' },
		}],
	};

	it('tags a sponsored credit as a pill with the sponsor on one line', () => {
		const { getAllByTestId } = renderItem({ isVariant: true, loan: sponsoredLoan });

		getAllByTestId('basket-loan-promo-credit').forEach(tag => {
			within(tag).getByText('$20.00 credit applied');
			expect(within(tag).getByText('Hamilton Family foundation').parentElement.textContent)
				.toMatch(/^\s*Sponsored by:\s*Hamilton Family foundation\s*$/);
		});
	});

	it('shows the tag beside the name on large screens and under the amount on smaller ones', () => {
		const { getAllByTestId, getByTestId } = renderItem({ isVariant: true, loan: sponsoredLoan });
		const [beside, under] = getAllByTestId('basket-loan-promo-credits');

		expect(getByTestId('basket-loan-info').contains(beside)).toBe(true);
		expect(beside.className).toContain('tw-hidden lg:tw-flex');
		const nodes = [...document.querySelectorAll(
			'[data-testid="basket-loan-price-selector"], [data-testid="basket-loan-promo-credits"]',
		)];
		expect(nodes.indexOf(under)).toBeGreaterThan(nodes.indexOf(getByTestId('basket-loan-price-selector')));
		expect(under.className).toContain('lg:tw-hidden');
	});

	it('holds the floated team selector in its own box so the tag keeps its gap below it', () => {
		const { getByTestId } = renderItem({ isVariant: true, loan: sponsoredLoan, teams: basketLoanTeams });

		const teamWrapper = getByTestId('basket-loan-info').querySelector('.team-select-wrapper');
		expect(teamWrapper.className).toContain('tw-flow-root');
		expect(teamWrapper.className).not.toContain('tw-mb-1');
	});

	it('adds no tag space for a loan without credits', () => {
		const loan = { ...loanReservation, creditsUsed: [] };
		const { queryByTestId } = renderItem({ isVariant: true, loan });

		expect(queryByTestId('basket-loan-promo-credits')).toBeNull();
	});

	it('keeps the control tag', () => {
		const { getByTestId } = renderItem({ isVariant: false, loan: sponsoredLoan });

		within(getByTestId('basket-loan-promo-credit')).getByText('20.00 credit applied');
	});
});
