import {
	computed,
	inject,
	onBeforeUnmount,
	ref,
	watch,
} from 'vue';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import impactLifetimePercentileQuery from '#src/graphql/query/portfolio/impactLifetimePercentile.graphql';
import percentilePerYearQuery from '#src/graphql/query/percentilePerYear.graphql';
import { getNextPercentileStep, SHARE_AMOUNT } from '#src/util/lendingPercentile';
import logReadQueryError from '#src/util/logReadQueryError';
import { parseMoney } from '#src/util/numberUtils';
import useApolloQuery from '#src/composables/useApolloQuery';

const loanStatsOperation = { query: loanStatsByYearQuery, lazy: true };
const lifetimeOperation = { query: impactLifetimePercentileQuery, lazy: true };

/**
 * The lender's percentile among Kiva lenders this year and for their lifetime, and the next percentile they can reach
 * this year. Loaded when the calling component nears the viewport; the percentile for this year is requested once
 * this year's amount arrives, for $25 when nothing was lent.
 *
 * @returns {{
 *   yearAmount: import('vue').ComputedRef<number|null>,
 *   yearPercentile: import('vue').ComputedRef<number|null>,
 *   nextStep: import('vue').ComputedRef<ReturnType<typeof getNextPercentileStep>>,
 *   lifetimePercentile: import('vue').ComputedRef<number|null>,
 *   loading: import('vue').ComputedRef<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function useImpactPercentile() {
	const apollo = inject('apollo');

	const queries = {
		loanStatsByYear: useApolloQuery(loanStatsOperation, { year: new Date().getFullYear() }),
		impactLifetimePercentile: useApolloQuery(lifetimeOperation),
	};

	Object.entries(queries).forEach(([name, query]) => {
		watch(query.error, e => {
			if (e) {
				logReadQueryError(e, `useImpactPercentile ${name}`);
			}
		});
	});

	const yearAmount = computed(() => {
		const { result } = queries.loanStatsByYear;
		return result.value ? parseMoney(result.value.my?.lendingStats?.loanStatsByYear?.amount) : null;
	});

	const percentileData = ref(null);
	const percentileLoading = ref(true);
	const percentileError = ref(false);
	let requestedAmount = null;
	let unmounted = false;

	onBeforeUnmount(() => {
		unmounted = true;
	});

	watch(yearAmount, amount => {
		if (amount === null || amount === requestedAmount) return;

		requestedAmount = amount;
		percentileLoading.value = true;
		percentileError.value = false;
		const isCurrent = () => !unmounted && requestedAmount === amount;

		apollo.query({
			query: percentilePerYearQuery,
			variables: { amount: amount > 0 ? Math.floor(amount) : SHARE_AMOUNT },
		}).then(({ data }) => {
			const percentile = data?.lend?.percentilePerYear;
			if (!percentile) {
				throw new Error('percentilePerYear returned no percentile');
			}
			if (isCurrent()) {
				percentileData.value = percentile;
			}
		}).catch(e => {
			if (isCurrent()) {
				percentileError.value = true;
				logReadQueryError(e, 'useImpactPercentile percentilePerYear');
			}
		}).finally(() => {
			if (isCurrent()) {
				percentileLoading.value = false;
			}
		});
	}, { immediate: true });

	const yearPercentile = computed(() => {
		if (yearAmount.value === 0) return 0;
		return percentileData.value ? Math.floor(percentileData.value.percentile) : null;
	});

	const nextStep = computed(() => getNextPercentileStep(yearAmount.value, percentileData.value));

	const lifetimePercentile = computed(() => {
		const { result } = queries.impactLifetimePercentile;
		return result.value ? (result.value.my?.lendingStats?.amountLentPercentile ?? 0) : null;
	});

	const error = computed(() => percentileError.value || Object.values(queries).some(query => !!query.error.value));
	const loading = computed(() => !error.value
		&& (percentileLoading.value || Object.values(queries).some(query => query.loading.value)));

	return {
		yearAmount,
		yearPercentile,
		nextStep,
		lifetimePercentile,
		loading,
		error,
	};
}
