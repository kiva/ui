/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { flushPromises } from '@vue/test-utils';
import { fireEvent, render } from '@testing-library/vue';
import RemoveBasketItem from '#src/components/Checkout/RemoveBasketItem';
import { globalOptions } from '../../../specUtils';

// Exercised at the method level to keep the focus on the error branch rather than the rendered button.
describe('RemoveBasketItem.vue removing an item while a checkout is running', () => {
	const createContext = ({ type, errors }) => ({
		apollo: { mutate: vi.fn().mockResolvedValue({ errors }) },
		type,
		loanId: 123,
		idsInGroup: [1, 2],
		selectedOption: '$25',
		cachedSelection: '$25',
		$emit: vi.fn(),
		$showTipMsg: vi.fn(),
		$closeTipMsg: vi.fn(),
		$kvTrackEvent: vi.fn(),
		trackItemRemoved: vi.fn(),
	});

	it.each([
		['loan', 'checkout_in_progress'],
		['loan', 'shop.checkoutInProgress'],
		['kivaCard', 'shop.checkoutInProgress'],
	])('shows the checkout in progress message when removing a %s fails with %s', async (type, code) => {
		const { CHECKOUT_IN_PROGRESS_MESSAGE } = await import('#src/util/basketUtils');
		const context = createContext({
			type,
			errors: [{ message: 'engineer placeholder copy', extensions: { code } }],
		});

		RemoveBasketItem.methods.removeBasketItem.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith(CHECKOUT_IN_PROGRESS_MESSAGE, 'error');
		// The item was not removed, so the basket must not be treated as updated.
		expect(context.trackItemRemoved).not.toHaveBeenCalled();
	});

	it('still shows the backend message for unrelated errors', async () => {
		const context = createContext({
			type: 'loan',
			errors: [{ message: 'something else went wrong', extensions: { code: 'other' } }],
		});

		RemoveBasketItem.methods.removeBasketItem.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith('something else went wrong', 'error');
	});
});

describe('RemoveBasketItem.vue as a text link', () => {
	const renderButton = props => {
		const mutate = vi.fn().mockResolvedValue({ data: {} });
		const $kvTrackEvent = vi.fn();
		const utils = render(RemoveBasketItem, {
			props: { loanId: 123, type: 'loan', ...props },
			global: {
				...globalOptions,
				provide: { ...globalOptions.provide, apollo: { mutate } },
				mocks: {
					...globalOptions.mocks, $kvTrackEvent, $closeTipMsg: vi.fn(), $showTipMsg: vi.fn(),
				},
			},
		});
		return { ...utils, mutate, $kvTrackEvent };
	};

	it('shows the close icon by default', () => {
		const { getByTestId } = renderButton();

		expect(getByTestId('removeBasketItem').textContent.trim()).toBe('Close');
	});

	it('shows Remove and removes the loan with the same tracking', async () => {
		const { getByTestId, mutate, $kvTrackEvent } = renderButton({ asLink: true });
		const button = getByTestId('removeBasketItem');

		expect(button.textContent.trim()).toBe('Remove');
		await fireEvent.click(button);
		await flushPromises();

		expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { loanId: 123, price: 0 } }));
		expect($kvTrackEvent).toHaveBeenCalledWith('basket', 'Update Loan Amount', 'Loan Removed', 0, 0);
	});
});
