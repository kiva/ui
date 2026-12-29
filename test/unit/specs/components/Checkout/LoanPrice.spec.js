/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { flushPromises } from '@vue/test-utils';
import { render } from '@testing-library/vue';
import LoanPrice from '#src/components/Checkout/LoanPrice';
import { globalOptions } from '../../../specUtils';

// Exercised at the method level, matching the sibling RemoveBasketItem spec: the point is the
// error branch, not the rendered price selector.
describe('LoanPrice.vue resizing an item while a checkout is running', () => {
	const createContext = ({ type, errors }) => ({
		apollo: { mutate: vi.fn().mockResolvedValue({ errors }) },
		type,
		loanId: 123,
		idsInGroup: [1, 2],
		price: '$25',
		selectedOption: '$50',
		cachedSelection: '$25',
		$emit: vi.fn(),
		$showTipMsg: vi.fn(),
		$closeTipMsg: vi.fn(),
		$kvTrackEvent: vi.fn(),
	});

	it.each([
		['loan', 'checkout_in_progress'],
		['loan', 'shop.checkoutInProgress'],
		['kivaCard', 'shop.checkoutInProgress'],
	])('shows the checkout in progress message when resizing a %s fails with %s', async (type, code) => {
		const { CHECKOUT_IN_PROGRESS_MESSAGE } = await import('#src/util/basketUtils');
		const context = createContext({
			type,
			errors: [{ message: 'engineer placeholder copy', extensions: { code } }],
		});

		LoanPrice.methods.updateLoanReservation.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith(CHECKOUT_IN_PROGRESS_MESSAGE, 'error');
		// The amount was not changed, so the selector must snap back.
		expect(context.selectedOption).toBe('$25');
	});

	it('still shows the backend message for unrelated errors', async () => {
		const context = createContext({
			type: 'loan',
			errors: [{ message: 'something else went wrong', extensions: { code: 'other' } }],
		});

		LoanPrice.methods.updateLoanReservation.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith('something else went wrong', 'error');
	});
});

describe('LoanPrice.vue remove control', () => {
	const renderPrice = props => render(LoanPrice, {
		props: {
			loanId: 123, type: 'loan', loanAmount: '1000', fundedAmount: '0', reservedAmount: '0', ...props,
		},
		global: globalOptions,
	});

	it.each([
		['an amount selector', '25.00'],
		['a fixed amount', '15.00'],
	])('shows Remove as text beside %s', (_, price) => {
		const { getByTestId } = renderPrice({ price, removeAsLink: true });

		expect(getByTestId('removeBasketItem').textContent.trim()).toBe('Remove');
	});

	it('keeps the close icon by default', () => {
		const { getByTestId } = renderPrice({ price: '25.00' });

		expect(getByTestId('removeBasketItem').textContent.trim()).toBe('Close');
	});
});

describe('LoanPrice.vue after a successful resize', () => {
	it.each(['loan', 'kivaCard'])('leaves a %s in the updating state for the totals refresh to end', async type => {
		const context = {
			apollo: { mutate: vi.fn().mockResolvedValue({}) },
			type,
			loanId: 123,
			idsInGroup: [1, 2],
			price: '25.00',
			selectedOption: '50',
			cachedSelection: '25',
			$emit: vi.fn(),
			$closeTipMsg: vi.fn(),
			$kvTrackEvent: vi.fn(),
		};

		LoanPrice.methods.updateLoanReservation.call(context);
		await flushPromises();

		expect(context.$emit).toHaveBeenCalledWith('refreshtotals');
		expect(context.$emit).not.toHaveBeenCalledWith('updating-totals', false);
	});
});
