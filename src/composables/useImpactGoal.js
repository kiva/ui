import {
	computed,
	inject,
	ref,
	watch,
} from 'vue';
import { useRoute } from 'vue-router';
import useGoalDataQuery from '#src/graphql/query/useGoalData.graphql';
import userAchievementProgressQuery from '#src/graphql/query/userAchievementProgress.graphql';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import uiConfigSettingQuery from '#src/graphql/query/uiConfigSetting.graphql';
import experimentAssignmentQuery from '#src/graphql/query/experimentAssignment.graphql';
import impactGoalTransactionsQuery from '#src/graphql/query/portfolio/impactGoalTransactions.graphql';
import logFormatter from '#src/util/logFormatter';
import logReadQueryError from '#src/util/logReadQueryError';
import { getRecentTransactionLoans } from '#src/util/myKivaUtils';
import { readBoolSetting } from '#src/util/settingsUtils';
import {
	GOAL_DEFAULT_CATEGORY_EXP_KEY,
	createGoalDefaultCategoryExp,
	setupGoalDefaultCategoryExp,
} from '#src/util/goalSignupCopyVariant';
import useApolloQuery from '#src/composables/useApolloQuery';
import useGoalData from '#src/composables/useGoalData';
import useGoalNow from '#src/composables/useGoalNow';
import { FRESH_PROGRESS_LOAN_PURCHASE_LIMIT } from '#src/composables/useBadgeData';

const goalOperation = { query: useGoalDataQuery, lazy: true };
const achievementsOperation = { query: userAchievementProgressQuery, lazy: true };
const loanStatsOperation = { query: loanStatsByYearQuery, lazy: true };
const settingOperation = { query: uiConfigSettingQuery, lazy: true };
const experimentOperation = { query: experimentAssignmentQuery, lazy: true };
const transactionsOperation = { query: impactGoalTransactionsQuery, lazy: true };

const achievementsVariables = year => ({ year, loanPurchasesLimit: FRESH_PROGRESS_LOAN_PURCHASE_LIMIT });

/**
 * The logged-in lender's MyKiva goal, loaded when the calling component nears the viewport and read into a goal data
 * instance from the cache, without writing anything back.
 *
 * @returns {{
 *   goalData: ReturnType<typeof useGoalData>,
 *   goalDefaultCategoryExp: ReturnType<typeof createGoalDefaultCategoryExp>,
 *   lastYearAchievements: import('vue').ComputedRef<object[]>,
 *   goalInReviewEnable: import('vue').ComputedRef<boolean>,
 *   totalLoans: import('vue').ComputedRef<number>,
 *   loading: import('vue').ComputedRef<boolean>,
 *   error: import('vue').ComputedRef<boolean>,
 * }}
 */
export default function useImpactGoal() {
	const apollo = inject('apollo');
	const cookieStore = inject('cookieStore');
	const route = useRoute();
	const year = useGoalNow().goalYear.value;

	const goalData = useGoalData();
	const goalDefaultCategoryExp = createGoalDefaultCategoryExp();

	const queries = {
		useGoalData: useApolloQuery(goalOperation),
		userAchievementProgress: useApolloQuery(achievementsOperation, achievementsVariables(year)),
		lastYearUserAchievementProgress: useApolloQuery(achievementsOperation, achievementsVariables(year - 1)),
		loanStatsByYear: useApolloQuery(loanStatsOperation, { year }),
		lastYearLoanStatsByYear: useApolloQuery(loanStatsOperation, { year: year - 1 }),
		uiConfigSetting: useApolloQuery(settingOperation, { key: 'goal_in_review_enable' }),
		experimentAssignment: useApolloQuery(experimentOperation, { id: GOAL_DEFAULT_CATEGORY_EXP_KEY }),
		impactGoalTransactions: useApolloQuery(transactionsOperation),
	};

	Object.entries(queries).forEach(([name, query]) => {
		watch(query.error, e => {
			if (e) {
				logReadQueryError(e, `useImpactGoal ${name}`);
			}
		});
	});

	const settled = computed(() => Object.values(queries).every(query => !query.loading.value));
	const failed = computed(() => Object.values(queries).some(query => !!query.error.value));
	const hydrateResult = ref(null);

	watch(settled, () => {
		if (failed.value) return;

		const transactions = queries.impactGoalTransactions.result.value?.my?.transactions?.values ?? [];
		hydrateResult.value = goalData.hydrateFromCache({
			tieredAchievements: queries.userAchievementProgress.result.value
				?.userAchievementProgress?.tieredLendingAchievements ?? [],
			freshProgressLoans: getRecentTransactionLoans(transactions),
			transactions,
			year,
		});
		if (hydrateResult.value === false) {
			logFormatter('useImpactGoal: hydrateFromCache could not read the goal from the cache', 'error');
		}

		setupGoalDefaultCategoryExp(cookieStore, apollo, route, goalDefaultCategoryExp);
		goalDefaultCategoryExp.peopleLoansLastYear = queries.lastYearLoanStatsByYear.result.value
			?.my?.lendingStats?.loanStatsByYear?.count ?? 0;
	}, { once: true });

	const lastYearAchievements = computed(() => queries.lastYearUserAchievementProgress.result.value
		?.userAchievementProgress?.tieredLendingAchievements ?? []);

	const goalInReviewEnable = computed(() => readBoolSetting(
		queries.uiConfigSetting.result.value,
		'general.uiConfigSetting.value',
	) ?? false);

	const totalLoans = computed(() => queries.useGoalData.result.value?.my?.loans?.totalCount ?? 0);

	const loading = computed(() => !failed.value && hydrateResult.value === null);
	const error = computed(() => failed.value || hydrateResult.value === false);

	return {
		goalData,
		goalDefaultCategoryExp,
		lastYearAchievements,
		goalInReviewEnable,
		totalLoans,
		loading,
		error,
	};
}
