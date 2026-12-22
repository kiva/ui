import { computed, watch } from 'vue';
import impactFirstLoanQuery from '#src/graphql/query/impactFirstLoan.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import { getMyFirstLoan, shouldShowFirstLoan } from '#src/util/myFirstLoan';
import useApolloQuery from '#src/composables/useApolloQuery';

// Lazy on purpose: the card sits below the fold on the impact stats page, so
// its data should only be fetched as it approaches the viewport. Deliberately
// left out of preFetchOperations so the page never pays for it up front.
const operation = { query: impactFirstLoanQuery, lazy: true };

export default function useImpactFirstLoan() {
	const { result, loading, error: queryError } = useApolloQuery(operation);
	watch(queryError, e => {
		if (e) logReadQueryError(e, 'useImpactFirstLoan impactFirstLoan');
	});

	const transactions = computed(() => result.value?.my?.transactions?.values ?? null);

	// The lender's first eligible loan, or null when there is none or when it
	// is anonymous. Per CIT-5655 requirement 3 an anonymous first loan hides the
	// card rather than reaching past it to a later loan.
	const loan = computed(() => {
		const first = getMyFirstLoan(transactions.value ?? []);
		return shouldShowFirstLoan(first) ? first : null;
	});

	// The lending date lives on the transaction, not the loan. getMyFirstLoan
	// returns the loan object of the transaction it chose, so find that
	// transaction by reference and read its createTime.
	const loanedOn = computed(() => {
		if (!loan.value) return null;
		const transaction = (transactions.value ?? []).find(item => item.loan === loan.value);
		return transaction?.createTime ?? null;
	});

	const error = computed(() => !!queryError.value);
	return {
		loan, loanedOn, loading, error
	};
}
