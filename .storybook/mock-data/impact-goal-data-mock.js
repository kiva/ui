import { GOAL_STATUS } from '#src/composables/useGoalData';
import { ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';

export const IMPACT_GOAL_DATE = '2026-06-01';
export const IMPACT_GOAL_NEW_YEAR_DATE = '2027-02-01';

const year = 2026;

export const impactGoalExperiment = { version: 'a' };

export const impactGoal = (category, status = GOAL_STATUS.IN_PROGRESS) => ({
	category,
	target: 11,
	dateStarted: `${year}-01-01T12:00:00.000Z`,
	status,
});

export const impactGoalQueryResults = ({
	goal = null,
	progress = 0,
	hideGoalCard = false,
	recapEnabled = false,
} = {}) => ({
	impactStats: {
		my: { id: 1, userAccount: { id: 1, firstName: 'Sam' } },
	},
	useGoalDataQuery: {
		my: {
			id: 1,
			userPreferences: {
				id: 1,
				preferences: JSON.stringify({ goals: goal ? [goal] : [], hideGoalCard }),
			},
			loans: { totalCount: 30, values: [] },
		},
	},
	UserAchievementProgress: {
		userAchievementProgress: {
			id: 'achievements',
			lendingAchievements: [],
			tieredLendingAchievements: [{
				id: goal?.category ?? ID_WOMENS_EQUALITY,
				description: '',
				totalProgressToAchievement: progress,
				progressForYear: progress,
				loanPurchases: [],
				tiers: [],
			}],
		},
	},
	loanStatsByYear: {
		my: { id: 1, lendingStats: { id: 1, loanStatsByYear: { amount: '0.00', count: progress } } },
	},
	uiConfigSetting: {
		general: { uiConfigSetting: { key: 'ui.goal_in_review_enable', value: String(recapEnabled) } },
	},
	impactGoalTransactions: {
		my: { id: 1, transactions: { values: [] } },
	},
});
