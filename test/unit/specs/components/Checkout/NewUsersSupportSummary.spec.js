import { h } from 'vue';
import { routerKey } from 'vue-router';
import { render, fireEvent } from '@testing-library/vue';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { flushPromises } from '@vue/test-utils';
import NewUsersSupportSummary from '#src/components/Checkout/NewUsersSupportSummary';
import { globalOptions, mockRouterObject } from '../../../specUtils';

// Shows its props so a spec can see what the confirmation would say, and confirms on click
const VerifyRemovePromoCreditStub = {
	name: 'VerifyRemovePromoCredit',
	props: ['visible', 'appliedPromoTotal', 'promoFundDisplayName', 'activeCreditType'],
	emits: ['credit-removed', 'promo-opt-out-lightbox-closed', 'updating-totals'],
	setup(props, { emit }) {
		return () => (props.visible ? h('button', {
			'data-testid': 'remove-promo-confirmation',
			'data-credit-type': props.activeCreditType,
			'data-amount': props.appliedPromoTotal,
			// Closes as the removal starts, then reports it done, as the real confirmation does
			onClick: () => {
				emit('promo-opt-out-lightbox-closed');
				emit('credit-removed');
			},
		}) : null);
	},
};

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
	const router = { ...mockRouterObject, push: vi.fn() };
	const utils = render(NewUsersSupportSummary, {
		props: {
			totals: basket(),
			...props,
		},
		global: {
			...globalOptions,
			provide: {
				...globalOptions.provide, apollo: { mutate }, $kvTrackEvent: kvTrackEvent, [routerKey]: router,
			},
			mocks: { ...globalOptions.mocks, $kvTrackEvent: kvTrackEvent, $showTipMsg: vi.fn() },
			stubs: { VerifyRemovePromoCredit: VerifyRemovePromoCreditStub },
		},
	});
	return {
		...utils, kvTrackEvent, mutate, router,
	};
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

		expect(rowLabels(container)).toEqual(['Loan amount', 'Kiva gift card', 'Donation to Kiva', 'Total']);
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

	describe('promotions', () => {
		const promoFund = { displayName: 'Hamilton Family foundation' };
		const lendingCredit = basket({ bonusAppliedTotal: '15.00', creditAmountNeeded: '15.00' });
		const sponsoredCredit = basket({ universalCodeAppliedTotal: '20.00', creditAmountNeeded: '10.00' });

		it('subtracts a lending credit as a Kiva promotion after the loan amount', () => {
			const { container, getByTestId } = renderSummary({ totals: lendingCredit });

			expect(rowLabels(container)).toEqual(['Loan amount', 'Kiva promotion', 'Donation to Kiva', 'Total']);
			expect(getByTestId('support-summary-promotion').textContent).toContain('-$15.00');
		});

		it('names a sponsored credit after its partner and adds the footnote under the total', () => {
			const { getByTestId } = renderSummary({ totals: sponsoredCredit, promoFund });

			expect(getByTestId('support-summary-promotion').textContent)
				.toContain('Hamilton Family foundation promotion*');
			expect(getByTestId('support-summary-promotion').textContent).toContain('-$20.00');
			expect(getByTestId('support-summary-upc-disclaimer').textContent.replace(/\s+/g, ' ').trim()).toBe(
				'*Remember to use all your Hamilton Family foundation credits in one transaction. '
				+ 'You cannot use the remaining credits later.',
			);
		});

		it('leaves the footnote out for a lending credit', () => {
			const { queryByTestId } = renderSummary({ totals: lendingCredit });

			expect(queryByTestId('support-summary-upc-disclaimer')).toBeNull();
		});

		it('shows no promotion row without one', () => {
			const { queryByTestId } = renderSummary();

			expect(queryByTestId('support-summary-promotion')).toBeNull();
		});

		it('asks before removing the promotion', async () => {
			const { getByTestId, queryByTestId } = renderSummary({ totals: sponsoredCredit, promoFund });

			expect(queryByTestId('remove-promo-confirmation')).toBeNull();
			await fireEvent.click(getByTestId('support-summary-remove-promotion'));

			const confirmation = getByTestId('remove-promo-confirmation');
			expect(confirmation.dataset.creditType).toBe('universal_code');
			expect(confirmation.dataset.amount).toBe('$20.00');
		});

		it('refreshes the totals and drops the promo link from the address once removed', async () => {
			const {
				getByTestId, queryByTestId, emitted, router,
			} = renderSummary({ totals: lendingCredit });

			await fireEvent.click(getByTestId('support-summary-remove-promotion'));
			await fireEvent.click(getByTestId('remove-promo-confirmation'));

			expect(emitted().refreshtotals).toHaveLength(1);
			expect(router.push).toHaveBeenCalledWith('/');
			expect(queryByTestId('remove-promo-confirmation')).toBeNull();
		});

		it('describes the sponsor in a tooltip on the promotion, as the order totals do', () => {
			const described = { ...promoFund, displayDescription: 'Matches every new lender' };
			const { getByTestId } = renderSummary({ totals: sponsoredCredit, promoFund: described });

			const tooltip = getByTestId('support-summary-promotion-tooltip');
			expect(tooltip.textContent).toContain('Matches every new lender');
			expect(getByTestId('support-summary-promotion').querySelector('#support-summary-promo-name'))
				.not.toBeNull();
		});

		it('leaves the tooltip out when the sponsor has no description', () => {
			const { queryByTestId } = renderSummary({ totals: sponsoredCredit, promoFund });

			expect(queryByTestId('support-summary-promotion-tooltip')).toBeNull();
		});

		it('removes a sponsored credit by its own type', async () => {
			const { getByTestId, emitted, router } = renderSummary({ totals: sponsoredCredit, promoFund });

			await fireEvent.click(getByTestId('support-summary-remove-promotion'));
			expect(getByTestId('remove-promo-confirmation').dataset.creditType).toBe('universal_code');
			await fireEvent.click(getByTestId('remove-promo-confirmation'));

			expect(emitted().refreshtotals).toHaveLength(1);
			expect(router.push).toHaveBeenCalledWith('/');
		});
	});

	it('names a giving fund donation', () => {
		const { container } = renderSummary({ givingFundDonation: true });

		expect(rowLabels(container)).toEqual(['Loan amount', 'Donation to a giving fund', 'Total']);
	});

	it('lists only the donation and total for a donation-only basket', () => {
		const { container } = renderSummary({
			totals: basket({ loanReservationTotal: '0.00', donationTotal: '100.00', creditAmountNeeded: '100.00' }),
		});

		expect(rowLabels(container)).toEqual(['Donation to Kiva', 'Total']);
	});
});
