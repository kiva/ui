import { computed, watch } from 'vue';
import freshProgressTransactionsQuery from '#src/graphql/query/freshProgressTransactions.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import { getRecentTransactionLoans } from '#src/util/myKivaUtils';
import useApolloQuery from '#src/composables/useApolloQuery';

const operation = { query: freshProgressTransactionsQuery, lazy: true };

/**
 * The logged-in lender's loan transactions, and those from the last 15 minutes that the achievement service
 * may not have processed yet. Loaded when the calling component nears the viewport.
 *
 * @returns {{
 *   transactions: import('vue').ComputedRef<object[]|null>,
 *   recentLoans: import('vue').ComputedRef<object[]>,
 *   loading: import('vue').Ref<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function useFreshProgressTransactions() {
	const { result, loading, error: queryError } = useApolloQuery(operation);

	watch(queryError, e => {
		if (e) {
			logReadQueryError(e, 'useFreshProgressTransactions freshProgressTransactions');
		}
	});

	const transactions = computed(() => result.value?.my?.transactions?.values ?? null);

	const recentLoans = computed(() => getRecentTransactionLoans(transactions.value ?? []));

	const error = computed(() => !!queryError.value);

	return {
		transactions,
		recentLoans,
		loading,
		error,
	};
}
