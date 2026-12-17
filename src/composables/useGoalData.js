import {
	computed,
	inject,
	ref,
} from 'vue';
import { differenceInCalendarDays, endOfYear, formatISO } from 'date-fns';

import useGoalDataQuery from '#src/graphql/query/useGoalData.graphql';
import useGoalDataProgressQuery from '#src/graphql/query/useGoalDataProgress.graphql';
import useGoalDataYearlyProgressQuery from '#src/graphql/query/useGoalDataYearlyProgress.graphql';
import goalSummaryQuery from '#src/graphql/query/goalSummary.graphql';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import logFormatter from '#src/util/logFormatter';
import { getTransactionTimestamp } from '#src/util/myKivaUtils';
import { setUserPreference, setUserPreferenceKeys, setMyKivaGoal } from '#src/util/userPreferenceUtils';
import useGoalNow from '#src/composables/useGoalNow';
import { runLoansQuery } from '#src/util/loanSearch/dataUtils';
import { FLSS_ORIGIN_GOAL_RECOMMENDED_LOAN } from '#src/util/flssUtils';

import useBadgeData, {
	calculateFreshProgressAdjustments,
	getJourneysByLoan,
	getMissingLoans,
	ID_BASIC_NEEDS,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_SUPPORT_ALL,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';

import womenImg from '#src/assets/images/my-kiva/goal-setting/women.svg?url';
import refugeesImg from '#src/assets/images/my-kiva/goal-setting/refugees.svg?url';
import climateActionImg from '#src/assets/images/my-kiva/goal-setting/climate-action.svg?url';
import usEntrepreneursImg from '#src/assets/images/my-kiva/goal-setting/us-entrepreneurs.svg?url';
import basicNeedsImg from '#src/assets/images/my-kiva/goal-setting/basic-needs.svg?url';
import supportAllImg from '#src/assets/images/my-kiva/goal-setting/support-all.svg?url';

const GOAL_DISPLAY_MAP = {
	[ID_BASIC_NEEDS]: 'basic needs loans',
	[ID_CLIMATE_ACTION]: 'eco friendly loans',
	[ID_REFUGEE_EQUALITY]: 'refugees',
	[ID_SUPPORT_ALL]: 'borrowers',
	[ID_US_ECONOMIC_EQUALITY]: 'US entrepreneurs',
	[ID_WOMENS_EQUALITY]: 'women',
};

const GOAL_1_DISPLAY_MAP = {
	[ID_BASIC_NEEDS]: 'basic needs loan',
	[ID_CLIMATE_ACTION]: 'eco friendly loan',
	[ID_REFUGEE_EQUALITY]: 'refugee',
	[ID_SUPPORT_ALL]: 'borrower',
	[ID_US_ECONOMIC_EQUALITY]: 'US entrepreneur',
	[ID_WOMENS_EQUALITY]: 'woman',
};

// Filters with loanSearchState format to be used directly in graphql queries depending on the category
const FLSS_FILTERS_BY_GOAL = {
	[ID_WOMENS_EQUALITY]: { gender: ['female'] },
	[ID_US_ECONOMIC_EQUALITY]: { countryIsoCode: ['PR', 'US'] },
	[ID_CLIMATE_ACTION]: { tagId: [8, 9] },
	[ID_REFUGEE_EQUALITY]: { themeId: [28] },
	[ID_BASIC_NEEDS]: { sectorId: [6, 10, 20, 21] },
};

export const GOAL_STATUS = {
	COMPLETED: 'completed',
	EXPIRED: 'expired',
	IN_PROGRESS: 'in-progress',
};

export const COMPLETED_GOAL_THRESHOLD = 100;
export const HALF_GOAL_THRESHOLD = 50;

/** The goal-card countdown appears once this many (or fewer) days remain in the goal year. */
export const GOAL_YEAR_COUNTDOWN_WINDOW_DAYS = 90;

/**
 * Days left in a goal's year, counting the user's local calendar day through December 31
 * inclusive (Dec 31 → 1). Counted in local calendar days (date-fns differenceInCalendarDays), so it
 * is DST-safe and never drifts to the UTC date. Returns null when the goal has no usable start
 * date, its year is already over (local Jan 1 onward), or more than the countdown window remains.
 *
 * @param {Object|null} goal Goal with an ISO `dateStarted`; its calendar year is the goal year.
 * @param {Date} [now] The effective "now". Pass useGoalNow's date to honor the ?goalDate override;
 *   defaults to the browser clock.
 * @returns {number|null} Days left (1..GOAL_YEAR_COUNTDOWN_WINDOW_DAYS), or null when hidden.
 */
export function getGoalYearDaysLeft(goal, now = new Date()) {
	if (!goal?.dateStarted) return null;
	const goalYear = new Date(goal.dateStarted).getFullYear();
	if (Number.isNaN(goalYear)) return null;
	// Local calendar days from today through December 31 of the goal year, inclusive.
	const daysLeft = differenceInCalendarDays(endOfYear(new Date(goalYear, 0, 1)), now) + 1;
	if (daysLeft < 1 || daysLeft > GOAL_YEAR_COUNTDOWN_WINDOW_DAYS) return null;
	return daysLeft;
}

/**
 * A new in-progress goal, named and dated for the goal year `now` falls in.
 *
 * @param {Object} options
 * @param {string} options.category Goal category id.
 * @param {number} options.target Loans the goal is for.
 * @param {Date} options.now The effective "now", from useGoalNow so the ?goalDate override applies.
 * @returns {Object} The goal preferences to save.
 */
export function buildNewGoal({ category, target, now }) {
	return {
		goalName: `goal-${category}-${now.getFullYear()}`,
		category,
		target,
		// Written with the lender's UTC offset, not as UTC, so the year in the string is their local
		// year. The server names the goal and picks which year's loans count from the year written in
		// the string; a UTC date would put a goal set late on Dec 31 (west of UTC) or early on Jan 1
		// (east of UTC) in a different year from the one the lender sees.
		dateStarted: formatISO(now),
		status: GOAL_STATUS.IN_PROGRESS,
	};
}

const MIN_CATEGORY_LOANS_AMOUNT = 100;
const RECOMMENDED_LOANS_LIMIT = 4;

/**
 * A lender with no goal gets `{}` rather than null, since setGoalState spreads an
 * absent goal. Truthiness is therefore never enough to tell whether a goal exists.
 *
 * @param {object} goal The lender's goal.
 * @returns {boolean} Whether the lender has a goal.
 */
function hasGoal(goal) {
	return !!goal && Object.keys(goal).length > 0;
}

function getGoalDisplayName(target, category) {
	if (!target || target > 1) return GOAL_DISPLAY_MAP[category] || 'loans';
	return GOAL_1_DISPLAY_MAP[category] || 'loan';
}

/**
 * Vue composable for loading and managing user goal data
 *
 * @param {Object} options - Configuration options
 * @param {Array} options.loans - List of loans to count toward goals
 * @param {Object} options.apollo - Apollo client instance (optional, will use inject if not provided)
 * @returns Goal data and utilities
 */
export default function useGoalData({ apollo } = {}) {
	const apolloClient = apollo || inject('apollo');
	const $kvTrackEvent = inject('$kvTrackEvent');
	// Every date this reads honors the ?goalDate QA override.
	const { getGoalNow, goalDateOverride } = useGoalNow();
	const getCurrentGoalYear = () => getGoalNow().getFullYear();
	const currentYearProgress = ref([]);
	// Raw achievement-service progress with NO client-side fresh-progress added. Used to verify a
	// goal is genuinely complete before persisting a completed status, so optimistic adjustments
	// can drive UI without ever marking a goal complete the achievement service doesn't support.
	const rawCurrentYearProgress = ref([]);
	const goalCurrentLoanCount = ref(0); // In-page counter for tracking loans added to basket
	const loading = ref(true);
	// Neither of these is reactive: nothing renders from them, they only steer what the
	// reconciling pass in mounted() does.
	// Sticky once goal state has been populated straight from the Apollo cache, which
	// happens during server render. Keeps that pass from flashing resolved cards back to
	// skeletons.
	let hydratedFromCache = false;
	// One-shot: true only between a successful hydrateFromCache() and the single
	// reconciling pass that follows it, so that pass can skip re-fetching values the
	// prefetch wrote moments earlier.
	let pendingHydrationReconcile = false;
	const totalLoanCount = ref(null);
	const yearlyLoanCount = ref(null); // Total loans for current year from loanStatsByYear
	const userGoal = ref(null);
	const userGoalAchievedNow = ref(false);
	const userPreferences = ref(null);

	// --- Computed Properties ---

	const goalProgress = computed(() => {
		const goal = userGoal.value;
		const progress = currentYearProgress.value;
		if (goal?.category === ID_SUPPORT_ALL) {
			return yearlyLoanCount.value || 0;
		}

		const categoryProgress = progress?.find(n => n.id === goal?.category);
		return categoryProgress?.progressForYear || 0;
	});

	const userHasGoal = computed(() => hasGoal(userGoal.value));

	const userGoalAchieved = computed(() => goalProgress.value >= userGoal.value?.target);

	/**
	 * Check if the current progress would complete the user's goal
	 * Used to show "reaches your goal" message in basket and ATB modal
	 * @param {number} currentProgress - Current progress toward goal (after adding loan to basket)
	 * @returns {boolean} True if this progress completes the goal
	 */
	function isProgressCompletingGoal(currentProgress) {
		const goal = userGoal.value;
		if (!goal || goal.status !== GOAL_STATUS.IN_PROGRESS) return false;

		const target = goal.target || 0;
		// Check if progress > 0 and equals target (completing the goal)
		return currentProgress > 0 && currentProgress === target;
	}

	// --- Functions ---

	/**
	 * The lender's active goal: the most recently started goal of the current goal year that hasn't
	 * expired, which is how the server picks it too. A goal from a past year is never the active goal,
	 * even while it's still saved as in progress. A goal with no start date counts as this year's.
	 *
	 * @param {Array} goals The lender's saved goals.
	 * @returns {Object|undefined} The active goal, or undefined when there is none.
	 */
	function findMostRecentActiveGoal(goals) {
		const currentYear = getCurrentGoalYear();
		const isFromPastYear = g => g.dateStarted && new Date(g.dateStarted).getFullYear() < currentYear;
		const startedAt = g => (g.dateStarted ? new Date(g.dateStarted).getTime() : -Infinity);
		return goals
			.filter(g => g.status !== GOAL_STATUS.EXPIRED && !isFromPastYear(g))
			.reduce((newest, g) => (!newest || startedAt(g) > startedAt(newest) ? g : newest), undefined);
	}

	function setGoalState(parsedPrefs) {
		if (!parsedPrefs) return;
		userGoal.value = { ...findMostRecentActiveGoal(parsedPrefs.goals || []) };
	}

	/**
	 * Completed goals from prior years, exposed for the Impact Progress row.
	 * Current-year completed goals stay surfaced via `userGoal` so the featured
	 * slot and carousel keep working unchanged. Sorted by start-year, newest
	 * first.
	 */
	const completedGoalsHistory = computed(() => {
		const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
		const goals = parsedPrefs.goals || [];

		return goals
			.filter(g => g.dateStarted)
			.filter(g => new Date(g.dateStarted).getFullYear() < getCurrentGoalYear())
			.filter(g => {
				if (g.status === GOAL_STATUS.COMPLETED) return true;
				if (g.status === GOAL_STATUS.EXPIRED) return (g.loansTowardGoal || 0) > 0;
				return false;
			})
			.sort((a, b) => (
				new Date(b.dateStarted).getFullYear() - new Date(a.dateStarted).getFullYear()
			));
	});

	/**
	 * Get Goal Categories for Goal Selection
	 * @param {*} categoriesLoanCount Categories Loan Count
	 * @param {*} totalLoans Total Loans
	 * @returns array of goal categories
	 */
	function getCategories(categoriesLoanCount, totalLoans) {
		return [
			{
				id: '1',
				name: 'Women',
				description: 'Open doors for women around the world',
				eventProp: 'women',
				customImage: womenImg,
				loanCount: categoriesLoanCount?.[ID_WOMENS_EQUALITY],
				title: 'women',
				badgeId: ID_WOMENS_EQUALITY,
			},
			{
				id: '2',
				name: 'Choose as I go',
				description: 'Support a variety of borrowers',
				eventProp: 'help-everyone',
				customImage: supportAllImg,
				loanCount: totalLoans,
				title: null,
				badgeId: ID_SUPPORT_ALL,
			},
			{
				id: '3',
				name: 'Climate Action',
				description: 'Support the front lines of the climate crisis',
				eventProp: 'climate',
				customImage: climateActionImg,
				loanCount: categoriesLoanCount?.[ID_CLIMATE_ACTION],
				title: 'climate action',
				badgeId: ID_CLIMATE_ACTION,
			},
			{
				id: '4',
				name: 'Basic Needs',
				description: 'Clean water, healthcare, and sanitation',
				eventProp: 'basic-needs',
				customImage: basicNeedsImg,
				loanCount: categoriesLoanCount?.[ID_BASIC_NEEDS],
				title: 'basic needs',
				badgeId: ID_BASIC_NEEDS,
			},
			{
				id: '5',
				name: 'Refugees',
				description: 'Transform the future for refugees',
				eventProp: 'refugees',
				customImage: refugeesImg,
				loanCount: categoriesLoanCount?.[ID_REFUGEE_EQUALITY],
				title: 'refugees',
				badgeId: ID_REFUGEE_EQUALITY,
			},
			{
				id: '6',
				name: 'U.S. Entrepreneurs',
				description: 'Support small businesses in the U.S.',
				eventProp: 'us-entrepreneur',
				customImage: usEntrepreneursImg,
				loanCount: categoriesLoanCount?.[ID_US_ECONOMIC_EQUALITY],
				title: 'US entrepreneurs',
				badgeId: ID_US_ECONOMIC_EQUALITY,
			},
		];
	}

	/**
	 * Generate CTA Href for Goal Completion
	 * @param {number} selectedGoalNumber goal target number selected by the user
	 * @param {string} categoryId category id selected by the user
	 * @param {object} router vue-router instance
	 * @param {number} currentLoanCount loans made toward this goal (default 0 for new goals,
	 *   pass goalProgress for existing goals to show remaining loans needed)
	 * @returns {string} href string with encoded header message
	 */
	function getCtaHref(selectedGoalNumber, categoryId, router, currentLoanCount = 0) {
		const { getLoanFindingUrl } = useBadgeData();
		const remaining = Math.max(0, selectedGoalNumber - currentLoanCount);
		const categoryHeader = getGoalDisplayName(remaining, categoryId);
		const string = `Support ${remaining} more ${categoryHeader} to reach your goal`;
		const encodedHeader = encodeURIComponent(string);
		const loanFindingUrl = getLoanFindingUrl(categoryId, router.currentRoute.value);
		if (remaining > 0) {
			return `${loanFindingUrl}?header=${encodedHeader}`;
		}
		return `${loanFindingUrl}`;
	}

	/**
	 * Get the number of loans from last year by the given category ID
	 */
	function getCategoryLoansLastYear(tieredAchievements, categoryId = ID_WOMENS_EQUALITY) {
		const categoryAchievement = tieredAchievements?.find(entry => entry.id === categoryId);
		return categoryAchievement?.progressForYear || 0;
	}

	/**
	 * Retrieves the user's tiered lending achievement progress for a given year.
	 * Always uses 'no-cache' because this lightweight query only selects
	 * tieredLendingAchievements — writing it to cache would overwrite richer
	 * data stored by the full userAchievementProgressQuery prefetch.
	 *
	 * @param {number} year - Year to fetch progress for.
	 * @returns {Promise<Object[]|null>} Tiered lending progress data, or null on error.
	 */
	async function getCategoriesProgressByYear(year) {
		try {
			const response = await apolloClient.query({
				query: useGoalDataYearlyProgressQuery,
				variables: { year },
				fetchPolicy: 'no-cache',
			});
			const progress = response.data?.userAchievementProgress?.tieredLendingAchievements ?? null;
			return progress;
		} catch (error) {
			logFormatter('Failed to fetch categories progress by year', 'error', { error, year });
			return null;
		}
	}

	/**
	 * Retrieves the user's total loan count and amount for a given year.
	 * This includes all loans regardless of category.
	 *
	 * @param {number} year - Year to fetch loan stats for.
	 * @param {string} [fetchPolicy='cache-first'] - Apollo fetch policy.
	 * @returns {Promise<{count: number, amount: number}|null>} Loan stats for the year, or null on error.
	 */
	async function getLoanStatsByYear(year, fetchPolicy = 'cache-first') {
		try {
			const response = await apolloClient.query({
				query: loanStatsByYearQuery,
				variables: { year },
				fetchPolicy
			});
			const stats = response.data?.my?.lendingStats?.loanStatsByYear;
			return {
				count: stats?.count || 0,
				amount: stats?.amount || 0,
			};
		} catch (error) {
			logFormatter('Failed to fetch loan stats by year', 'error', { error, year });
			return null;
		}
	}

	/**
	 * Get the previous year's support-all loan count
	 * @returns {Promise<{count: number, amount: number}|null>} Returns null if an error occurs
	 */
	const getSupportAllLoanCountByYear = async (year, fetchPolicy = 'network-only') => {
		try {
			const stats = await getLoanStatsByYear(year, fetchPolicy);
			return stats.count || 0;
		} catch (error) {
			logFormatter('Failed to fetch previous support-all loan count', 'error', { error, year });
			return null;
		}
	};

	/**
	 * Retrieves the user's loan count for the specified category id and year.
	 *
	 * @param {string} categoryId - Category ID to fetch loan count for.
	 * @param {number} year - Year to fetch progress for.
	 * @returns {Promise<number|null>} The category loan count for the given year, or null on error.
	 */
	async function getCategoryLoanCountByYear(categoryId, year) {
		try {
			// Get actual yearly loan count
			if (categoryId === ID_SUPPORT_ALL) {
				return await getSupportAllLoanCountByYear(year);
			}

			const progress = await getCategoriesProgressByYear(year);
			const count = progress?.find(entry => entry.id === categoryId)?.progressForYear || 0;
			return count;
		} catch (error) {
			logFormatter('Failed to fetch category loan count by year', 'error', { error, categoryId, year });
			return null;
		}
	}

	async function loadPreferences(fetchPolicy = 'cache-first') {
		try {
			const response = await apolloClient.query({ query: useGoalDataQuery, fetchPolicy });
			const prefsData = response.data?.my?.userPreferences || null;
			totalLoanCount.value = response.data?.my?.loans?.totalCount || 0;
			userPreferences.value = prefsData;
			return prefsData ? JSON.parse(prefsData.preferences || '{}') : {};
		} catch (error) {
			logFormatter('Failed to load preferences', 'error', { error });
			return null;
		}
	}

	/**
	 * Returns a normalized summary for a user's MyKiva goal.
	 *
	 * @param {string} [goalName] - Goal to summarize; defaults to the most recent active goal.
	 * @param {Object} options - Summary options
	 * @param {boolean} options.withProgress - Fetch a category goal's yearly progress (default: true)
	 * @param {string} options.fetchPolicy - Apollo fetch policy for the support-all summary (default: 'no-cache')
	 * @returns {Promise<Object|null>} The goal summary, or null when there's no matching goal.
	 */
	async function computeGoalSummary(goalName, { withProgress = true, fetchPolicy = 'no-cache' } = {}) {
		const prefs = await loadPreferences();
		const goals = prefs?.goals || [];
		const goal = goalName
			? goals.find(g => g.goalName === goalName)
			: findMostRecentActiveGoal(goals);
		if (!goal) return null;

		// Support-all is computed server-side by the monolith; it returns the full summary shape.
		if (goal.category === ID_SUPPORT_ALL) {
			try {
				const response = await apolloClient.query({
					query: goalSummaryQuery,
					variables: { goalName: goal.goalName },
					fetchPolicy,
				});
				return response.data?.my?.goalSummary || null;
			} catch (error) {
				logFormatter('Failed to fetch support-all goal summary', 'error', { error: error?.message });
				return null;
			}
		}

		const year = new Date(goal.dateStarted).getFullYear();
		let achievement = null;
		if (withProgress) {
			try {
				const response = await apolloClient.query({
					query: useGoalDataYearlyProgressQuery,
					variables: { year },
					fetchPolicy: 'no-cache',
				});
				const tiered = response.data?.userAchievementProgress?.tieredLendingAchievements;
				achievement = tiered?.find(e => e.id === goal.category) || null;
			} catch (error) {
				logFormatter('Failed to fetch goal summary achievement', 'error', { error: error?.message });
			}
		}

		const count = achievement?.progressForYear || 0;
		const target = goal.target || 0;
		const percent = target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

		const borrowerCount = achievement ? count : null;

		return {
			goalName: goal.goalName,
			category: goal.category,
			dateStarted: goal.dateStarted,
			target: goal.target || null,
			status: goal.status || null,
			count,
			borrowerCount,
			amount: null,
			percent,
		};
	}

	// TESTING ONLY (remove later): super-lender timing via ?goalSummaryTiming.
	async function getGoalSummary(goalName, options) {
		const timingEnabled = typeof window !== 'undefined'
			&& new URLSearchParams(window.location.search).has('goalSummaryTiming');
		if (!timingEnabled) {
			return computeGoalSummary(goalName, options);
		}
		const start = performance.now();
		const result = await computeGoalSummary(goalName, options);
		let path = 'none (no goal or fetch error)';
		if (result) {
			path = result.category === ID_SUPPORT_ALL ? 'monolith:my.goalSummary' : 'achievements-service';
		}
		logFormatter('TESTING ONLY (remove later): super-lender goalSummary timing', 'info', {
			durationMs: Math.round(performance.now() - start),
			path,
			goalName: result?.goalName ?? goalName ?? null,
		});
		return result;
	}

	/**
	 * Calculates year-aware fresh progress adjustments for goals
	 *
	 * @param loans Array of carousel loans
	 * @param tieredAchievements Array of tiered achievements
	 * @param targetYear Year to filter for year-specific progress
	 * @param transactions Array of user transactions to get purchase dates
	 * @returns Object with allTime and yearSpecific adjustment maps
	 */
	function calculateGoalFreshProgressAdjustments(loans, tieredAchievements, targetYear, transactions = []) {
		// Get all-time adjustments using the exported utility function (no year filtering)
		const allTimeAdjustments = calculateFreshProgressAdjustments(loans, tieredAchievements);

		// Calculate year-specific adjustments by filtering loans by year
		const yearSpecificAdjustments = {};

		if (!loans?.length || !tieredAchievements?.length) {
			return { allTime: allTimeAdjustments, yearSpecific: yearSpecificAdjustments };
		}

		// Get missing loans using the shared helper
		const missingLoans = getMissingLoans(loans, tieredAchievements);

		// Create a map of loan ID to transaction purchase year
		const loanPurchaseYears = new Map();
		transactions.forEach(txn => {
			const transactionTimestamp = getTransactionTimestamp(txn);
			if (txn?.loan?.id != null && transactionTimestamp != null) {
				const purchaseYear = new Date(transactionTimestamp).getFullYear();
				loanPurchaseYears.set(txn.loan.id, { year: purchaseYear });
			}
		});

		missingLoans.forEach(loan => {
			if (!loan) return;

			// Use transaction purchase year only
			const purchaseInfo = loanPurchaseYears.get(loan.id);
			const loanYear = purchaseInfo?.year || null;

			// Only count for year-specific if year matches; skip loans with unknown purchase year
			// Unknown purchase years are for loans outside of the transactions loaded
			if (loanYear && loanYear === targetYear) {
				const journeys = getJourneysByLoan(loan);
				journeys.forEach(journeyId => {
					yearSpecificAdjustments[journeyId] = (yearSpecificAdjustments[journeyId] || 0) + 1;
				});
			}
		});
		return { allTime: allTimeAdjustments, yearSpecific: yearSpecificAdjustments };
	}

	/**
	 * Applies fresh progress adjustments to goal progress data
	 *
	 * @param progress Array of category progress objects
	 * @param freshProgressAdjustments Object with allTime and yearSpecific adjustment maps
	 * @returns The adjusted progress array (new array with modified copies)
	 */
	function applyFreshProgressToGoalData(progress, freshProgressAdjustments) {
		const allTimeAdjustments = freshProgressAdjustments?.allTime || {};
		const yearSpecificAdjustments = freshProgressAdjustments?.yearSpecific || {};

		if (!progress?.length || Object.keys(allTimeAdjustments).length === 0) {
			return progress?.map(p => ({ ...p })) || [];
		}

		// Apply adjustments to both all-time and year-specific progress
		return progress.map(achievement => {
			const allTimeAdjustment = allTimeAdjustments[achievement.id];
			const yearAdjustment = yearSpecificAdjustments[achievement.id];

			// Only apply adjustments to tiered achievements (which have totalProgressToAchievement)
			if ((allTimeAdjustment || yearAdjustment) && achievement.totalProgressToAchievement !== undefined) {
				// Update all-time progress
				const allTimeProgress = achievement.totalProgressToAchievement || 0;
				const newAllTimeProgress = allTimeProgress + (allTimeAdjustment || 0);

				// Update year-specific progress only with year-filtered loans
				const yearProgress = achievement.progressForYear || 0;
				const newYearProgress = achievement.progressForYear !== undefined
					? yearProgress + (yearAdjustment || 0)
					: achievement.progressForYear;

				// Return new object with adjusted progress
				return {
					...achievement,
					totalProgressToAchievement: newAllTimeProgress,
					progressForYear: newYearProgress
				};
			}
			// Return copy of achievement without adjustments
			return { ...achievement };
		});
	}

	/**
	 * Optimistic progress adjustments derived from loans the achievement service has not
	 * counted yet. Both the cache-hydration pass and the network pass call this, so the
	 * two cannot drift apart on which loans count.
	 *
	 * @returns {Object} { allTime, yearSpecific } adjustment maps, empty when there is
	 *   nothing to adjust.
	 */
	function computeFreshProgressAdjustments({
		freshProgressLoans = [],
		tieredAchievements = [],
		year,
		transactions = [],
	} = {}) {
		if (!freshProgressLoans?.length || !tieredAchievements?.length) {
			return { allTime: {}, yearSpecific: {} };
		}
		return calculateGoalFreshProgressAdjustments(
			freshProgressLoans,
			tieredAchievements,
			year,
			transactions,
		);
	}

	/**
	 * The single writer for the two progress refs. Both assignments live here so a cache
	 * hydration and a network load leave the same shape behind, whichever ran last.
	 *
	 * @param {Object[]} progress Raw tiered achievements from the achievement service
	 * @param {Object} freshProgressAdjustments Output of computeFreshProgressAdjustments
	 */
	function setProgressState(progress, freshProgressAdjustments = {}) {
		// Preserve the raw achievement-service progress before applying optimistic adjustments.
		rawCurrentYearProgress.value = progress?.map(p => ({ ...p })) || [];
		currentYearProgress.value = applyFreshProgressToGoalData(progress, freshProgressAdjustments);
	}

	async function loadProgress(year, freshProgressAdjustments = {}) {
		try {
			const progress = await getCategoriesProgressByYear(year);
			setProgressState(progress, freshProgressAdjustments);
		} catch (error) {
			logFormatter('Failed to load progress', 'error', { error, year });
			return null;
		}
	}

	/**
	 * Get post-checkout progress for multiple loans
	 * @param {Object} options - Options for progress calculation
	 * @param {Array} options.loans - Array of loan objects with id property
	 * @param {number|null} options.year - Year for yearly progress, or null for all-time progress
	 * @param {boolean} options.increment - Increment in-page counter by 1 (ATB modal: true)
	 * @param {boolean} options.addBasketLoans - Add loans.length to progress (Basket page: true)
	 * @returns {Object} { totalProgress, hasContributingLoans } - Progress count and whether loans contributed
	 *
	 * Use cases:
	 * - ATB Modal: { loans, increment: true } - increments counter per add-to-basket action
	 * - Basket Page: { loans, addBasketLoans: true } - adds basket loan count
	 * - Thanks Page: { loans, year } - returns goalProgress (loans already in totalLoanCount)
	 */
	async function getPostCheckoutProgressByLoans({
		loans = [],
		year = null,
		increment = false,
		addBasketLoans = false,
	} = {}) {
		// For ID_SUPPORT_ALL, use in-page counter logic instead of API query
		// goalProgress already accounts for loanTotalAtStart
		if (userGoal.value?.category === ID_SUPPORT_ALL) {
			if (increment) {
				// ATB modal: increment by 1 per add-to-basket action
				goalCurrentLoanCount.value += 1;
				return {
					totalProgress: goalProgress.value + goalCurrentLoanCount.value,
					hasContributingLoans: true,
				};
			}
			if (addBasketLoans) {
				// Basket page: add basket loan count (loans not yet in totalLoanCount)
				return {
					totalProgress: goalProgress.value + loans.length,
					hasContributingLoans: loans.length > 0,
				};
			}
			// Thanks page: any loan counts towards support-all goal
			return {
				totalProgress: goalProgress.value,
				hasContributingLoans: loans.length > 0,
			};
		}
		try {
			const loanIds = loans.map(loan => loan.id);
			const response = await apolloClient.query({
				query: useGoalDataProgressQuery,
				variables: { loanIds, year },
			});
			// Use allTimeProgress when year is null/undefined, otherwise use yearlyProgress
			const progress = year
				? response.data?.postCheckoutAchievements?.yearlyProgress || []
				: response.data?.postCheckoutAchievements?.allTimeProgress || [];
			const categoryProgress = progress.find(
				entry => entry.achievementId === userGoal.value?.category
			);
			const totalProgress = categoryProgress?.totalProgress || 0;
			// Get contributingLoanIds from overallProgress (different type than allTimeProgress/yearlyProgress)
			const overallProgress = response.data?.postCheckoutAchievements?.overallProgress || [];
			const overallCategoryProgress = overallProgress.find(
				entry => entry.achievementId === userGoal.value?.category
			);
			const contributingLoanIds = overallCategoryProgress?.contributingLoanIds || [];
			// contributingLoanIds from GraphQL are strings, loanIds are numbers - convert for comparison
			const hasContributingLoans = loanIds.some(id => contributingLoanIds.includes(String(id)));
			// When using all-time progress, subtract loanTotalAtStart to get progress since goal was set
			if (!year) {
				const loanTotalAtStart = userGoal.value?.loanTotalAtStart || 0;
				return {
					totalProgress: Math.max(0, totalProgress - loanTotalAtStart),
					hasContributingLoans,
				};
			}
			return { totalProgress, hasContributingLoans };
		} catch (error) {
			logFormatter('Failed to get post-checkout progress', 'error', { error, year });
			return { totalProgress: null, hasContributingLoans: false };
		}
	}

	/**
	 * Remove goal from user preferences
	 * @param {Object} goal - Goal object to remove (identified by goalName)
	 */
	const removeGoalFromPreferences = async goal => {
		// Load preferences to ensure that goals information is up to date before modifying it
		// preventing the use case where a user updates a goal,
		// then quickly removes it before the update is reflected in the cache.
		await loadPreferences('network-only');
		const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
		let goals = parsedPrefs.goals || [];
		const goalIndex = goals.findIndex(g => g.goalName === goal.goalName);

		if (goalIndex !== -1) {
			// Given the goal index remove the entry from the array
			goals = goals.filter((_, index) => index !== goalIndex);
		}

		await setUserPreferenceKeys(apolloClient, { goals, hideGoalCard: false });
	};

	/**
	 * Patch previous goal with update goal and store
	 * @param {Object} previousGoal - Previous goal data to identify which goal to remove
	 * @param {Object} updatedGoal - Updated goal data to replace the previous goal with
	 */
	async function updateCurrentGoal(previousGoal, updatedGoal) {
		loading.value = true;
		// Load preferences to ensure goals information is up to date before modiying it
		// preventing the use case where the previous goal was not updated in the cache
		await loadPreferences('network-only');
		const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
		const goals = parsedPrefs.goals || [];
		const goalIndex = goals.findIndex(g => g.goalName === previousGoal.goalName);
		if (goalIndex !== -1) {
			// Editing a goal must not reset its start date. `dateStarted` is the goal's
			// created date — the recap and the past-goals list key off it — so
			// preserve the stored value and record the edit moment separately in `updatedAt`.
			goals[goalIndex] = {
				...updatedGoal,
				dateStarted: goals[goalIndex].dateStarted ?? updatedGoal.dateStarted,
				updatedAt: getGoalNow().toISOString(),
			};
		}

		// If the updated category is support-all, we need to load the latest yearly loan count to set accurate progress
		if (updatedGoal?.category === ID_SUPPORT_ALL) {
			const stats = await getLoanStatsByYear(getCurrentGoalYear(), 'network-only');
			yearlyLoanCount.value = stats?.count || 0;
		}

		await setUserPreference(apolloClient, 'goals', goals);
		loading.value = false;

		setGoalState({ goals }); // Refresh local state after update
	}

	/**
	 * Authoritative current-year progress for a goal category, using the raw achievement-service
	 * data only (no client-side fresh-progress adjustments). Used to verify a goal is genuinely
	 * complete before persisting a completed status, so neither the post-checkout projection nor
	 * the fresh-progress adjustment can mark a goal complete the achievement service doesn't yet
	 * reflect. Support-all uses the yearly loan count, which is already authoritative.
	 * @param {string} category - Goal category id
	 * @returns {number} Raw current-year progress for the category
	 */
	function getVerifiedYearProgress(category) {
		if (category === ID_SUPPORT_ALL) {
			return yearlyLoanCount.value || 0;
		}
		const categoryProgress = rawCurrentYearProgress.value?.find(n => n.id === category);
		return categoryProgress?.progressForYear || 0;
	}

	/**
	 * Expires unfinished goals from earlier years and saves each one's final loan count.
	 * Completed and already-expired goals are left alone, so once this has run, later calls write nothing.
	 * Runs on MyKiva load and before a new goal is saved.
	 */
	async function renewAnnualGoal(today = getGoalNow()) {
		const parsedPrefs = await loadPreferences();
		const goals = parsedPrefs?.goals || [];
		const currentYear = today.getFullYear();

		const expiredGoals = await Promise.all(
			goals
				.filter(g => {
					const goalYear = g.dateStarted ? new Date(g.dateStarted).getFullYear() : null;
					return goalYear !== null
						&& goalYear < currentYear
						&& g.status !== GOAL_STATUS.COMPLETED
						&& g.status !== GOAL_STATUS.EXPIRED;
				})
				.map(async goal => {
					const goalYear = new Date(goal.dateStarted).getFullYear();
					const loansTowardGoal = await getCategoryLoanCountByYear(goal.category, goalYear);
					return {
						...goal,
						status: GOAL_STATUS.EXPIRED,
						loansTowardGoal: loansTowardGoal || 0,
					};
				}),
		);
		const renewedGoals = goals.map(g => expiredGoals.find(e => e.goalName === g.goalName) ?? g);

		if (expiredGoals.length > 0) {
			const firstExpired = expiredGoals[0];
			await setMyKivaGoal(apolloClient, {
				category: firstExpired.category,
				target: firstExpired.target,
				dateStarted: firstExpired.dateStarted,
				status: firstExpired.status,
			});
			await setUserPreferenceKeys(apolloClient, { goals: renewedGoals, goalsRenewedDate: today.toISOString() });
			setGoalState({ goals: renewedGoals });
		}

		return {
			expiredGoals,
			showRenewedAnnualGoalToast: expiredGoals.length > 0,
		};
	}

	/**
	 * Expires last year's unfinished goals before a new goal is saved, the same way the MyKiva
	 * renewal does. The server rejects a new goal while a goal from its current year is in progress,
	 * and it takes the year from Pacific time. Until midnight Pacific on January 1, a lender further
	 * east would have last year's goal counted as current and couldn't set this year's goal.
	 *
	 * @param {Array} goals The lender's goals, from preferences.
	 * @returns {Promise<Array>} The goals, with any it expired replaced by their expired versions.
	 */
	async function expirePriorYearGoals(goals) {
		const currentYear = getCurrentGoalYear();
		const hasUnfinishedPriorYearGoal = goals.some(g => g.dateStarted
			&& new Date(g.dateStarted).getFullYear() < currentYear
			&& g.status !== GOAL_STATUS.COMPLETED
			&& g.status !== GOAL_STATUS.EXPIRED);
		if (!hasUnfinishedPriorYearGoal) return goals;
		try {
			const { expiredGoals } = await renewAnnualGoal();
			return goals.map(g => expiredGoals.find(e => e.goalName === g.goalName) ?? g);
		} catch (error) {
			// Save the new goal anyway: outside the hours before midnight Pacific the server accepts it.
			logFormatter('Failed to expire prior-year goals before saving a new goal', 'error', { error });
			return goals;
		}
	}

	/**
	 * Store goal preferences to backend
	 * @param {Object} updates - Goal data to store
	 * @param {boolean} updateLocalState - Whether to update local userGoal state (default: true)
	 *   Set to false when you want to delay the UI update (e.g., until modal closes)
	 */
	async function storeGoalPreferences(updates, updateLocalState = true) {
		const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
		let goals = parsedPrefs.goals || [];
		const goalIndex = goals.findIndex(g => g.goalName === updates.goalName);
		if (goalIndex === -1) {
			goals = await expirePriorYearGoals(goals);
		}
		let goalToStore;
		if (goalIndex !== -1) {
			goals[goalIndex] = { ...goals[goalIndex], ...updates };
			goalToStore = goals[goalIndex];
		} else {
			// When creating a new goal, set loanTotalAtStart to current all-time progress for the category
			// This allows tracking progress from the point the goal was set
			// For ID_SUPPORT_ALL, use totalLoanCount since it tracks total loans, not category-specific progress
			let loanTotalAtStart;
			if (updates.category === ID_SUPPORT_ALL) {
				// When setting a new goal in Thanks page, we don't have a userGoal object
				// so we have not loaded support-all loan count on loadGoalData.
				// We need to get the total loan count in this step.
				if (!userGoal.value?.category) {
					yearlyLoanCount.value = await getSupportAllLoanCountByYear(getCurrentGoalYear(), 'network-only');
				}
				loanTotalAtStart = totalLoanCount.value || 0;
			} else {
				const categoryProgress = currentYearProgress.value?.find(n => n.id === updates.category);
				loanTotalAtStart = categoryProgress?.totalProgressToAchievement || 0;
			}
			goalToStore = { ...updates, loanTotalAtStart };
			goals.push(goalToStore);
		}
		// Write-boundary guard: this is the single point through which every goal-status write
		// reaches the backend, which syncs to Iterable and fires the goal-complete email.
		// Never persist a completed status unless authoritative achievement progress confirms the
		// target was reached, so no caller can mark a goal complete one loan short.
		if (goalToStore.status === GOAL_STATUS.COMPLETED) {
			const verifiedProgress = getVerifiedYearProgress(goalToStore.category);
			if (verifiedProgress < goalToStore.target) {
				logFormatter('Prevented persisting completed goal below target', 'warn', {
					category: goalToStore.category,
					target: goalToStore.target,
					verifiedProgress,
				});
				goalToStore.status = GOAL_STATUS.IN_PROGRESS;
			}
		}
		const result = await setMyKivaGoal(apolloClient, {
			category: goalToStore.category,
			target: goalToStore.target,
			dateStarted: goalToStore.dateStarted,
			status: goalToStore.status,
		});
		// Mutations resolve with `errors` instead of rejecting, so a goal the server refused (for
		// example a second new goal in the same year) would otherwise be shown as saved.
		if (result?.errors?.length) {
			const error = new Error(`setMyKivaGoal failed: ${result.errors.map(e => e.message).join('; ')}`);
			error.graphQLErrors = result.errors;
			throw error;
		}
		// hideGoalCard records that a completed goal has been celebrated. It is one flag for every
		// goal, so clear it when a new goal starts; otherwise completing the new goal reads as
		// already celebrated. Editing an existing goal leaves it alone.
		if (goalIndex === -1 && parsedPrefs.hideGoalCard) {
			await setUserPreference(apolloClient, 'hideGoalCard', false);
		}
		if (updateLocalState) {
			setGoalState({ goals }); // Refresh local state after update
		}
	}

	const hideGoalCard = computed(() => {
		const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
		return parsedPrefs.hideGoalCard || false;
	});

	// Whether hideGoalCard should hide the current goal's card. Use this to show or hide the card;
	// hideGoalCard itself still answers "has a completed goal been celebrated".
	// hideGoalCard is one flag for every goal, not per goal, and nothing clears it when a new year
	// starts. It is set after a completed goal is celebrated so that goal's card stops showing, so
	// it only hides a completed goal. Otherwise the flag left from last year's goal would hide this
	// year's sign-up tile or in-progress goal.
	const goalCardHiddenByPreference = computed(() => hideGoalCard.value
		&& userGoal.value?.status === GOAL_STATUS.COMPLETED);

	async function setHideGoalCardPreference(hide = true) {
		await setUserPreference(apolloClient, 'hideGoalCard', hide);
		// Persist only; do not copy the hidden preference into local state.
		// MyKiva renders the completed card once, then hides it on the next page load.
	}

	/**
	 * Builds the reader/writer pair for a preference stored as `{ [year]: true }`,
	 * so a flag set for one year never applies to another.
	 *
	 * @param {string} preferenceKey Key this flag is stored under in user preferences
	 * @returns {object} The by-year map, a per-year reader, and a per-year setter
	 */
	function yearKeyedPreference(preferenceKey) {
		const byYear = computed(() => {
			const parsedPrefs = JSON.parse(userPreferences.value?.preferences || '{}');
			return parsedPrefs[preferenceKey] || {};
		});

		function hasForYear(year) {
			return Boolean(byYear.value?.[year]);
		}

		async function setForYear(year = getCurrentGoalYear()) {
			if (!year) return;
			const parsedPrefs = await loadPreferences('network-only');
			const prev = parsedPrefs?.[preferenceKey] || {};
			if (prev[year]) return;
			await setUserPreference(apolloClient, preferenceKey, { ...prev, [year]: true });
		}

		return { byYear, hasForYear, setForYear };
	}

	const viewedGoalComplete = yearKeyedPreference('viewedGoalComplete');
	const goalRecapViewed = yearKeyedPreference('goalRecapViewed');
	const goalFeedbackSubmitted = yearKeyedPreference('goalFeedbackSubmitted');

	/**
	 * Drives the basket / ATB-modal achievement nudges so they stay out of the
	 * way while a goal is in progress and resume as soon as the goal is
	 * completed (or the lender has no goal at all).
	 */
	const suppressAchievementNudges = computed(() => (
		userGoal.value?.status === GOAL_STATUS.IN_PROGRESS
	));

	async function checkCompletedGoal({
		currentGoalProgress = 0,
		category = 'post-checkout',
		eventLabel = 'annual-goal-complete',
		persistHideGoalCard = false,
	} = {}) {
		const goal = userGoal.value;
		if (!goal || goal.status === GOAL_STATUS.EXPIRED) {
			return;
		}

		// Optimistic progress (e.g. the post-checkout projection passed by the Thanks page)
		// drives the in-session celebration UX. It can include just-purchased loans that the
		// achievement service has not yet — or may never — attribute to the goal category.
		const progress = currentGoalProgress || goalProgress.value;
		const isGoalComplete = progress >= goal.target;
		// Raw achievement-service progress gates what we persist. The persisted status is what
		// syncs to Iterable and fires the goal-complete email, so we must never write "completed"
		// unless the achievement service confirms the target was reached — independent of the
		// post-checkout projection (Thanks page) or the fresh-progress adjustment (MyKiva page),
		// both of which were marking goals complete one loan short.
		const isVerifiedComplete = getVerifiedYearProgress(goal.category) >= goal.target;

		if (goal.status === GOAL_STATUS.COMPLETED) {
			if (persistHideGoalCard && isGoalComplete && !hideGoalCard.value) {
				await setHideGoalCardPreference();
			}
			return;
		}

		if (isGoalComplete) {
			// Capture goal data before storeGoalPreferences (which may filter out the goal via setGoalState)
			const goalCategory = goal.category;
			const goalTarget = goal.target;
			// Only persist the completed status when authoritative progress confirms it.
			// When the projection is ahead of the achievement service (indexing lag), the goal
			// is left in-progress and completed for real on a later load once progress catches up.
			if (isVerifiedComplete) {
				userGoal.value = {
					...goal,
					status: GOAL_STATUS.COMPLETED
				};
				try {
					await storeGoalPreferences({ ...userGoal.value });
				} catch (error) {
					// The goal stays in progress on the server, so don't celebrate it; a later load
					// retries the completion.
					logFormatter('Failed to persist completed goal', 'error', { error, category: goalCategory });
					userGoal.value = goal;
					return;
				}
				if (persistHideGoalCard) {
					await setHideGoalCardPreference();
				}
			}
			$kvTrackEvent(
				category,
				'show',
				eventLabel,
				goalCategory,
				goalTarget
			);
			userGoalAchievedNow.value = true;
		}
	}

	/**
	 * Check and correct negative goal progress
	 * This could happen due to a race condition with postCheckoutAchievements
	 */
	async function correctNegativeProgress() {
		if (!userGoal.value || !currentYearProgress?.value?.length) return;

		const goal = userGoal.value;
		if (goal.category === ID_SUPPORT_ALL) return;

		const categoryProgress = currentYearProgress.value?.find(n => n.id === goal.category);
		const allTimeProgress = categoryProgress?.totalProgressToAchievement || 0;
		const loanTotalAtStart = goal.loanTotalAtStart || 0;
		const adjustedProgress = allTimeProgress - loanTotalAtStart;

		if (adjustedProgress < 0) {
			const debugData = {
				category: goal.category,
				goalName: goal.goalName,
				allTimeProgress,
				loanTotalAtStart,
				adjustedProgress,
				target: goal.target,
			};

			logFormatter('Negative goal progress detected, correcting loanTotalAtStart', 'warn', debugData);

			// Correct the goal by updating loanTotalAtStart to allTimeProgress
			try {
				await storeGoalPreferences({
					...goal,
					loanTotalAtStart: allTimeProgress,
				});
			} catch (error) {
				logFormatter('Failed to correct negative goal progress', 'error', { error, ...debugData });
			}
		}
	}

	// Fills loansTowardGoal for expired prior-year goals that predate the field.
	// Only persist when there's actual progress to surface — zero-progress goals
	// are already hidden by the completedGoalsHistory filter.
	async function backfillExpiredGoalProgress(parsedPrefs) {
		const goals = parsedPrefs?.goals || [];
		const missing = goals
			.map((g, i) => ({ g, i }))
			.filter(({ g }) => (
				g.status === GOAL_STATUS.EXPIRED
				&& g.dateStarted
				&& new Date(g.dateStarted).getFullYear() < getCurrentGoalYear()
				&& g.loansTowardGoal === undefined
			));
		if (!missing.length) return;

		const resolved = await Promise.all(missing.map(async ({ g, i }) => {
			const goalYear = new Date(g.dateStarted).getFullYear();
			const loansTowardGoal = await getCategoryLoanCountByYear(g.category, goalYear);
			return { i, loansTowardGoal: loansTowardGoal || 0 };
		}));

		const withProgress = resolved.filter(r => r.loansTowardGoal > 0);
		if (!withProgress.length) return;

		const patched = [...goals];
		withProgress.forEach(({ i, loansTowardGoal }) => {
			patched[i] = { ...patched[i], loansTowardGoal };
		});

		userPreferences.value = {
			...userPreferences.value,
			preferences: JSON.stringify({ ...parsedPrefs, goals: patched }),
		};
		await setUserPreference(apolloClient, 'goals', patched);
	}

	/**
	 * Populate goal state synchronously from data that is already in the Apollo cache.
	 *
	 * Runs during server render (and again on the client while hydrating) so the featured
	 * goal card, the next-steps carousel and the impact-progress row render real content
	 * instead of skeletons. Every read here is satisfied by MyKivaPage's prefetch:
	 * preferences from useGoalDataQuery, category progress from userAchievementProgressQuery,
	 * and the support-all yearly count from loanStatsByYearQuery. No network request is
	 * issued.
	 *
	 * Two things loadGoalData() does are deliberately left out, because each is a network
	 * call that also persists a preference and so cannot run during a server render:
	 * backfillExpiredGoalProgress() and correctNegativeProgress(). The reconciling pass in
	 * mounted() still runs both, and neither absence is visible.
	 *
	 * correctNegativeProgress only repairs the stored `loanTotalAtStart`, which nothing
	 * renders. backfillExpiredGoalProgress fills `loansTowardGoal` for goals that expired
	 * before that field existed; until it lands, completedGoalsHistory omits them. Those
	 * tiles append to the end of the badges row, which starts at five slides plus the annual
	 * goal and shows one to three at 336px — so the tile is off-screen on first paint, adds
	 * no vertical shift, and the carousel has no :key to re-initialise on.
	 *
	 * @param {Object[]} options.tieredAchievements Current-year achievements read from the cache
	 * @param {Object[]} options.freshProgressLoans Recent transaction loans for optimistic progress
	 * @param {Object[]} options.transactions User transactions, for purchase-date year filtering
	 * @param {number} options.year Goal year to populate
	 * @returns {boolean} True when the goal state is complete enough to render. Returns false
	 *   when a value the cards display cannot be known from the cache — a partial prefetch
	 *   failure, say — leaving `loading` true so the skeletons stand in until the mounted()
	 *   pass resolves. Some refs may already be populated in that case; the mounted() pass
	 *   overwrites them, and nothing renders from them while `loading` is true.
	 */
	function hydrateFromCache({
		tieredAchievements = [],
		freshProgressLoans = [],
		transactions = [],
		year = getCurrentGoalYear(),
	} = {}) {
		let parsedPrefs;
		try {
			const cached = apolloClient.readQuery({ query: useGoalDataQuery });
			// A missing query means the prefetch was skipped or failed, so leave `loading`
			// true and let the mounted() pass fetch. A query that IS cached but carries null
			// userPreferences is a different case — a lender who has never stored one, which
			// loadPreferences() treats as empty prefs. Hydrate that the same way, or the
			// newest lenders would be the only ones who never get a server-rendered card.
			if (!cached?.my) return false;
			const prefsData = cached.my.userPreferences ?? null;
			totalLoanCount.value = cached.my.loans?.totalCount || 0;
			userPreferences.value = prefsData;
			parsedPrefs = prefsData ? JSON.parse(prefsData.preferences || '{}') : {};
		} catch (error) {
			logFormatter('Failed to hydrate goal data from cache', 'warn', { error });
			return false;
		}

		const progress = tieredAchievements ?? [];
		setProgressState(progress, computeFreshProgressAdjustments({
			freshProgressLoans,
			tieredAchievements,
			year,
			transactions,
		}));

		setGoalState(parsedPrefs);

		const goalCategory = userGoal.value?.category ?? null;

		if (goalCategory === ID_SUPPORT_ALL) {
			let cachedCount = null;
			try {
				const stats = apolloClient.readQuery({
					query: loanStatsByYearQuery,
					variables: { year },
				});
				cachedCount = stats?.my?.lendingStats?.loanStatsByYear?.count ?? null;
			} catch (error) {
				cachedCount = null;
			}
			// goalProgress coerces a null count to 0, which would render a confident "0 loans"
			// for a lender who may have made plenty. Better to keep the skeleton up.
			if (cachedCount === null) return false;
			yearlyLoanCount.value = cachedCount;
		} else if (goalCategory && !progress.length) {
			// A category goal reads its progress out of the achievement data. With none cached
			// the card would claim zero progress, so leave it loading instead.
			return false;
		}

		hydratedFromCache = true;
		pendingHydrationReconcile = true;
		loading.value = false;
		return true;
	}

	async function loadGoalData({
		freshProgressLoans = [], // Loans used to reconcile missing achievement progress (e.g. recent transactions)
		supportAllCounterLoans = [], // Loans used to initialize in-page support-all counter state
		year = getCurrentGoalYear(),
		tieredAchievements = [], // Tiered achievements from achievement service to calculate fresh progress
		transactions = [], // User transactions to get purchase dates for year filtering
		fetchPolicy = 'cache-first', // Apollo fetch policy for loading preferences
		checkMyKivaCompletedGoalAfterLoad = false, // Flag to check if completed goal should be checked after load
	} = {}) {
		// Only show skeletons when there is nothing rendered yet. After a cache hydration
		// this pass is a background reconcile, so the resolved cards must stay put.
		if (!hydratedFromCache) {
			loading.value = true;
		}
		const isHydrationReconcile = pendingHydrationReconcile;
		pendingHydrationReconcile = false;
		const parsedPrefs = await loadPreferences(fetchPolicy);
		await backfillExpiredGoalProgress(parsedPrefs);

		const freshProgressAdjustments = computeFreshProgressAdjustments({
			freshProgressLoans,
			tieredAchievements,
			year,
			transactions,
		});

		await loadProgress(year, freshProgressAdjustments);
		setGoalState(parsedPrefs);
		// Load yearly loan count for ID_SUPPORT_ALL goals to set initial progress state accurately.
		// The pass right after a cache hydration runs milliseconds behind the prefetch that
		// populated that cache, so going to the network there would re-fetch a value already
		// on screen and swap the number under the reader if the two responses disagreed.
		// Every later call — post-checkout, goal changes — still reads through to the network.
		if (userGoal.value?.category === ID_SUPPORT_ALL) {
			const stats = await getLoanStatsByYear(year, isHydrationReconcile ? 'cache-first' : 'network-only');
			yearlyLoanCount.value = stats?.count || 0;
		}
		// ATB-only: initialize support-all in-page counter from current basket loans.
		if (
			userGoal.value?.category === ID_SUPPORT_ALL
			&& supportAllCounterLoans.length > 0
			&& !goalCurrentLoanCount.value
		) {
			// ATB flow calls getPostCheckoutProgressByLoans({ increment: true }) right after this
			// Initialize to basketSize - 1 so that increment lands at basketSize (no +1 overcount)
			goalCurrentLoanCount.value = supportAllCounterLoans.length - 1;
		}
		// Check and correct negative progress after loading
		await correctNegativeProgress();
		if (checkMyKivaCompletedGoalAfterLoad) {
			await checkCompletedGoal({
				category: 'portfolio',
				eventLabel: 'autolending-annual-goal-complete',
				persistHideGoalCard: true,
			});
		}
		loading.value = false;
	}

	/**
	 * Fix goals incorrectly marked as completed or hidden due to progress-related bugs.
	 * Checks current year goals and resets status to in-progress and unhides the goal card
	 * if the actual yearly progress doesn't meet the target. Accepts fresh progress data
	 * to compensate for achievement service indexing lag, preventing false reverts of
	 * legitimately completed goals. Skipped under a ?goalDate override: its progress counts come from
	 * real loans, so a goal set or completed while testing another date would look incomplete and be
	 * reopened on the server.
	 *
	 * @param {Object} options - Configuration options
	 * @param {Array} options.freshProgressLoans - Recent transaction loans for reconciling missing achievement progress
	 * @param {Array} options.tieredAchievements - Tiered achievements from achievement service for fresh progress calc
	 * @param {Array} options.transactions - User transactions for purchase date filtering
	 * @returns {Promise<{wasFixed: boolean}>} Whether a goal was fixed
	 */
	async function fixIncorrectlyCompletedGoals({
		freshProgressLoans = [],
		tieredAchievements = [],
		transactions = [],
	} = {}) {
		if (goalDateOverride.value) {
			return { wasFixed: false };
		}

		const parsedPrefs = await loadPreferences('network-only');
		const goals = parsedPrefs?.goals || [];
		const currentYear = getCurrentGoalYear();

		const isGoalCardHidden = parsedPrefs?.hideGoalCard || false;

		// Find current year goal that is completed or hidden. An expired goal's year is over, so it is
		// never reopened.
		const goalToFix = goals.find(goal => {
			if (goal.status === GOAL_STATUS.EXPIRED) return false;
			if (goal.status !== GOAL_STATUS.COMPLETED && !isGoalCardHidden) return false;
			const goalYear = goal.dateStarted ? new Date(goal.dateStarted).getFullYear() : null;
			return goalYear === currentYear;
		});

		if (!goalToFix) {
			return { wasFixed: false };
		}

		// Get actual yearly progress based on goal category
		let actualYearlyProgress;
		if (goalToFix.category === ID_SUPPORT_ALL) {
			const stats = await getLoanStatsByYear(currentYear, 'network-only');
			actualYearlyProgress = stats?.count || 0;
		} else {
			// Calculate fresh progress adjustments to account for achievement service kafka lag
			let freshProgressAdjustments = { allTime: {}, yearSpecific: {} };
			if (freshProgressLoans?.length && tieredAchievements?.length) {
				freshProgressAdjustments = calculateGoalFreshProgressAdjustments(
					freshProgressLoans,
					tieredAchievements,
					currentYear,
					transactions
				);
			}
			// Use loadProgress to populate currentYearProgress so goalProgress computed has data immediately
			await loadProgress(currentYear, freshProgressAdjustments);
			const categoryProgress = currentYearProgress.value?.find(n => n.id === goalToFix.category);
			actualYearlyProgress = categoryProgress?.progressForYear || 0;
		}

		// Check if goal is actually complete
		if (actualYearlyProgress >= goalToFix.target) {
			// Goal is legitimately complete
			return { wasFixed: false };
		}

		// For ID_SUPPORT_ALL, store the yearly loan count so goalProgress has data
		if (goalToFix.category === ID_SUPPORT_ALL) {
			yearlyLoanCount.value = actualYearlyProgress;
		}

		// Fix: reset status to in-progress and unhide goal card
		const updatedGoals = goals.map(goal => {
			if (goal.goalName === goalToFix.goalName) {
				return {
					...goal,
					status: GOAL_STATUS.IN_PROGRESS
				};
			}
			return goal;
		});

		const fixedGoal = updatedGoals.find(g => g.goalName === goalToFix.goalName);
		await setMyKivaGoal(apolloClient, {
			category: fixedGoal.category,
			target: fixedGoal.target,
			dateStarted: fixedGoal.dateStarted,
			status: fixedGoal.status,
		});
		setGoalState({ goals: updatedGoals });

		return { wasFixed: true };
	}

	const goalProgressPercentage = computed(() => {
		const target = Number(userGoal?.value?.target);
		if (!target || Number.isNaN(target) || goalProgress.value <= 0) return 0;
		return Math.min(
			Math.round((goalProgress.value / target) * 100),
			COMPLETED_GOAL_THRESHOLD
		);
	});

	/**
	 * Get recommended loans for a given goal category ID
	 * @param {*} categoryId - Category ID to get recommendations for
	 * @param {number[]} [filteredLoanIds=[]] - Loan ids to exclude (`loanIds.none` in FLSS filter)
	 * @returns array of recommended loans for the category
	 */
	const getRecommendedLoans = async (categoryId, filteredLoanIds = []) => {
		const flssFilter = FLSS_FILTERS_BY_GOAL?.[categoryId];
		const filterObject = {
			...flssFilter,
			...(filteredLoanIds.length > 0 ? { loanIds: { none: filteredLoanIds } } : {}),
			amountLeft: { range: { gte: MIN_CATEGORY_LOANS_AMOUNT } },
			pageLimit: RECOMMENDED_LOANS_LIMIT,
			sortBy: 'personalized',
		};

		const result = await runLoansQuery(apolloClient, filterObject, FLSS_ORIGIN_GOAL_RECOMMENDED_LOAN);
		return result?.loans || [];
	};

	return {
		applyFreshProgressToGoalData,
		calculateGoalFreshProgressAdjustments,
		checkCompletedGoal,
		findMostRecentActiveGoal,
		getCategories,
		getCategoriesProgressByYear,
		getCategoryLoanCountByYear,
		getCategoryLoansLastYear,
		getCtaHref,
		getGoalDisplayName,
		hasGoal,
		getGoalSummary,
		getLoanStatsByYear,
		getPostCheckoutProgressByLoans,
		goalProgress,
		goalProgressPercentage,
		isProgressCompletingGoal,
		hydrateFromCache,
		loadGoalData,
		loadPreferences,
		loading,
		storeGoalPreferences,
		userGoal,
		userGoalAchieved,
		userHasGoal,
		userGoalAchievedNow,
		suppressAchievementNudges,
		userPreferences,
		completedGoalsHistory,
		// Goal Entry for 2026 Goals
		fixIncorrectlyCompletedGoals,
		renewAnnualGoal,
		hideGoalCard,
		goalCardHiddenByPreference,
		setHideGoalCardPreference,
		viewedGoalCompleteByYear: viewedGoalComplete.byYear,
		hasViewedCompletedGoalForYear: viewedGoalComplete.hasForYear,
		setViewedGoalCompletePreference: viewedGoalComplete.setForYear,
		goalFeedbackSubmittedByYear: goalFeedbackSubmitted.byYear,
		hasSubmittedGoalFeedbackForYear: goalFeedbackSubmitted.hasForYear,
		goalRecapViewedByYear: goalRecapViewed.byYear,
		hasViewedGoalRecapForYear: goalRecapViewed.hasForYear,
		setGoalRecapViewedPreference: goalRecapViewed.setForYear,
		setGoalFeedbackSubmittedPreference: goalFeedbackSubmitted.setForYear,
		getSupportAllLoanCountByYear,
		setGoalState,
		removeGoalFromPreferences,
		updateCurrentGoal,
		getRecommendedLoans,
	};
}
