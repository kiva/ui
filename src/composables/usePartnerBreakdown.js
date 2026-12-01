import { computed, watch } from 'vue';
import kvTokensPrimitives from '@kiva/kv-tokens';
import partnerBreakdownQuery from '#src/graphql/query/portfolio/impactPartnerBreakdown.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import {
	filterExcluded, getBreakdownChartValues, lentToItems, notLentToItems, readExcludedList,
} from '#src/util/impactBreakdown';
import useApolloQuery from '#src/composables/useApolloQuery';

const operation = { query: partnerBreakdownQuery, lazy: true };

const DIRECT_LOANS_COLOR = kvTokensPrimitives.colors.gray[200];

/**
 * The logged-in lender's loans by lending partner against the active partners Kiva lends through, loaded when the
 * calling component nears the viewport. Loans without a partner are direct loans: they appear in the chart only.
 *
 * @returns {{
 *   lentTo: import('vue').ComputedRef<import('#src/util/impactBreakdown').LentToItem[]|null>,
 *   notLentTo: import('vue').ComputedRef<import('#src/util/impactBreakdown').BreakdownItem[]|null>,
 *   chartValues: import('vue').ComputedRef<Array<{ label: string, value: number, color?: string }>|null>,
 *   lentCount: import('vue').ComputedRef<number|null>,
 *   totalCount: import('vue').ComputedRef<number|null>,
 *   loading: import('vue').Ref<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function usePartnerBreakdown() {
	const { result, loading, error: queryError } = useApolloQuery(operation);

	watch(queryError, e => {
		if (e) {
			logReadQueryError(e, 'usePartnerBreakdown impactPartnerBreakdown');
		}
	});

	const stats = computed(() => result.value?.my?.statsPerPartner?.values ?? null);
	const partners = computed(() => result.value?.general?.partners?.values ?? null);
	const hasData = computed(() => stats.value !== null && partners.value !== null);

	const lentTo = computed(() => (hasData.value ? lentToItems(stats.value, 'partner') : null));

	const notLentTo = computed(() => {
		if (!hasData.value) return null;
		const excluded = readExcludedList(result.value, 'general.excluded_partners.value');
		const available = partners.value
			.filter(partner => partner?.name)
			.map(({ id, name }) => ({ id, name }));
		return notLentToItems(filterExcluded(available, excluded), lentTo.value);
	});

	const chartValues = computed(() => {
		if (!hasData.value) return null;
		const values = getBreakdownChartValues(stats.value.filter(row => row?.partner), 'partner');
		const directLoans = stats.value
			.filter(row => row && !row.partner)
			.reduce((sum, row) => sum + (Number(row.loanCount) || 0), 0);
		return directLoans > 0
			? [...values, { label: 'Direct loans', value: directLoans, color: DIRECT_LOANS_COLOR }]
			: values;
	});

	const lentCount = computed(() => lentTo.value?.length ?? null);
	const totalCount = computed(() => (hasData.value ? lentTo.value.length + notLentTo.value.length : null));

	const error = computed(() => !!queryError.value || (!loading.value && !hasData.value));

	return {
		lentTo,
		notLentTo,
		chartValues,
		lentCount,
		totalCount,
		loading,
		error,
	};
}
