import { fireEvent, render } from '@testing-library/vue';
import InContextCheckout from '#src/components/Checkout/InContext/InContextCheckout';
import { getTransactionAnalyticsData } from '#src/util/checkoutUtils';
import { globalOptions } from '../../../../specUtils';

vi.mock('#src/util/checkoutUtils', async importOriginal => ({
	...await importOriginal(),
	getTransactionAnalyticsData: vi.fn(),
}));

describe('InContextCheckout completeTransaction', () => {
	const makeContext = (overrides = {}) => ({
		apollo: {},
		loans: [],
		kivaCards: [],
		donations: [],
		totals: { itemTotal: '25.00', creditAmountNeeded: '5.00' },
		autoRedirectToThanks: true,
		cookieStore: { get: vi.fn() },
		$kvTrackTransaction: vi.fn(),
		redirectToThanks: vi.fn(),
		$emit: vi.fn(),
		...overrides,
	});

	beforeEach(() => {
		getTransactionAnalyticsData.mockResolvedValue({ isFTD: true });
	});

	it('fires the transaction with the FTD status resolved from the cookies and deposit', async () => {
		const context = makeContext();

		await InContextCheckout.methods.completeTransaction.call(context, '12345');

		expect(getTransactionAnalyticsData).toHaveBeenCalledWith(context.apollo, null, {
			cookieStore: context.cookieStore,
			depositTotal: '5.00',
		});
		expect(context.$kvTrackTransaction).toHaveBeenCalledTimes(1);
		expect(context.$kvTrackTransaction).toHaveBeenCalledWith(expect.objectContaining({ isFTD: true }));
	});

	it('still fires the transaction and redirects when the FTD lookup fails', async () => {
		vi.useFakeTimers();
		const context = makeContext();
		getTransactionAnalyticsData.mockRejectedValue(new Error('network'));

		await InContextCheckout.methods.completeTransaction.call(context, '12345');

		expect(context.$kvTrackTransaction).toHaveBeenCalledTimes(1);
		vi.runAllTimers();
		expect(context.redirectToThanks).toHaveBeenCalledWith('12345');
		vi.useRealTimers();
	});
});

describe('InContextCheckout failed totals refresh', () => {
	const KivaCreditPaymentStub = {
		name: 'KivaCreditPayment',
		props: ['updatingTotals'],
		template: '<button data-testid="pay" :disabled="updatingTotals">Pay</button>',
	};

	const renderCheckout = props => render(InContextCheckout, {
		props: {
			isLoggedIn: true,
			totals: { itemTotal: '25.00', creditAmountNeeded: '0.00' },
			promoFund: {},
			...props,
		},
		global: {
			...globalOptions,
			mocks: { ...globalOptions.mocks, $route: { path: '/cc/test' } },
			stubs: {
				BasketItemsList: true,
				OrderTotals: true,
				KivaCreditPayment: KivaCreditPaymentStub,
			},
		},
	});

	it('leaves payment open and shows no retry when the totals are current', () => {
		const { getByTestId, queryByTestId } = renderCheckout();

		expect(queryByTestId('totals-refresh-failed')).toBeNull();
		expect(getByTestId('pay').disabled).toBe(false);
	});

	it('blocks payment without the loading overlay and retries the refresh on request', async () => {
		const { container, emitted, getByTestId } = renderCheckout({ totalsRefreshFailed: true });

		expect(getByTestId('totals-refresh-failed').textContent).toContain('We couldn\'t update your order total.');
		expect(getByTestId('pay').disabled).toBe(true);
		expect(container.querySelector('#updating-overlay')).toBeNull();

		await fireEvent.click(getByTestId('totals-refresh-retry'));

		expect(emitted().refreshtotals).toHaveLength(1);
	});
});
