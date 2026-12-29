import { computed, watch } from 'vue';
import userAchievementProgressQuery from '#src/graphql/query/userAchievementProgress.graphql';
import contentfulEntriesQuery from '#src/graphql/query/contentfulEntries.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import { getContentfulEntries } from '#src/util/contentfulUtils';
import {
	getBadgeCounts,
	getBadgeLevels,
	getEventBadges,
	getLifetimeBadges,
} from '#src/util/impactBadges';
import useApolloQuery from '#src/composables/useApolloQuery';
import useBadgeData, {
	applyFreshProgressToAchievements,
	FRESH_PROGRESS_LOAN_PURCHASE_LIMIT,
	getContentfulLevelData,
} from '#src/composables/useBadgeData';
import useFreshProgressTransactions from '#src/composables/useFreshProgressTransactions';
import useGoalNow from '#src/composables/useGoalNow';

const achievementsOperation = { query: userAchievementProgressQuery, lazy: true };
const contentfulOperation = { query: contentfulEntriesQuery, lazy: true };
const contentfulVariables = { contentType: 'challenge', limit: 200 };

/**
 * The lender's badges with 15-minute fresh progress applied, as MyKiva shows them. Loaded when the calling
 * component nears the viewport.
 *
 * @returns {{
 *   lifetimeBadges: import('vue').ComputedRef<object[]|null>,
 *   eventBadges: import('vue').ComputedRef<object[]|null>,
 *   counts: import('vue').ComputedRef<object|null>,
 *   levels: import('vue').ComputedRef<Array<{ level: number, target: number }>|null>,
 *   loading: import('vue').ComputedRef<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function useImpactBadges() {
	const { goalYear } = useGoalNow();
	const { combineBadgeData, getCompletedBadges } = useBadgeData();

	const {
		result: achievementsResult,
		loading: achievementsLoading,
		error: achievementsError,
	} = useApolloQuery(achievementsOperation, () => ({
		year: goalYear.value,
		loanPurchasesLimit: FRESH_PROGRESS_LOAN_PURCHASE_LIMIT,
	}));
	const {
		result: contentfulResult,
		loading: contentfulLoading,
		error: contentfulError,
	} = useApolloQuery(contentfulOperation, contentfulVariables);
	const {
		recentLoans,
		loading: transactionsLoading,
		error: transactionsError,
	} = useFreshProgressTransactions();

	watch(achievementsError, e => {
		if (e) {
			logReadQueryError(e, 'useImpactBadges userAchievementProgress');
		}
	});
	watch(contentfulError, e => {
		if (e) {
			logReadQueryError(e, 'useImpactBadges contentfulEntries');
		}
	});

	const loading = computed(() => achievementsLoading.value || contentfulLoading.value || transactionsLoading.value);

	const badges = computed(() => {
		const progress = achievementsResult.value?.userAchievementProgress;
		const entries = getContentfulEntries(contentfulResult.value);
		if (!progress || !entries) return null;

		const tiered = applyFreshProgressToAchievements({
			achievements: progress.tieredLendingAchievements,
			freshProgressLoans: recentLoans.value,
		});
		return combineBadgeData(
			[...(progress.lendingAchievements ?? []), ...tiered],
			entries.map(getContentfulLevelData),
		);
	});

	const queryFailed = computed(() => !!achievementsError.value || !!contentfulError.value || transactionsError.value);

	const lifetimeBadges = computed(() => {
		if (loading.value || queryFailed.value || !badges.value) return null;
		const lifetime = getLifetimeBadges(badges.value);
		return lifetime.length ? lifetime : null;
	});

	const eventBadges = computed(() => {
		if (!lifetimeBadges.value) return null;
		return getEventBadges(getCompletedBadges(badges.value));
	});

	const counts = computed(() => {
		if (!lifetimeBadges.value) return null;
		return getBadgeCounts(lifetimeBadges.value, eventBadges.value);
	});

	const levels = computed(() => (lifetimeBadges.value ? getBadgeLevels(lifetimeBadges.value) : null));

	const error = computed(() => queryFailed.value || (!loading.value && lifetimeBadges.value === null));

	return {
		lifetimeBadges,
		eventBadges,
		counts,
		levels,
		loading,
		error,
	};
}
