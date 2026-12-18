import { render, fireEvent } from '@testing-library/vue';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { flushPromises } from '@vue/test-utils';
import NewUsersSupportSummary from '#src/components/Checkout/NewUsersSupportSummary';
import { globalOptions } from '../../../specUtils';

const basket = overrides => ({
	loanReservationTotal: '25.00',
	donationTotal: '5.00',
	redemptionCodeAppliedTotal: '0.00',
	kivaCreditAppliedTotal: '0.00',
	kivaCreditToReapply: '0.00',
	kivaCardTotal: '0.00',
	creditAmountNeeded: '30.00',
	...overrides,
});

const renderSummary = (props = {}) => {
	const kvTrackEvent = vi.fn();
	const mutate = vi.fn().mockResolvedValue({});
	const utils = render(NewUsersSupportSummary, {
		props: {
			totals: basket(),
			...props,
		},
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, apollo: { mutate }, $kvTrackEvent: kvTrackEvent },
			mocks: { ...globalOptions.mocks, $kvTrackEvent: kvTrackEvent, $showTipMsg: vi.fn() },
		},
	});
	return { ...utils, kvTrackEvent, mutate };
};

const rowLabels = container => [...container.querySelectorAll('[data-testid^="support-summary-"] > :first-child')]
	.map(el => el.textContent.trim());

describe('NewUsersSupportSummary', () => {
	it.each([
		['applied', { kivaCreditAppliedTotal: '10.00', kivaCreditToReapply: '0.00' }, 1000],
		['not-applied', { kivaCreditToReapply: '15.00', creditAvailableTotal: '15.00' }, 1500],
	])('tracks the basket as shown with Kiva Credit %s, as the order totals do', (property, totals, value) => {
		const { kvTrackEvent } = renderSummary({ totals: basket({ itemTotal: '30.00', ...totals }) });

		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'show', 'kiva-credit', property, value);
		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'show', 'basket-size', null, 3000);
	});

	it('lists the loan amount, donation and total in order', () => {
		const { container, getByTestId } = renderSummary();

		expect(rowLabels(container)).toEqual(['Loan amount', 'Donation to Kiva', 'Total']);
		expect(getByTestId('support-summary-loan').textContent).toContain('$25.00');
		expect(getByTestId('support-summary-donation').textContent).toContain('$5.00');
		expect(getByTestId('support-summary-total').textContent).toContain('$30.00');
	});

	it('lists Kiva Cards bought in the basket after the loan amount', () => {
		const { container, getByTestId } = renderSummary({
			totals: basket({ kivaCardTotal: '50.00', creditAmountNeeded: '80.00' }),
		});

		expect(rowLabels(container)).toEqual(['Loan amount', 'Kiva Card purchase', 'Donation to Kiva', 'Total']);
		expect(getByTestId('support-summary-kiva-card-purchase').textContent).toContain('$50.00');
	});

	it('shows the donation even when it is zero', () => {
		const { getByTestId } = renderSummary({ totals: basket({ donationTotal: '0.00' }) });

		expect(getByTestId('support-summary-donation').textContent).toContain('$0.00');
	});

	it('subtracts an applied Kiva Card after the donation', () => {
		const { container, getByTestId } = renderSummary({
			totals: basket({ redemptionCodeAppliedTotal: '25.00', creditAmountNeeded: '5.00' }),
		});

		expect(rowLabels(container)).toEqual(['Loan amount', 'Donation to Kiva', 'Kiva Card', 'Total']);
		expect(getByTestId('support-summary-kiva-card').textContent).toContain('-$25.00');
		expect(getByTestId('support-summary-total').textContent).toContain('$5.00');
	});

	it('lists applied Kiva Credit after the loan amount', () => {
		const { container, getByTestId } = renderSummary({
			totals: basket({ kivaCreditAppliedTotal: '10.00', creditAmountNeeded: '20.00' }),
		});

		expect(rowLabels(container)).toEqual(['Loan amount', 'Kiva Credit', 'Donation to Kiva', 'Total']);
		expect(getByTestId('support-summary-kiva-credit').textContent).toContain('-$10.00');
	});

	it('names the credit row with the label it is given', () => {
		const { getByTestId } = renderSummary({
			totals: basket({ kivaCreditAppliedTotal: '10.00' }),
			kivaCreditLabel: 'Account balance',
		});

		expect(getByTestId('support-summary-kiva-credit').textContent).toContain('Account balance');
	});

	it('hides the Kiva Card and Kiva Credit rows when there is none', () => {
		const { queryByTestId } = renderSummary();

		expect(queryByTestId('support-summary-kiva-card')).toBeNull();
		expect(queryByTestId('support-summary-kiva-credit')).toBeNull();
	});

	it('shows the Kiva Card drawer', () => {
		expect(renderSummary().queryByText('Have a Kiva Card?')).not.toBeNull();
	});

	it('hides the Kiva Card drawer for guest checkout', () => {
		expect(renderSummary({ showKivaCardForm: false }).queryByText('Have a Kiva Card?')).toBeNull();
	});

	it.each([
		['support-summary-remove-kiva-credit', { kivaCreditAppliedTotal: '10.00' }, 'Remove Credit Success'],
		['support-summary-apply-kiva-credit', { kivaCreditToReapply: '10.00' }, 'Apply Credit Success'],
	])('refreshes the totals after %s succeeds', async (testId, overrides, trackLabel) => {
		const {
			getByTestId, kvTrackEvent, mutate, emitted
		} = renderSummary({ totals: basket(overrides) });

		await fireEvent.click(getByTestId(testId));
		await flushPromises();

		expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ variables: { creditType: 'kiva_credit' } }));
		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'Kiva Credit', trackLabel);
		expect(emitted().refreshtotals).toBeTruthy();
		// The page refetches the totals and clears the updating state itself
		expect(emitted()['updating-totals']).toEqual([[true]]);
	});

	it.each([
		['support-summary-remove-kiva-credit', { kivaCreditAppliedTotal: '10.00' }],
		['support-summary-apply-kiva-credit', { kivaCreditToReapply: '10.00' }],
	])('stops updating without a refresh when %s fails', async (testId, overrides) => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { getByTestId, mutate, emitted } = renderSummary({ totals: basket(overrides) });
		mutate.mockRejectedValue(new Error('network'));

		await fireEvent.click(getByTestId(testId));
		await flushPromises();

		expect(emitted()['updating-totals']).toEqual([[true], [false]]);
		expect(emitted().refreshtotals).toBeUndefined();
		consoleError.mockRestore();
	});
});
