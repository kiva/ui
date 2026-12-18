import { ref } from 'vue';
import useNewUsersCheckout from '#src/composables/useNewUsersCheckout';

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

describe('useNewUsersCheckout', () => {
	describe('formattedTotal', () => {
		it('shows the amount still due after credits', () => {
			const { formattedTotal } = useNewUsersCheckout(() => basket({
				itemTotal: '30.00',
				redemptionCodeAppliedTotal: '25.00',
				creditAmountNeeded: '5.00',
			}));

			expect(formattedTotal.value).toBe('$5.00');
		});

		it('formats larger totals with separators', () => {
			const { formattedTotal } = useNewUsersCheckout(() => basket({ creditAmountNeeded: '1234.5' }));

			expect(formattedTotal.value).toBe('$1,234.50');
		});

		it('shows a zero total as $0.00', () => {
			expect(useNewUsersCheckout(() => basket({ creditAmountNeeded: '0.00' })).formattedTotal.value)
				.toBe('$0.00');
		});

		it('shows no total until the totals load', () => {
			expect(useNewUsersCheckout(() => ({})).formattedTotal.value).toBe('');
			expect(useNewUsersCheckout(() => undefined).formattedTotal.value).toBe('');
		});

		it('follows basket changes', () => {
			const totals = ref(basket({ creditAmountNeeded: '25.00' }));
			const { formattedTotal } = useNewUsersCheckout(totals);
			expect(formattedTotal.value).toBe('$25.00');

			totals.value = basket({ creditAmountNeeded: '30.00' });

			expect(formattedTotal.value).toBe('$30.00');
		});
	});

	it.each([
		['0.00', ''],
		['50', '$50.00'],
	])('formats Kiva Cards bought for %j as %j', (kivaCardTotal, expected) => {
		const { kivaCardPurchaseAmount } = useNewUsersCheckout(() => basket({ kivaCardTotal }));

		expect(kivaCardPurchaseAmount.value).toBe(expected);
	});

	it('formats the loan and donation amounts', () => {
		const { loanAmount, donationAmount } = useNewUsersCheckout(() => basket());

		expect(loanAmount.value).toBe('$25.00');
		expect(donationAmount.value).toBe('$5.00');
	});

	it('shows a zero donation as $0.00', () => {
		expect(useNewUsersCheckout(() => basket({ donationTotal: '0.00' })).donationAmount.value).toBe('$0.00');
	});

	describe('kivaCardAmount', () => {
		it('formats the applied Kiva Card amount', () => {
			const { kivaCardAmount } = useNewUsersCheckout(() => basket({ redemptionCodeAppliedTotal: '25.00' }));

			expect(kivaCardAmount.value).toBe('$25.00');
		});

		it('is empty when no card is applied', () => {
			expect(useNewUsersCheckout(() => basket()).kivaCardAmount.value).toBe('');
		});
	});

	describe('Kiva Credit', () => {
		it('formats the applied credit and the credit to re-apply', () => {
			const { kivaCreditApplied, kivaCreditToReapply } = useNewUsersCheckout(() => basket({
				kivaCreditAppliedTotal: '30.00',
				kivaCreditToReapply: '10.00',
			}));

			expect(kivaCreditApplied.value).toBe('$30.00');
			expect(kivaCreditToReapply.value).toBe('$10.00');
		});

		it('is empty when there is no credit', () => {
			const { kivaCreditApplied, kivaCreditToReapply } = useNewUsersCheckout(() => basket());

			expect(kivaCreditApplied.value).toBe('');
			expect(kivaCreditToReapply.value).toBe('');
		});

		it('caps the applied credit at loans and Kiva Cards when it is kept off the donation', () => {
			const { kivaCreditApplied } = useNewUsersCheckout(
				() => basket({ kivaCreditAppliedTotal: '30.00' }),
				() => false,
			);

			expect(kivaCreditApplied.value).toBe('$25.00');
		});

		it('keeps the full applied credit when it may cover the donation', () => {
			const { kivaCreditApplied } = useNewUsersCheckout(
				() => basket({ kivaCreditAppliedTotal: '30.00' }),
				() => true,
			);

			expect(kivaCreditApplied.value).toBe('$30.00');
		});
	});
});
