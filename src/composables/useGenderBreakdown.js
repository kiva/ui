import { computed, watch } from 'vue';
import kvTokensPrimitives from '@kiva/kv-tokens';
import genderBreakdownQuery from '#src/graphql/query/portfolio/impactGenderBreakdown.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import { lentToItems } from '#src/util/impactBreakdown';
import useApolloQuery from '#src/composables/useApolloQuery';

const operation = { query: genderBreakdownQuery, lazy: true };

const GENDER_LABELS = {
	female: 'Women',
	male: 'Men',
	nonbinary: 'Non-binary',
	unspecified: 'Not specified',
};

const LENDABLE_GENDERS = ['female', 'male', 'nonbinary'];

const UNSPECIFIED_COLOR = kvTokensPrimitives.colors.gray[200];

/**
 * The logged-in lender's loans by borrower gender against the genders Kiva lends to, loaded when the calling
 * component nears the viewport. Item ids are GenderEnum keys.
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
export default function useGenderBreakdown() {
	const { result, loading, error: queryError } = useApolloQuery(operation);

	watch(queryError, e => {
		if (e) {
			logReadQueryError(e, 'useGenderBreakdown impactGenderBreakdown');
		}
	});

	const stats = computed(() => result.value?.my?.statsPerGender?.values ?? null);
	const hasData = computed(() => stats.value !== null);

	const lentTo = computed(() => {
		if (!hasData.value) return null;
		const rows = stats.value.map(row => ({
			loanCount: row?.loanCount,
			gender: GENDER_LABELS[row?.gender] ? { id: row.gender, name: GENDER_LABELS[row.gender] } : null,
		}));
		return lentToItems(rows, 'gender');
	});

	const notLentTo = computed(() => {
		if (!hasData.value) return null;
		const lentIds = new Set(lentTo.value.map(item => item.id));
		return LENDABLE_GENDERS
			.filter(id => !lentIds.has(id))
			.map(id => ({ id, name: GENDER_LABELS[id] }));
	});

	const chartValues = computed(() => lentTo.value?.map(({ id, name, loanCount }) => ({
		label: name,
		value: loanCount,
		...(id === 'unspecified' && { color: UNSPECIFIED_COLOR }),
	})) ?? null);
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
