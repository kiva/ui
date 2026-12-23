import { computed, watch } from 'vue';
import impactFirstLoanQuery from '#src/graphql/query/portfolio/impactFirstLoan.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import getFirstFundedTransaction from '#src/util/myFirstLoan';
import { isLoanAnonymous } from '#src/util/myKiva/myKivaJourneyCardUtils';
import useApolloQuery from '#src/composables/useApolloQuery';

const operation = { query: impactFirstLoanQuery, lazy: true };

/**
 * The lender's first funded loan and when they lent to it. Loaded when the calling component nears the viewport.
 * An anonymized first loan gives no loan rather than the next one, which wouldn't be their first.
 *
 * @returns {{
 *   loan: import('vue').ComputedRef<object|null>,
 *   loanedOn: import('vue').ComputedRef<string|null>,
 *   loading: import('vue').Ref<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function useImpactFirstLoan() {
	const { result, loading, error: queryError } = useApolloQuery(operation);

	watch(queryError, e => {
		if (e) {
			logReadQueryError(e, 'useImpactFirstLoan impactFirstLoan');
		}
	});

	const transaction = computed(() => {
		const first = getFirstFundedTransaction(result.value?.my?.transactions?.values);
		return first && !isLoanAnonymous(first.loan) ? first : null;
	});

	const loan = computed(() => transaction.value?.loan ?? null);
	const loanedOn = computed(() => transaction.value?.createTime ?? null);
	const error = computed(() => !!queryError.value);

	return {
		loan,
		loanedOn,
		loading,
		error,
	};
}
