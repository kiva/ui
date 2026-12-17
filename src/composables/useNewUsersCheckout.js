import { computed, toValue } from 'vue';
import numeral from 'numeral';
import { parseMoney } from '#src/util/numberUtils';

const formatUsd = amount => numeral(amount).format('$0,0.00');

// Empty for a missing amount, so an unloaded value never reads as $0.00
const formatLoaded = amount => (amount == null ? '' : formatUsd(amount));

// Empty for a zero amount, so the row it fills can hide
const formatPositive = amount => (parseMoney(amount) > 0 ? formatUsd(amount) : '');

/**
 * Derives the values the new users checkout layout shows from the basket totals.
 *
 * @param {object|Function|import('vue').Ref} totals The basket totals, or a getter or ref of them
 * @param {boolean|Function|import('vue').Ref} applyKivaCreditToDonation Whether Kiva Credit may pay the donation
 * @returns {object} Formatted amounts for the support summary rows and the total
 */
export default function useNewUsersCheckout(totals, applyKivaCreditToDonation) {
	const values = computed(() => toValue(totals) ?? {});

	const loanAmount = computed(() => formatLoaded(values.value.loanReservationTotal));
	const donationAmount = computed(() => formatLoaded(values.value.donationTotal));
	const kivaCardAmount = computed(() => formatPositive(values.value.redemptionCodeAppliedTotal));
	const kivaCreditToReapply = computed(() => formatPositive(values.value.kivaCreditToReapply));

	const kivaCreditApplied = computed(() => {
		const applied = parseMoney(values.value.kivaCreditAppliedTotal);
		// Credit comes back covering the donation too; kept off it, the balance pays only loans and Kiva Cards
		if (toValue(applyKivaCreditToDonation) === false) {
			const nonDonationTotal = parseMoney(values.value.loanReservationTotal)
				+ parseMoney(values.value.kivaCardTotal);
			return formatPositive(Math.min(applied, nonDonationTotal));
		}
		return formatPositive(applied);
	});

	const formattedTotal = computed(() => formatLoaded(values.value.creditAmountNeeded));

	return {
		loanAmount,
		donationAmount,
		kivaCardAmount,
		kivaCreditApplied,
		kivaCreditToReapply,
		formattedTotal,
	};
}
