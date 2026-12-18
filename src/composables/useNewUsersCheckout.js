import { computed, toValue } from 'vue';
import { formatUsdIfPositive, formatUsdIfPresent, parseMoney } from '#src/util/numberUtils';

/**
 * Derives the values the new users checkout layout shows from the basket totals.
 *
 * @param {object|Function|import('vue').Ref} totals The basket totals, or a getter or ref of them
 * @param {boolean|Function|import('vue').Ref} applyKivaCreditToDonation Whether Kiva Credit may pay the donation
 * @returns {object} Formatted amounts for the support summary rows and the total
 */
export default function useNewUsersCheckout(totals, applyKivaCreditToDonation) {
	const values = computed(() => toValue(totals) ?? {});

	const loanAmount = computed(() => formatUsdIfPresent(values.value.loanReservationTotal));
	const donationAmount = computed(() => formatUsdIfPresent(values.value.donationTotal));
	const kivaCardPurchaseAmount = computed(() => formatUsdIfPositive(values.value.kivaCardTotal));
	const kivaCardAmount = computed(() => formatUsdIfPositive(values.value.redemptionCodeAppliedTotal));
	const kivaCreditToReapply = computed(() => formatUsdIfPositive(values.value.kivaCreditToReapply));

	const kivaCreditApplied = computed(() => {
		const applied = parseMoney(values.value.kivaCreditAppliedTotal);
		// Credit comes back covering the donation too; kept off it, the balance pays only loans and Kiva Cards
		if (toValue(applyKivaCreditToDonation) === false) {
			const nonDonationTotal = parseMoney(values.value.loanReservationTotal)
				+ parseMoney(values.value.kivaCardTotal);
			return formatUsdIfPositive(Math.min(applied, nonDonationTotal));
		}
		return formatUsdIfPositive(applied);
	});

	const formattedTotal = computed(() => formatUsdIfPresent(values.value.creditAmountNeeded));

	return {
		loanAmount,
		donationAmount,
		kivaCardPurchaseAmount,
		kivaCardAmount,
		kivaCreditApplied,
		kivaCreditToReapply,
		formattedTotal,
	};
}
