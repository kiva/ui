import { computed, toValue } from 'vue';
import numeral from 'numeral';

/**
 * Derives the values the new users checkout layout shows from the basket totals.
 *
 * @param {object|Function|import('vue').Ref} totals The basket totals, or a getter or ref of them
 * @returns {{ formattedTotal: import('vue').ComputedRef<string> }}
 */
export default function useNewUsersCheckout(totals) {
	// Empty until the totals load, so a missing total never reads as $0.00
	const formattedTotal = computed(() => {
		const itemTotal = toValue(totals)?.itemTotal;
		return itemTotal == null ? '' : numeral(itemTotal).format('$0,0.00');
	});

	return { formattedTotal };
}
