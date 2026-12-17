import { createApp } from 'vue';
import useGoalData, {
	GOAL_STATUS,
	GOAL_YEAR_COUNTDOWN_WINDOW_DAYS,
	buildNewGoal,
	getGoalYearDaysLeft,
} from '#src/composables/useGoalData';
import {
	ID_BASIC_NEEDS,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_SUPPORT_ALL,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';
import { GOAL_DATE_COOKIE } from '#src/util/goalDate';

vi.mock('#src/util/logFormatter', () => ({
	default: vi.fn(),
}));

vi.mock('#src/util/userPreferenceUtils', () => ({
	setUserPreference: vi.fn(() => Promise.resolve()),
	setUserPreferenceKeys: vi.fn(() => Promise.resolve()),
	setMyKivaGoal: vi.fn(() => Promise.resolve()),
}));

// The route query the composable reads a ?goalDate override from. Empty unless a test sets one.
const currentRoute = { value: { query: {} } };

vi.mock('vue-router', async importOriginal => ({
	...(await importOriginal()),
	useRouter: () => ({ currentRoute }),
}));

vi.mock('#src/util/loanSearch/dataUtils', () => {
	const mockFn = vi.fn();
	return {
		default: mockFn,
		runLoansQuery: mockFn,
	};
});

// gql documents are opaque objects in these tests; their operation name is the only
// stable way to tell one apollo.query call from another.
const queryName = query => query?.definitions?.[0]?.name?.value ?? '';

// The goal year with no goalDate preview on the route: the real clock's year.
const CURRENT_YEAR = new Date().getFullYear();

describe('useGoalData', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	let mockApollo;
	let mockKvTrackEvent;
	let composable;

	beforeEach(() => {
		mockKvTrackEvent = vi.fn();
		mockApollo = {
			query: vi.fn(),
		};

		// Create composable inside a mock component context
		let createdComposable;
		const TestComponent = {
			setup() {
				createdComposable = useGoalData({ apollo: mockApollo });
				return {};
			},
			template: '<div></div>',
		};

		// Create temporary app to provide injection context
		const app = createApp(TestComponent);
		app.provide('$kvTrackEvent', mockKvTrackEvent);
		const container = document.createElement('div');
		app.mount(container);

		composable = createdComposable;
	});

	describe('getGoalDisplayName', () => {
		it('should return plural display name for target > 1', () => {
			expect(composable.getGoalDisplayName(5, ID_BASIC_NEEDS)).toBe('basic needs loans');
			expect(composable.getGoalDisplayName(10, ID_CLIMATE_ACTION)).toBe('eco friendly loans');
			expect(composable.getGoalDisplayName(3, ID_REFUGEE_EQUALITY)).toBe('refugees');
			expect(composable.getGoalDisplayName(2, ID_SUPPORT_ALL)).toBe('borrowers');
			expect(composable.getGoalDisplayName(100, ID_US_ECONOMIC_EQUALITY)).toBe('US entrepreneurs');
			expect(composable.getGoalDisplayName(7, ID_WOMENS_EQUALITY)).toBe('women');
		});

		it('should return singular display name for target = 1', () => {
			expect(composable.getGoalDisplayName(1, ID_BASIC_NEEDS)).toBe('basic needs loan');
			expect(composable.getGoalDisplayName(1, ID_CLIMATE_ACTION)).toBe('eco friendly loan');
			expect(composable.getGoalDisplayName(1, ID_REFUGEE_EQUALITY)).toBe('refugee');
			expect(composable.getGoalDisplayName(1, ID_SUPPORT_ALL)).toBe('borrower');
			expect(composable.getGoalDisplayName(1, ID_US_ECONOMIC_EQUALITY)).toBe('US entrepreneur');
			expect(composable.getGoalDisplayName(1, ID_WOMENS_EQUALITY)).toBe('woman');
		});

		it('should return default plural for unknown category', () => {
			expect(composable.getGoalDisplayName(5, 'unknown-category')).toBe('loans');
		});

		it('should return default singular for unknown category with target 1', () => {
			expect(composable.getGoalDisplayName(1, 'unknown-category')).toBe('loan');
		});

		it('should handle falsy target as plural', () => {
			expect(composable.getGoalDisplayName(0, ID_BASIC_NEEDS)).toBe('basic needs loans');
			expect(composable.getGoalDisplayName(null, ID_WOMENS_EQUALITY)).toBe('women');
		});
	});

	describe('setGoalState (via loadGoalData)', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('should filter out expired goals', async () => {
			const mockPrefs = {
				goals: [
					{
						goalName: 'expired-goal',
						category: ID_WOMENS_EQUALITY,
						target: 10,
						status: GOAL_STATUS.EXPIRED,
						dateStarted: '2025-01-01',
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Expired goal should be filtered out, userGoal should be empty
			expect(composable.userGoal.value).toEqual({});
		});

		it('should filter out goals completed in previous years', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const mockPrefs = {
				goals: [
					{
						goalName: 'old-completed-goal',
						category: ID_WOMENS_EQUALITY,
						target: 10,
						status: GOAL_STATUS.COMPLETED,
						dateStarted: '2025-01-01', // Previous year
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Goal completed in previous year should be filtered out
			expect(composable.userGoal.value).toEqual({});
		});

		it('should keep goals completed in current year', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const mockPrefs = {
				goals: [
					{
						goalName: 'current-completed-goal',
						category: ID_WOMENS_EQUALITY,
						target: 10,
						status: GOAL_STATUS.COMPLETED,
						dateStarted: '2026-02-01', // Current year
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Goal completed in current year should be kept
			expect(composable.userGoal.value).toEqual(mockPrefs.goals[0]);
		});

		it('should keep in-progress goals from current year', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const mockPrefs = {
				goals: [
					{
						goalName: 'current-goal',
						category: ID_BASIC_NEEDS,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: '2026-03-01',
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.userGoal.value).toEqual(mockPrefs.goals[0]);
		});

		it('should select first active goal when multiple goals exist', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const mockPrefs = {
				goals: [
					{
						goalName: 'expired-goal',
						category: ID_WOMENS_EQUALITY,
						target: 10,
						status: GOAL_STATUS.EXPIRED,
						dateStarted: '2024-01-01',
					},
					{
						goalName: 'old-completed-goal',
						category: ID_BASIC_NEEDS,
						target: 5,
						status: GOAL_STATUS.COMPLETED,
						dateStarted: '2025-01-01', // Previous year
					},
					{
						goalName: 'current-goal',
						category: ID_CLIMATE_ACTION,
						target: 3,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: '2026-03-01', // Current year
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Should select the current year in-progress goal (third one)
			expect(composable.userGoal.value.goalName).toBe('current-goal');
		});

		it('should handle completed goal without dateStarted', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const mockPrefs = {
				goals: [
					{
						goalName: 'completed-no-date',
						category: ID_WOMENS_EQUALITY,
						target: 10,
						status: GOAL_STATUS.COMPLETED,
						// No dateStarted field
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Goal without dateStarted should be kept (can't determine year)
			expect(composable.userGoal.value).toEqual(mockPrefs.goals[0]);
		});
	});

	describe('loadGoalData', () => {
		it('should load preferences and progress successfully', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 15 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 15 }],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.loading.value).toBe(false);
			expect(composable.userGoal.value).toEqual(mockPrefs.goals[0]);
			expect(mockApollo.query).toHaveBeenCalledTimes(2);
		});

		it('should handle empty loans array', async () => {
			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: null,
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.loading.value).toBe(false);
			expect(mockApollo.query).toHaveBeenCalledTimes(2);
		});

		it('should handle null user preferences', async () => {
			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: null,
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// When preferences are null, loadPreferences returns {}
			// setGoalState sets userGoal to {...goals[0]} where goals is []
			// so userGoal.value becomes {} (empty object)
			expect(composable.userGoal.value).toEqual({});
		});

		it('should handle preferences query error', async () => {
			const logFormatter = (await import('#src/util/logFormatter')).default;
			const error = new Error('Network error');

			mockApollo.query = vi.fn()
				.mockRejectedValueOnce(error)
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(logFormatter).toHaveBeenCalledWith('Failed to load preferences', 'error', { error });
		});

		it('should handle progress query error', async () => {
			const logFormatter = (await import('#src/util/logFormatter')).default;
			const error = new Error('Progress error');

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: null,
							loans: { totalCount: 0 },
						},
					},
				})
				.mockRejectedValueOnce(error);

			await composable.loadGoalData();

			expect(logFormatter).toHaveBeenCalledWith(
				'Failed to fetch categories progress by year',
				'error',
				{ error, year: expect.any(Number) },
			);
		});

		it('should use freshProgressLoans for fresh progress adjustments', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 0,
				}],
			};
			const recentFemaleLoan = {
				id: 101,
				gender: 'female',
				geocode: { country: { isoCode: 'KE' } },
				themes: [],
				tags: [],
				sector: { id: 1 },
			};
			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_WOMENS_EQUALITY,
									totalProgressToAchievement: 0,
									progressForYear: 0,
								},
							],
						},
					},
				});

			await composable.loadGoalData({
				year: 2026,
				freshProgressLoans: [recentFemaleLoan],
				tieredAchievements: [{
					id: ID_WOMENS_EQUALITY,
					loanPurchases: [],
				}],
				transactions: [{
					loan: { id: 101 },
					effectiveTime: '2026-02-01T12:00:00Z',
				}],
			});

			expect(composable.goalProgress.value).toBe(1);
		});

		it('should track a unique event when MyKiva page load completes an autolending goal', async () => {
			const currentYear = new Date().getFullYear();
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					dateStarted: `${currentYear}-06-01`,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 5, totalProgressToAchievement: 5 },
							],
						},
					},
				});

			await composable.loadGoalData({ checkMyKivaCompletedGoalAfterLoad: true });

			expect(mockKvTrackEvent).toHaveBeenCalledWith(
				'portfolio',
				'show',
				'autolending-annual-goal-complete',
				ID_WOMENS_EQUALITY,
				5
			);
		});

		it('should use supportAllCounterLoans for support-all counter initialization when provided', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 103 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 3, amount: 75 },
							},
						},
					},
				});

			await composable.loadGoalData({
				supportAllCounterLoans: [{ id: 1 }, { id: 2 }, { id: 3 }],
			});

			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 999 }],
				increment: true,
			});

			expect(result.totalProgress).toBe(6);
			expect(result.hasContributingLoans).toBe(true);
		});
	});

	describe('goalProgress computed', () => {
		it('should calculate progress for SUPPORT_ALL category using loanStatsByYear', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 }, // All-time total (should NOT be used)
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 3 },
								{ id: ID_BASIC_NEEDS, progressForYear: 2 },
								{ id: ID_CLIMATE_ACTION, progressForYear: 1 },
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							id: 'user-123',
							lendingStats: {
								id: 'stats-123',
								loanStatsByYear: {
									count: 6, // Current year total from loanStatsByYear
									amount: 150,
								},
							},
						},
					},
				});

			await composable.loadGoalData();

			// Should be 6 (current year loans from loanStatsByYear, NOT all-time total of 100)
			expect(composable.goalProgress.value).toBe(6);
		});

		it('should calculate progress for specific category', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 8,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								// When yearlyProgress is true, progressForYear is used
								{ id: ID_WOMENS_EQUALITY, progressForYear: 8, totalProgressToAchievement: 8 },
								{ id: ID_US_ECONOMIC_EQUALITY, progressForYear: 5, totalProgressToAchievement: 5 },
							],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.goalProgress.value).toBe(8);
		});

		it('should handle missing progress entry', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_CLIMATE_ACTION,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 0 },
							],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.goalProgress.value).toBe(0);
		});
	});

	describe('userGoalAchieved computed', () => {
		it('should return true when goal is achieved', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 20 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 20 }],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 20, amount: 500 },
							},
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.userGoalAchieved.value).toBe(true); // progress: 20, target: 10
		});

		it('should return false when goal is not achieved', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 5 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 5 }],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 5, amount: 125 },
							},
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.userGoalAchieved.value).toBe(false); // progress: 5, target: 10
		});
	});

	describe('isProgressCompletingGoal', () => {
		it('should return true when progress equals target', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.isProgressCompletingGoal(5)).toBe(true);
		});

		it('should return false when progress does not equal target', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.isProgressCompletingGoal(3)).toBe(false);
			expect(composable.isProgressCompletingGoal(6)).toBe(false);
		});

		it('should return false when goal status is not in-progress', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					status: 'completed',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.isProgressCompletingGoal(5)).toBe(false);
		});

		it('should return false when progress is 0', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 0,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			expect(composable.isProgressCompletingGoal(0)).toBe(false);
		});
	});

	describe('storeGoalPreferences', () => {
		it('should set the goal without creating preferences first when there is no row', async () => {
			const { setMyKivaGoal, setUserPreference } = await import('#src/util/userPreferenceUtils');

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: null,
						loans: { totalCount: 0 },
					},
				},
			});
			setMyKivaGoal.mockClear();
			setUserPreference.mockClear();

			await composable.storeGoalPreferences({
				goalName: 'new-goal',
				category: ID_WOMENS_EQUALITY,
				target: 5,
			});

			expect(mockApollo.query).not.toHaveBeenCalled();
			expect(setUserPreference).not.toHaveBeenCalled();
			expect(setMyKivaGoal).toHaveBeenCalledWith(
				mockApollo,
				expect.objectContaining({ category: ID_WOMENS_EQUALITY, target: 5 }),
			);
		});

		it('should update existing goal via setMyKivaGoal', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'existing-goal',
					category: ID_BASIC_NEEDS,
					target: 10,
					dateStarted: `${CURRENT_YEAR}-06-01`,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_BASIC_NEEDS,
									totalProgressToAchievement: 0,
									progressForYear: 0,
								},
							],
						},
					},
				});

			await composable.loadGoalData();

			setMyKivaGoal.mockClear();
			await composable.storeGoalPreferences({
				goalName: 'existing-goal',
				target: 15,
			});

			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_BASIC_NEEDS,
				target: 15,
				dateStarted: `${CURRENT_YEAR}-06-01`,
				status: GOAL_STATUS.IN_PROGRESS,
			});
			expect(composable.userGoal.value.target).toBe(15);
		});

		it('should add new goal to existing preferences via setMyKivaGoal', async () => {
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'existing-goal',
					category: ID_BASIC_NEEDS,
					target: 10,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValue({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				}).mockResolvedValue({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_WOMENS_EQUALITY,
									totalProgressToAchievement: 3,
									progressForYear: 3,
								},
							],
						},
					},
				});

			await composable.loadGoalData();

			setMyKivaGoal.mockClear();
			await composable.storeGoalPreferences({
				goalName: 'new-goal',
				category: ID_WOMENS_EQUALITY,
				target: 5,
				dateStarted: '2026-03-01',
				status: GOAL_STATUS.IN_PROGRESS,
			});

			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_WOMENS_EQUALITY,
				target: 5,
				dateStarted: '2026-03-01',
				status: GOAL_STATUS.IN_PROGRESS,
			});
		});

		describe('when the server answers the save', () => {
			const currentYear = new Date().getFullYear();
			const existingGoal = {
				goalName: `goal-${ID_WOMENS_EQUALITY}-${currentYear}`,
				category: ID_WOMENS_EQUALITY,
				target: 3,
				dateStarted: `${currentYear}-01-02T00:00:00.000Z`,
				status: GOAL_STATUS.IN_PROGRESS,
			};
			const newGoal = {
				goalName: `goal-${ID_BASIC_NEEDS}-${currentYear}`,
				category: ID_BASIC_NEEDS,
				target: 5,
				dateStarted: `${currentYear}-01-03T00:00:00.000Z`,
				status: GOAL_STATUS.IN_PROGRESS,
			};

			beforeEach(async () => {
				mockApollo.query = vi.fn()
					.mockResolvedValueOnce({
						data: {
							my: {
								userPreferences: {
									id: 'pref-123',
									preferences: JSON.stringify({ goals: [existingGoal] }),
								},
								loans: { totalCount: 0 },
							},
						},
					})
					.mockResolvedValue({
						data: { userAchievementProgress: { tieredLendingAchievements: [] } },
					});
				await composable.loadGoalData();
			});

			it('rejects and keeps the local goal when the mutation returns errors', async () => {
				const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');
				setMyKivaGoal.mockResolvedValueOnce({
					data: null,
					errors: [{ message: 'Cannot create a new goal while another goal is in progress' }],
				});

				await expect(composable.storeGoalPreferences({ ...newGoal }))
					.rejects.toThrow('Cannot create a new goal while another goal is in progress');
				expect(composable.userGoal.value.goalName).toBe(existingGoal.goalName);
			});

			it('resolves and updates the local goal when the mutation succeeds', async () => {
				const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');
				setMyKivaGoal.mockResolvedValueOnce({ data: { my: { setMyKivaGoal: true } } });

				await expect(composable.storeGoalPreferences({ ...newGoal })).resolves.toBeUndefined();
				expect(composable.userGoal.value.goalName).toBe(newGoal.goalName);
			});
		});

		it('downgrades a completed status to in-progress when authoritative progress is below target', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'existing-goal',
					category: ID_BASIC_NEEDS,
					target: 10,
					dateStarted: '2026-01-01',
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 9 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							// Authoritative yearly progress is one short of the target
							tieredLendingAchievements: [
								{ id: ID_BASIC_NEEDS, totalProgressToAchievement: 9, progressForYear: 9 },
							],
						},
					},
				});

			await composable.loadGoalData();

			setMyKivaGoal.mockClear();
			// Any caller that tries to persist a completed status it can't substantiate
			// must be downgraded at this write boundary before reaching the backend.
			await composable.storeGoalPreferences({
				goalName: 'existing-goal',
				category: ID_BASIC_NEEDS,
				target: 10,
				dateStarted: '2026-01-01',
				status: GOAL_STATUS.COMPLETED,
			});

			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_BASIC_NEEDS,
				target: 10,
				dateStarted: '2026-01-01',
				status: GOAL_STATUS.IN_PROGRESS,
			});
		});

		it('persists a completed status when authoritative progress meets the target', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'existing-goal',
					category: ID_BASIC_NEEDS,
					target: 10,
					dateStarted: '2026-01-01',
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 10 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_BASIC_NEEDS, totalProgressToAchievement: 10, progressForYear: 10 },
							],
						},
					},
				});

			await composable.loadGoalData();

			setMyKivaGoal.mockClear();
			await composable.storeGoalPreferences({
				goalName: 'existing-goal',
				category: ID_BASIC_NEEDS,
				target: 10,
				dateStarted: '2026-01-01',
				status: GOAL_STATUS.COMPLETED,
			});

			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_BASIC_NEEDS,
				target: 10,
				dateStarted: '2026-01-01',
				status: GOAL_STATUS.COMPLETED,
			});
		});
	});

	describe('removeGoalFromPreferences', () => {
		it('should remove goal from preferences and update local state', async () => {
			const { setUserPreferenceKeys } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [
					{
						goalName: 'goal-to-remove',
						category: ID_WOMENS_EQUALITY,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: `${CURRENT_YEAR}-06-01`,
					},
					{
						goalName: 'goal-to-keep',
						category: ID_BASIC_NEEDS,
						target: 10,
						status: GOAL_STATUS.EXPIRED,
						dateStarted: '2025-01-02',
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: '1',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Initial goal should be the first goal in preferences
			expect(composable.userGoal.value.goalName).toBe('goal-to-remove');

			await composable.removeGoalFromPreferences(mockPrefs.goals[0]);

			expect(setUserPreferenceKeys).toHaveBeenCalledWith(
				mockApollo,
				{ goals: [mockPrefs.goals[1]], hideGoalCard: false },
			);
		});
	});

	describe('updateCurrentGoal', () => {
		it('should update goal category and refresh local state', async () => {
			const mockPrefs = {
				goals: [
					{
						goalName: 'goal-to-edit',
						category: ID_WOMENS_EQUALITY,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: `${CURRENT_YEAR}-06-01`,
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: '1',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				});

			await composable.loadGoalData();

			// Initial goal should be the first goal in preferences
			expect(composable.userGoal.value.goalName).toBe('goal-to-edit');
			expect(composable.userGoal.value.category).toBe(ID_WOMENS_EQUALITY);
			expect(composable.userGoal.value.target).toBe(5);

			const previousGoal = { ...mockPrefs.goals[0] };
			const updatedGoal = {
				...mockPrefs.goals[0],
				category: ID_CLIMATE_ACTION,
				target: 15,
			};

			await composable.updateCurrentGoal(previousGoal, updatedGoal);

			// Local userGoal state should reflect the updated goal
			expect(composable.userGoal.value.goalName).toBe('goal-to-edit');
			expect(composable.userGoal.value.category).toBe(ID_CLIMATE_ACTION);
			expect(composable.userGoal.value.target).toBe(15);
		});

		it('should update goalProgress using yearly loan count when new goal category is SUPPORT_ALL', async () => {
			const yearlyLoanCount = 10;
			const mockPrefs = {
				goals: [
					{
						goalName: 'goal-to-edit',
						category: ID_WOMENS_EQUALITY,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: `${CURRENT_YEAR}-06-01`,
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValue({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: yearlyLoanCount },
							lendingStats: {
								id: 'stats-123',
								loanStatsByYear: {
									count: yearlyLoanCount,
									amount: 100,
								},
							},
						},
						userAchievementProgress: {
							tieredLendingAchievements: [{
								id: ID_WOMENS_EQUALITY,
								totalProgressToAchievement: 5,
							}],
						},
					},
				});

			// Set useYearlyProgress to true so getLoanStatsByYear gets called
			await composable.loadGoalData({ yearlyProgress: true });

			const previousGoal = { ...mockPrefs.goals[0] };
			const updatedGoal = {
				...mockPrefs.goals[0],
				category: ID_SUPPORT_ALL,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: `${CURRENT_YEAR}-06-01`,
			};

			await composable.updateCurrentGoal(previousGoal, updatedGoal);

			expect(composable.userGoal.value.category).toBe(ID_SUPPORT_ALL);
			// Validate the new progress is user total loans
			expect(composable.goalProgress.value).toBe(yearlyLoanCount);
		});

		it('preserves the original dateStarted and records updatedAt on edit (MP-3148)', async () => {
			const mockPrefs = {
				goals: [
					{
						goalName: 'goal-to-edit',
						category: ID_WOMENS_EQUALITY,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: `${CURRENT_YEAR}-06-01T00:00:00.000Z`,
					},
				],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: { id: '1', preferences: JSON.stringify(mockPrefs) },
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: { userAchievementProgress: { tieredLendingAchievements: [] } },
				});

			await composable.loadGoalData();

			const previousGoal = { ...mockPrefs.goals[0] };
			// The goal-setting modal always sends a fresh dateStarted (= "now") on save;
			// on an edit that later date must be ignored in favor of the created one.
			const updatedGoal = {
				...mockPrefs.goals[0],
				target: 20,
				dateStarted: '2026-07-15T00:00:00.000Z',
			};

			await composable.updateCurrentGoal(previousGoal, updatedGoal);

			expect(composable.userGoal.value.target).toBe(20);
			// dateStarted stays the original created date, not the edit date
			expect(composable.userGoal.value.dateStarted).toBe(`${CURRENT_YEAR}-06-01T00:00:00.000Z`);
			// updatedAt captures the edit as a valid ISO timestamp
			expect(composable.userGoal.value.updatedAt).toEqual(expect.any(String));
			expect(Number.isNaN(Date.parse(composable.userGoal.value.updatedAt))).toBe(false);
		});
	});

	describe('checkCompletedGoal', () => {
		it('should mark goal as completed and track event without hiding the goal card', async () => {
			const {
				setUserPreference,
			} = await import('#src/util/userPreferenceUtils');
			const currentYear = new Date().getFullYear();
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					dateStarted: `${currentYear}-06-01`,
					count: 0,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, totalProgressToAchievement: 0, progressForYear: 0 },
							],
						},
					},
				})
				.mockResolvedValue({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify({
									goals: [{
										...mockPrefs.goals[0],
										status: 'completed',
									}],
								}),
							},
							loans: { totalCount: 0 },
						},
					},
				});

			await composable.loadGoalData();
			setUserPreference.mockClear();
			await composable.checkCompletedGoal({ currentGoalProgress: 20 });

			expect(setUserPreference).not.toHaveBeenCalled();
			expect(mockKvTrackEvent).toHaveBeenCalledWith(
				'post-checkout',
				'show',
				'annual-goal-complete',
				ID_WOMENS_EQUALITY,
				10
			);
			expect(composable.userGoalAchievedNow.value).toBe(true);
		});

		it('should use custom category for tracking', async () => {
			const currentYear = new Date().getFullYear();
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_BASIC_NEEDS,
					target: 5,
					dateStarted: `${currentYear}-06-01`,
					count: 0,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_BASIC_NEEDS, progressForYear: 10, totalProgressToAchievement: 10 },
							],
						},
					},
				})
				.mockResolvedValue({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify({
									goals: [{
										...mockPrefs.goals[0],
										status: 'completed',
									}],
								}),
							},
							loans: { totalCount: 0 },
						},
					},
				});

			await composable.loadGoalData({ yearlyProgress: true });
			await composable.checkCompletedGoal({ category: 'custom-category' });

			expect(mockKvTrackEvent).toHaveBeenCalledWith(
				'custom-category',
				'show',
				'annual-goal-complete',
				ID_BASIC_NEEDS,
				5
			);
		});

		it('should not mark completed if goal already completed', async () => {
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					status: 'completed',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 20, totalProgressToAchievement: 20 },
							],
						},
					},
				});

			await composable.loadGoalData();
			setMyKivaGoal.mockClear();
			await composable.checkCompletedGoal();

			expect(setMyKivaGoal).not.toHaveBeenCalled();
			expect(composable.userGoalAchievedNow.value).toBe(false);
		});

		it('persists hide preference for completed goal without hiding it immediately', async () => {
			// Fixtures date their goals in 2026.
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const {
				setMyKivaGoal,
				setUserPreference,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'goal-us-economic-equality-2026',
					category: ID_US_ECONOMIC_EQUALITY,
					target: 5,
					status: GOAL_STATUS.COMPLETED,
					dateStarted: '2026-04-03T18:59:12.628Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 5 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_US_ECONOMIC_EQUALITY,
									progressForYear: 5,
									totalProgressToAchievement: 5,
								},
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 5 },
						},
					},
				});

			setMyKivaGoal.mockClear();
			setUserPreference.mockClear();

			await composable.loadGoalData({ checkMyKivaCompletedGoalAfterLoad: true });

			expect(setMyKivaGoal).not.toHaveBeenCalled();
			expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'hideGoalCard', true);
			expect(composable.hideGoalCard.value).toBe(false);
		});

		it('should not mark completed if goal not achieved', async () => {
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					status: 'active',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 8 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 8 }],
						},
					},
				});

			await composable.loadGoalData();
			setMyKivaGoal.mockClear();
			await composable.checkCompletedGoal();

			expect(setMyKivaGoal).not.toHaveBeenCalled();
			expect(composable.userGoalAchievedNow.value).toBe(false);
		});

		it('does not persist completed when authoritative progress is below target', async () => {
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');
			const currentYear = new Date().getFullYear();
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					dateStarted: `${currentYear}-01-01`,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 9 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							// Authoritative achievement-service progress is one short of target
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 9, totalProgressToAchievement: 9 },
							],
						},
					},
				});

			await composable.loadGoalData();
			setMyKivaGoal.mockClear();

			// Thanks page passes an optimistic post-checkout projection that meets the target,
			// but the authoritative yearly progress (9) is still below the target (10).
			await composable.checkCompletedGoal({ currentGoalProgress: 10 });

			// The persisted status must NOT flip to completed (this is what syncs to Iterable
			// and fires the goal-complete email), since the user has not truly reached the goal.
			expect(setMyKivaGoal).not.toHaveBeenCalled();
		});

		it('does not persist completed when only client-side fresh progress reaches the target', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 1,
					dateStarted: `${CURRENT_YEAR}-06-01`,
					loanTotalAtStart: 0,
					status: GOAL_STATUS.IN_PROGRESS,
				}],
			};
			// A recent loan the UI maps to the women's category but the achievement service
			// has not attributed (authoritative progressForYear stays 0).
			const recentFemaleLoan = {
				id: 101,
				gender: 'female',
				geocode: { country: { isoCode: 'KE' } },
				themes: [],
				tags: [],
				sector: { id: 1 },
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, totalProgressToAchievement: 0, progressForYear: 0 },
							],
						},
					},
				});

			// MyKiva-style load: fresh progress inflates goalProgress to the target (1),
			// while the authoritative achievement progress is still 0.
			await composable.loadGoalData({
				year: 2026,
				freshProgressLoans: [recentFemaleLoan],
				tieredAchievements: [{ id: ID_WOMENS_EQUALITY, loanPurchases: [] }],
				transactions: [{ loan: { id: 101 }, effectiveTime: '2026-02-01T12:00:00Z' }],
			});
			expect(composable.goalProgress.value).toBe(1);

			setMyKivaGoal.mockClear();
			// MyKiva passes no optimistic projection; the only thing pushing it over the target
			// is the client-side fresh-progress adjustment, which must not count toward persistence.
			await composable.checkCompletedGoal();

			expect(setMyKivaGoal).not.toHaveBeenCalled();
		});
	});

	describe('getPostCheckoutProgressByLoans', () => {
		it('should return allTimeProgress minus loanTotalAtStart when year is not provided', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 50, // Had 50 loans when goal was set
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							// Need totalProgressToAchievement >= loanTotalAtStart to avoid correctNegativeProgress
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 57 },
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						postCheckoutAchievements: {
							allTimeProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 57 },
							],
							yearlyProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 3 },
							],
							overallProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, contributingLoanIds: ['789'] },
							],
						},
					},
				});

			await composable.loadGoalData();
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 789 }],
			});

			// Should return 57 - 50 = 7 (progress since goal was set)
			expect(result.totalProgress).toBe(7);
			expect(result.hasContributingLoans).toBe(true);
			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { loanIds: [789], year: null },
				})
			);
		});

		it('should return 0 if no matching progress found', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_BASIC_NEEDS,
					target: 10,
					loanTotalAtStart: 0,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValue({
					data: {
						postCheckoutAchievements: {
							allTimeProgress: [
								// No matching category for ID_BASIC_NEEDS
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 5 },
							],
							yearlyProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 5 },
							],
							overallProgress: [
								// No matching category for ID_BASIC_NEEDS
								{ achievementId: ID_WOMENS_EQUALITY, contributingLoanIds: [] },
							],
						},
					},
				});

			await composable.loadGoalData();
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 999 }],
			});

			expect(result.totalProgress).toBe(0);
			expect(result.hasContributingLoans).toBe(false);
		});

		it('should increment counter by 1 per call for ID_SUPPORT_ALL goal with increment option', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100, // Had 100 loans when goal was set
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 103 }, // Now has 103 loans (3 since goal was set)
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 3, amount: 75 },
							},
						},
					},
				});

			await composable.loadGoalData();

			// goalProgress should be 3 (from loanStatsByYear)
			expect(composable.goalProgress.value).toBe(3);

			// First call with increment: true (ATB modal use case)
			const result1 = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 1 }],
				increment: true,
			});
			expect(result1.totalProgress).toBe(4); // 3 + 1
			expect(result1.hasContributingLoans).toBe(true);

			// Second call - still increments by 1
			const result2 = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 1 }, { id: 2 }],
				increment: true,
			});
			expect(result2.totalProgress).toBe(5); // 3 + 1 + 1
			expect(result2.hasContributingLoans).toBe(true);

			// Should NOT make any postCheckoutAchievements query for ID_SUPPORT_ALL
			expect(mockApollo.query).toHaveBeenCalledTimes(3); // loadPreferences, loadProgress, and getLoanStatsByYear
		});

		it('should add loans.length for ID_SUPPORT_ALL goal with addBasketLoans option (Basket page)', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 }, // No change yet (loans in basket not counted)
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 0, amount: 0 },
							},
						},
					},
				});

			await composable.loadGoalData();

			// goalProgress should be 0 (from loanStatsByYear)
			expect(composable.goalProgress.value).toBe(0);

			// With addBasketLoans: true (Basket page use case), adds loans.length
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 1 }, { id: 2 }, { id: 3 }],
				addBasketLoans: true,
			});
			expect(result.totalProgress).toBe(3); // 0 + 3 loans in basket
			expect(result.hasContributingLoans).toBe(true);
		});

		it('should return hasContributingLoans false for ID_SUPPORT_ALL with empty loans (Basket page)', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 0, amount: 0 },
							},
						},
					},
				});

			await composable.loadGoalData();

			// With addBasketLoans: true but no loans
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [],
				addBasketLoans: true,
			});
			expect(result.totalProgress).toBe(0);
			expect(result.hasContributingLoans).toBe(false);
		});

		it('should return just goalProgress for ID_SUPPORT_ALL (Thanks page)', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 105 }, // After checkout, loans already in totalCount
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 5, amount: 125 },
							},
						},
					},
				});

			await composable.loadGoalData();

			// goalProgress should be 5 (from loanStatsByYear)
			expect(composable.goalProgress.value).toBe(5);

			// Thanks page: just pass loans (defaults handle the rest)
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
			});
			expect(result.totalProgress).toBe(5); // Just goalProgress, no additional loans added
			expect(result.hasContributingLoans).toBe(true); // loans.length > 0
		});

		it('should return hasContributingLoans false for ID_SUPPORT_ALL with empty loans (Thanks page)', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 100,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 105 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 5, amount: 125 },
							},
						},
					},
				});

			await composable.loadGoalData();

			// Thanks page with no loans (only donations/kiva cards)
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [],
			});
			expect(result.totalProgress).toBe(5);
			expect(result.hasContributingLoans).toBe(false); // loans.length === 0
		});

		it('should return hasContributingLoans based on contributingLoanIds for category goal', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 50,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 57 },
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						postCheckoutAchievements: {
							allTimeProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 57 },
							],
							yearlyProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 3 },
							],
							overallProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, contributingLoanIds: ['789'] },
							],
						},
					},
				});

			await composable.loadGoalData();

			// Checkout loan 789 is in contributingLoanIds
			const result1 = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 789 }],
			});
			expect(result1.totalProgress).toBe(7);
			expect(result1.hasContributingLoans).toBe(true);
		});

		it('should return yearlyProgress when year is provided for category goal', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 50,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 57 },
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						postCheckoutAchievements: {
							allTimeProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 58 },
							],
							yearlyProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 4 },
							],
							overallProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, contributingLoanIds: ['789'] },
							],
						},
					},
				});

			await composable.loadGoalData();
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 789 }],
				year: 2026,
			});

			// Should return 4 (yearlyProgress), NOT 58 - 50 = 8 (allTime minus loanTotalAtStart)
			expect(result.totalProgress).toBe(4);
			expect(result.hasContributingLoans).toBe(true);
			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { loanIds: [789], year: 2026 },
				})
			);
		});

		it('should return hasContributingLoans false when checkout loans not in contributingLoanIds', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 50,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 57 },
							],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						postCheckoutAchievements: {
							allTimeProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 57 },
							],
							yearlyProgress: [
								{ achievementId: ID_WOMENS_EQUALITY, totalProgress: 3 },
							],
							overallProgress: [
								// Loan 789 contributed, but checkout loan is 999
								{ achievementId: ID_WOMENS_EQUALITY, contributingLoanIds: ['789'] },
							],
						},
					},
				});

			await composable.loadGoalData();

			// Checkout loan 999 is NOT in contributingLoanIds (different category loan)
			const result = await composable.getPostCheckoutProgressByLoans({
				loans: [{ id: 999 }],
			});
			expect(result.totalProgress).toBe(7); // Still shows overall progress
			expect(result.hasContributingLoans).toBe(false); // But checkout loan didn't contribute
		});
	});

	describe('correctNegativeProgress (via loadGoalData)', () => {
		it('should correct loanTotalAtStart when all-time progress is less than baseline', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 50,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_WOMENS_EQUALITY,
									// 40 < loanTotalAtStart (50) => negative progress
									totalProgressToAchievement: 40,
									progressForYear: 2,
								},
							],
						},
					},
				});

			setMyKivaGoal.mockClear();
			await composable.loadGoalData({ yearlyProgress: false });

			// Should correct loanTotalAtStart from 50 to 40 (current allTimeProgress)
			expect(setMyKivaGoal).toHaveBeenCalledWith(
				mockApollo,
				expect.objectContaining({
					category: ID_WOMENS_EQUALITY,
					target: 10,
				}),
			);
		});

		it('should not trigger correction when progress is not negative', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					loanTotalAtStart: 30,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{
									id: ID_WOMENS_EQUALITY,
									totalProgressToAchievement: 40, // 40 - 30 = 10 (positive)
									progressForYear: 2,
								},
							],
						},
					},
				});

			setMyKivaGoal.mockClear();
			await composable.loadGoalData();

			// Progress is positive (40 - 30 = 10), no correction needed
			expect(setMyKivaGoal).not.toHaveBeenCalled();
		});

		it('should not trigger correction for ID_SUPPORT_ALL goals', async () => {
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'test-goal',
					category: ID_SUPPORT_ALL,
					target: 10,
					loanTotalAtStart: 50,
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							// totalLoanCount (40) < loanTotalAtStart (50)
							loans: { totalCount: 40 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [],
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							lendingStats: {
								loanStatsByYear: { count: 0, amount: 0 },
							},
						},
					},
				});

			setMyKivaGoal.mockClear();
			await composable.loadGoalData();

			// ID_SUPPORT_ALL is excluded from correctNegativeProgress
			expect(setMyKivaGoal).not.toHaveBeenCalled();
			// goalProgress should clamp to 0 via Math.max
			expect(composable.goalProgress.value).toBe(0);
		});
	});

	describe('renewAnnualGoal', () => {
		it('should expire only goals from previous years', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{
										goalName: 'Goal', status: GOAL_STATUS.IN_PROGRESS, dateStarted: '2025-01-01'
									},
									{
										goalName: 'Current Goal',
										status: GOAL_STATUS.IN_PROGRESS,
										dateStarted: '2026-02-01'
									},
								]
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2026-06-01T00:00:00Z');
			const updatedGoals = await composable.renewAnnualGoal(today);

			expect(updatedGoals.expiredGoals[0].status).toBe(GOAL_STATUS.EXPIRED); // Previous year
		});

		it('should return empty expired goals when there were no previous goals', async () => {
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({ goals: [] }),
						},
					},
				},
			});

			setMyKivaGoal.mockClear();
			const today = new Date('2026-06-01T00:00:00Z');
			const updatedGoals = await composable.renewAnnualGoal(today);

			expect(updatedGoals).toEqual({
				expiredGoals: [],
				showRenewedAnnualGoalToast: false,
			});
			expect(setMyKivaGoal).not.toHaveBeenCalled();
		});

		it('should expire a 2026 goal and show toast when today is Jan 2027', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Goal', status: 'in-progress', dateStarted: '2026-03-01T00:00:00Z' },
								],
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2027-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(1);
			expect(result.expiredGoals[0].status).toBe(GOAL_STATUS.EXPIRED);
			expect(result.showRenewedAnnualGoalToast).toBe(true);
		});

		it('should not block 2027 renewal when goalsRenewedDate is from 2026', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Goal', status: 'in-progress', dateStarted: '2026-03-01T00:00:00Z' },
								],
								goalsRenewedDate: '2026-01-15T00:00:00Z',
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2027-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(1);
			expect(result.expiredGoals[0].status).toBe(GOAL_STATUS.EXPIRED);
			expect(result.showRenewedAnnualGoalToast).toBe(true);
		});

		it('should not expire a goal started in 2027 when today is still 2027', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Goal', status: 'in-progress', dateStarted: '2027-01-20T00:00:00Z' },
								],
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2027-06-01T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(0);
			expect(result.showRenewedAnnualGoalToast).toBe(false);
		});

		// Completed prior-year goals keep their COMPLETED status so the
		// impact-progress row continues to surface them across years — they
		// are not expired.
		it('preserves a prior-year completed goal instead of expiring it', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Goal', status: 'completed', dateStarted: '2026-03-01T00:00:00Z' },
								],
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2027-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(0);
			expect(result.showRenewedAnnualGoalToast).toBe(false);
		});

		it('shows the toast when an older completed goal sits beside the goal being expired', async () => {
			const { setMyKivaGoal, setUserPreferenceKeys } = await import('#src/util/userPreferenceUtils');
			const oldGoal = {
				goalName: 'Old goal',
				category: 'womens-equality',
				target: 3,
				status: 'completed',
				dateStarted: '2025-02-10T00:00:00Z',
			};
			const goal = {
				goalName: 'Goal',
				category: 'womens-equality',
				target: 20,
				status: 'in-progress',
				dateStarted: '2026-03-01T00:00:00Z',
			};
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({ goals: [oldGoal, goal] }),
						},
						loans: { totalCount: 0 },
					},
				},
			});
			setMyKivaGoal.mockClear();
			setUserPreferenceKeys.mockClear();

			const today = new Date('2027-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(1);
			expect(result.expiredGoals[0].goalName).toBe('Goal');
			expect(result.showRenewedAnnualGoalToast).toBe(true);
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: goal.category,
				target: goal.target,
				dateStarted: goal.dateStarted,
				status: GOAL_STATUS.EXPIRED,
			});
			expect(setUserPreferenceKeys).toHaveBeenCalledWith(mockApollo, {
				goals: [oldGoal, { ...goal, status: GOAL_STATUS.EXPIRED, loansTowardGoal: 0 }],
				goalsRenewedDate: today.toISOString(),
			});
		});

		it('shows the toast when a completed goal and an unfinished goal share the prior year', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Done goal', status: 'completed', dateStarted: '2026-02-01T00:00:00Z' },
									{ goalName: 'Goal', status: 'in-progress', dateStarted: '2026-09-01T00:00:00Z' },
								],
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2027-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(1);
			expect(result.expiredGoals[0].goalName).toBe('Goal');
			expect(result.showRenewedAnnualGoalToast).toBe(true);
		});

		it('should expire a 2027 goal and show toast when today is Jan 2028', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'new-pref-id',
							preferences: JSON.stringify({
								goals: [
									{ goalName: 'Goal', status: 'in-progress', dateStarted: '2027-02-01T00:00:00Z' },
								],
								goalsRenewedDate: '2027-01-15T00:00:00Z',
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const today = new Date('2028-01-15T00:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals).toHaveLength(1);
			expect(result.expiredGoals[0].status).toBe(GOAL_STATUS.EXPIRED);
			expect(result.showRenewedAnnualGoalToast).toBe(true);
		});
	});

	describe('renewAnnualGoal with goals already expired in an earlier year', () => {
		const expired2025 = {
			goalName: 'goal-womens-equality-2025',
			category: 'womens-equality',
			target: 5,
			status: GOAL_STATUS.EXPIRED,
			loansTowardGoal: 2,
			dateStarted: '2025-03-01T20:00:00.000Z',
		};
		const inProgress2026 = {
			goalName: 'goal-womens-equality-2026',
			category: 'womens-equality',
			target: 20,
			status: GOAL_STATUS.IN_PROGRESS,
			dateStarted: '2026-06-25T21:44:57.928Z',
		};
		const mockPrefs = prefs => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: { id: 'new-pref-id', preferences: JSON.stringify(prefs) },
						loans: { totalCount: 0 },
					},
				},
			});
		};

		it('expires last year\'s unfinished goal and leaves the older expired goal as it was', async () => {
			const { setMyKivaGoal, setUserPreferenceKeys } = await import('#src/util/userPreferenceUtils');
			mockPrefs({ goals: [expired2025, inProgress2026], goalsRenewedDate: '2026-01-10T20:00:00.000Z' });
			setMyKivaGoal.mockClear();
			setUserPreferenceKeys.mockClear();

			const today = new Date('2027-01-10T20:00:00Z');
			const result = await composable.renewAnnualGoal(today);

			expect(result.expiredGoals.map(g => g.goalName)).toEqual(['goal-womens-equality-2026']);
			expect(result.showRenewedAnnualGoalToast).toBe(true);
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: inProgress2026.category,
				target: inProgress2026.target,
				dateStarted: inProgress2026.dateStarted,
				status: GOAL_STATUS.EXPIRED,
			});
			expect(setUserPreferenceKeys).toHaveBeenCalledWith(mockApollo, {
				goals: [expired2025, { ...inProgress2026, status: GOAL_STATUS.EXPIRED, loansTowardGoal: 0 }],
				goalsRenewedDate: today.toISOString(),
			});
		});

		it('writes nothing on a later visit the same year, once the goals are expired', async () => {
			const { setMyKivaGoal, setUserPreferenceKeys } = await import('#src/util/userPreferenceUtils');
			mockPrefs({
				goals: [expired2025, { ...inProgress2026, status: GOAL_STATUS.EXPIRED, loansTowardGoal: 4 }],
				goalsRenewedDate: '2027-01-10T20:00:00.000Z',
			});
			setMyKivaGoal.mockClear();
			setUserPreferenceKeys.mockClear();

			const result = await composable.renewAnnualGoal(new Date('2027-03-01T20:00:00Z'));

			expect(result).toEqual({ expiredGoals: [], showRenewedAnnualGoalToast: false });
			expect(setMyKivaGoal).not.toHaveBeenCalled();
			expect(setUserPreferenceKeys).not.toHaveBeenCalled();
		});

		it('writes nothing when preferences fail to load', async () => {
			const { setUserPreferenceKeys } = await import('#src/util/userPreferenceUtils');
			mockApollo.query = vi.fn().mockRejectedValue(new Error('network'));
			setUserPreferenceKeys.mockClear();

			const result = await composable.renewAnnualGoal(new Date('2027-01-10T20:00:00Z'));

			expect(result).toEqual({ expiredGoals: [], showRenewedAnnualGoalToast: false });
			expect(setUserPreferenceKeys).not.toHaveBeenCalled();
		});
	});

	describe('findMostRecentActiveGoal', () => {
		const goal = (goalName, status, dateStarted) => ({ goalName, status, dateStarted });

		beforeEach(() => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date(2027, 1, 1, 12));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it('ignores last year\'s goal still saved as in progress', () => {
			expect(composable.findMostRecentActiveGoal([
				goal('2025', GOAL_STATUS.EXPIRED, '2025-03-01T20:00:00.000Z'),
				goal('2026', GOAL_STATUS.IN_PROGRESS, '2026-06-25T21:44:57.928Z'),
			])).toBeUndefined();
		});

		it('picks this year\'s goal over last year\'s, whatever the order', () => {
			expect(composable.findMostRecentActiveGoal([
				goal('2026', GOAL_STATUS.IN_PROGRESS, '2026-06-25T21:44:57.928Z'),
				goal('2027', GOAL_STATUS.COMPLETED, '2027-01-05T20:00:00.000Z'),
			])?.goalName).toBe('2027');
		});

		it('picks the most recently started of this year\'s goals, as the server does', () => {
			expect(composable.findMostRecentActiveGoal([
				goal('first', GOAL_STATUS.COMPLETED, '2027-01-05T20:00:00.000Z'),
				goal('second', GOAL_STATUS.IN_PROGRESS, '2027-01-20T20:00:00.000Z'),
			])?.goalName).toBe('second');
		});

		it('counts a goal with no start date as this year\'s', () => {
			expect(composable.findMostRecentActiveGoal([
				goal('undated', GOAL_STATUS.IN_PROGRESS, undefined),
			])?.goalName).toBe('undated');
		});

		it('never picks an expired goal', () => {
			expect(composable.findMostRecentActiveGoal([
				goal('expired', GOAL_STATUS.EXPIRED, '2027-01-05T20:00:00.000Z'),
			])).toBeUndefined();
		});
	});

	it('should renew goals every year', async () => {
		mockApollo.query = vi.fn().mockResolvedValue({
			data: {
				my: {
					userPreferences: {
						id: 'new-pref-id',
						preferences: JSON.stringify({
							goals: [
								{
									goalName: 'Goal', status: GOAL_STATUS.IN_PROGRESS, dateStarted: '2025-01-01'
								},
							],
							goalsRenewedDate: '2027-01-15T00:00:00Z',
						}),
					},
					loans: { totalCount: 0 },
				},
			},
		});

		const today = new Date('2028-06-01T00:00:00Z');
		const updatedGoals = await composable.renewAnnualGoal(today);

		expect(updatedGoals.expiredGoals.length).toBe(1);
		expect(updatedGoals.showRenewedAnnualGoalToast).toBe(true);
	});

	describe('getCategories', () => {
		it('should return all goal categories with correct structure', () => {
			const categoriesLoanCount = {
				[ID_WOMENS_EQUALITY]: 5,
				[ID_REFUGEE_EQUALITY]: 3,
				[ID_CLIMATE_ACTION]: 7,
				[ID_US_ECONOMIC_EQUALITY]: 2,
				[ID_BASIC_NEEDS]: 10,
			};
			const totalLoans = 25;

			const categories = composable.getCategories(categoriesLoanCount, totalLoans);

			expect(categories).toHaveLength(6);
			expect(categories[0]).toEqual({
				id: '1',
				name: 'Women',
				description: 'Open doors for women around the world',
				eventProp: 'women',
				customImage: expect.any(String),
				loanCount: 5,
				title: 'women',
				badgeId: ID_WOMENS_EQUALITY,
			});

			expect(categories[1]).toEqual({
				id: '2',
				name: 'Choose as I go',
				description: 'Support a variety of borrowers',
				eventProp: 'help-everyone',
				customImage: expect.any(String),
				loanCount: 25,
				title: null,
				badgeId: ID_SUPPORT_ALL,
			});
		});

		it('should handle undefined categoriesLoanCount', () => {
			const categories = composable.getCategories(undefined, 15);

			expect(categories[0].loanCount).toBeUndefined();
			expect(categories[1].loanCount).toBe(15);
		});

		it('should handle null categoriesLoanCount', () => {
			const categories = composable.getCategories(null, 20);

			expect(categories[3].loanCount).toBeUndefined();
			expect(categories[1].loanCount).toBe(20);
		});
	});

	describe('getCtaHref', () => {
		beforeEach(() => {
			vi.mock('#src/composables/useBadgeData', async importOriginal => {
				const actual = await importOriginal();
				return {
					...actual,
					default: () => ({
						getLoanFindingUrl: vi.fn(categoryId => `/lend/${categoryId}`),
					}),
				};
			});
		});

		it('should generate correct href for single remaining loan', () => {
			const selectedGoalNumber = 5;
			const categoryId = ID_WOMENS_EQUALITY;
			const router = { currentRoute: { value: {} } };
			const currentLoanCount = 4; // 5 - 4 = 1 remaining

			const href = composable.getCtaHref(selectedGoalNumber, categoryId, router, currentLoanCount);
			const expectedString = 'Support 1 more woman to reach your goal';
			const expectedHref = `/lend/${categoryId}?header=${encodeURIComponent(expectedString)}`;

			expect(href).toBe(expectedHref);
		});

		it('should generate correct href for plural remaining loans', () => {
			const selectedGoalNumber = 10;
			const categoryId = ID_BASIC_NEEDS;
			const router = { currentRoute: { value: {} } };
			const currentLoanCount = 5; // 10 - 5 = 5 remaining

			const href = composable.getCtaHref(selectedGoalNumber, categoryId, router, currentLoanCount);
			const expectedString = 'Support 5 more basic needs loans to reach your goal';
			const expectedHref = `/lend/${categoryId}?header=${encodeURIComponent(expectedString)}`;

			expect(href).toBe(expectedHref);
		});

		it('should handle support all category', () => {
			const selectedGoalNumber = 10;
			const categoryId = ID_SUPPORT_ALL;
			const router = { currentRoute: { value: {} } };
			const currentLoanCount = 0; // 10 - 0 = 10 remaining

			const href = composable.getCtaHref(selectedGoalNumber, categoryId, router, currentLoanCount);
			const expectedString = 'Support 10 more borrowers to reach your goal';
			const expectedHref = `/lend/${categoryId}?header=${encodeURIComponent(expectedString)}`;

			expect(href).toBe(expectedHref);
		});

		it('should default currentLoanCount to 0 when not provided', () => {
			const selectedGoalNumber = 5;
			const categoryId = ID_WOMENS_EQUALITY;
			const router = { currentRoute: { value: {} } };

			const href = composable.getCtaHref(selectedGoalNumber, categoryId, router);
			const expectedString = 'Support 5 more women to reach your goal';
			const expectedHref = `/lend/${categoryId}?header=${encodeURIComponent(expectedString)}`;

			expect(href).toBe(expectedHref);
		});

		it('should handle undefined selectedGoalNumber', () => {
			const categoryId = ID_WOMENS_EQUALITY;
			const router = { currentRoute: { value: {} } };

			const href = composable.getCtaHref(undefined, categoryId, router, 0);
			// undefined - 0 = NaN, Math.max(0, NaN) = NaN, but display will show NaN
			// This tests the current behavior - function doesn't guard against this
			expect(href).toContain('/lend/');
		});

		it('should return href without query parameter when remaining is 0', () => {
			const selectedGoalNumber = 5;
			const categoryId = ID_WOMENS_EQUALITY;
			const router = { currentRoute: { value: {} } };
			const currentLoanCount = 5; // Equals target

			const href = composable.getCtaHref(selectedGoalNumber, categoryId, router, currentLoanCount);

			expect(href).toBe(`/lend/${categoryId}`);
		});
	});

	describe('getCategoryLoansLastYear', () => {
		it('should return progress for women equality achievement', () => {
			const tieredAchievements = [
				{ id: ID_WOMENS_EQUALITY, progressForYear: 25 },
				{ id: ID_BASIC_NEEDS, progressForYear: 15 },
				{ id: ID_CLIMATE_ACTION, progressForYear: 8 },
			];

			const progress = composable.getCategoryLoansLastYear(tieredAchievements);

			expect(progress).toBe(25);
		});

		it('should return 0 if women equality achievement not found', () => {
			const tieredAchievements = [
				{ id: ID_BASIC_NEEDS, progressForYear: 15 },
				{ id: ID_CLIMATE_ACTION, progressForYear: 8 },
			];

			const progress = composable.getCategoryLoansLastYear(tieredAchievements);

			expect(progress).toBe(0);
		});

		it('should return 0 for undefined progressForYear', () => {
			const tieredAchievements = [
				{ id: ID_WOMENS_EQUALITY },
			];

			const progress = composable.getCategoryLoansLastYear(tieredAchievements);

			expect(progress).toBe(0);
		});

		it('should handle empty array', () => {
			const progress = composable.getCategoryLoansLastYear([]);

			expect(progress).toBe(0);
		});

		it('should handle null input', () => {
			const progress = composable.getCategoryLoansLastYear(null);

			expect(progress).toBe(0);
		});
	});

	describe('getCategoriesProgressByYear', () => {
		it('should always use no-cache fetch policy', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [
							{ id: ID_WOMENS_EQUALITY, progressForYear: 10, totalProgressToAchievement: 50 }
						]
					}
				}
			});

			await composable.getCategoriesProgressByYear(2026);

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'no-cache',
				})
			);
		});

		it('should return tiered lending achievements for the specified year', async () => {
			const mockAchievements = [
				{ id: ID_WOMENS_EQUALITY, progressForYear: 10, totalProgressToAchievement: 50 },
				{ id: ID_BASIC_NEEDS, progressForYear: 5, totalProgressToAchievement: 25 }
			];

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: mockAchievements
					}
				}
			});

			const result = await composable.getCategoriesProgressByYear(2025);

			expect(result).toEqual(mockAchievements);
			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { year: 2025 },
				})
			);
		});

		it('should return null on error', async () => {
			mockApollo.query = vi.fn().mockRejectedValue(new Error('Network error'));

			const result = await composable.getCategoriesProgressByYear(2026);

			expect(result).toBeNull();
		});
	});

	describe('getCategoryLoanCountByYear', () => {
		it('should always use no-cache fetch policy', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [
							{ id: ID_WOMENS_EQUALITY, progressForYear: 12 }
						]
					}
				}
			});

			await composable.getCategoryLoanCountByYear(ID_WOMENS_EQUALITY, 2026);

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'no-cache',
				})
			);
		});

		it('should return progressForYear for the specified category', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [
							{ id: ID_WOMENS_EQUALITY, progressForYear: 15 },
							{ id: ID_BASIC_NEEDS, progressForYear: 7 }
						]
					}
				}
			});

			const result = await composable.getCategoryLoanCountByYear(ID_BASIC_NEEDS, 2026);

			expect(result).toBe(7);
		});

		it('should fetch support-all stats via apollo when category is ID_SUPPORT_ALL', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						lendingStats: {
							loanStatsByYear: {
								count: 15,
								amount: 300,
							},
						},
					},
				},
			});

			const result = await composable.getCategoryLoanCountByYear(ID_SUPPORT_ALL, 2026, 'network-only');

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { year: 2026 },
					fetchPolicy: 'network-only',
				}),
			);
			expect(result).toBe(15);
		});

		it('should return 0 if category not found', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [
							{ id: ID_WOMENS_EQUALITY, progressForYear: 15 }
						]
					}
				}
			});

			const result = await composable.getCategoryLoanCountByYear(ID_CLIMATE_ACTION, 2026);

			expect(result).toBe(0);
		});

		it('should return 0 if progressForYear is undefined', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [
							{ id: ID_WOMENS_EQUALITY }
						]
					}
				}
			});

			const result = await composable.getCategoryLoanCountByYear(ID_WOMENS_EQUALITY, 2026);

			expect(result).toBe(0);
		});

		it('should return 0 when getCategoriesProgressByYear returns null on error', async () => {
			// When getCategoriesProgressByYear fails, it returns null (handles its own error)
			// getCategoryLoanCountByYear then gets null progress, and progress?.find() returns undefined
			// which falls back to 0 via the || 0 default
			mockApollo.query = vi.fn().mockRejectedValue(new Error('Network error'));

			const result = await composable.getCategoryLoanCountByYear(ID_WOMENS_EQUALITY, 2026);

			expect(result).toBe(0);
		});
	});

	describe('getLoanStatsByYear', () => {
		it('should use cache-first fetch policy by default', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						id: 'user-123',
						lendingStats: {
							id: 'stats-123',
							loanStatsByYear: {
								count: 10,
								amount: 250,
							},
						},
					},
				},
			});

			await composable.getLoanStatsByYear(2026);

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'cache-first',
				})
			);
		});

		it('should use network-only fetch policy when specified', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						id: 'user-123',
						lendingStats: {
							id: 'stats-123',
							loanStatsByYear: {
								count: 15,
								amount: 375,
							},
						},
					},
				},
			});

			await composable.getLoanStatsByYear(2026, 'network-only');

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'network-only',
				})
			);
		});

		it('should return loan stats for the specified year', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						id: 'user-123',
						lendingStats: {
							id: 'stats-123',
							loanStatsByYear: {
								count: 12,
								amount: 300,
							},
						},
					},
				},
			});

			const result = await composable.getLoanStatsByYear(2025);

			expect(result).toEqual({ count: 12, amount: 300 });
			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { year: 2025 },
				})
			);
		});

		it('should return 0 values when loanStatsByYear is null', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						id: 'user-123',
						lendingStats: {
							id: 'stats-123',
							loanStatsByYear: null,
						},
					},
				},
			});

			const result = await composable.getLoanStatsByYear(2026);

			expect(result).toEqual({ count: 0, amount: 0 });
		});

		it('should return null on error', async () => {
			mockApollo.query = vi.fn().mockRejectedValue(new Error('Network error'));

			const result = await composable.getLoanStatsByYear(2026);

			expect(result).toBeNull();
		});
	});

	describe('fixIncorrectlyCompletedGoals', () => {
		it('never reopens an expired goal, even with the goal card hidden', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const { setMyKivaGoal } = await import('#src/util/userPreferenceUtils');
			setMyKivaGoal.mockClear();
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								hideGoalCard: true,
								goals: [{
									goalName: 'goal-womens-equality-2026',
									category: ID_WOMENS_EQUALITY,
									target: 300,
									status: GOAL_STATUS.EXPIRED,
									dateStarted: '2026-06-01T20:00:00.000Z',
								}],
							}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			try {
				const result = await composable.fixIncorrectlyCompletedGoals();

				expect(result).toEqual({ wasFixed: false });
				expect(setMyKivaGoal).not.toHaveBeenCalled();
			} finally {
				vi.useRealTimers();
			}
		});

		it('should return wasFixed: false when no current year goal exists', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-support-all-2025',
					category: ID_SUPPORT_ALL,
					target: 10,
					status: 'completed',
					dateStarted: '2025-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify(mockPrefs),
						},
						loans: { totalCount: 50 },
					},
				},
			});

			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
		});

		it('should return wasFixed: false when goal is in-progress and not hidden', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-support-all-2026',
					category: ID_SUPPORT_ALL,
					target: 10,
					status: GOAL_STATUS.IN_PROGRESS,
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify(mockPrefs),
						},
						loans: { totalCount: 50 },
					},
				},
			});

			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
		});

		it('should return wasFixed: false when support-all goal is legitimately completed', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-support-all-2026',
					category: ID_SUPPORT_ALL,
					target: 5,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							id: 'user-123',
							lendingStats: {
								id: 'stats-123',
								loanStatsByYear: {
									count: 10, // More than target of 5
									amount: 250,
								},
							},
						},
					},
				});

			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
		});

		it('should fix incorrectly completed support-all goal when yearly loan count is less than target', async () => {
			// Fixtures date their goals in 2026.
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'goal-support-all-2026',
					category: ID_SUPPORT_ALL,
					target: 10,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 }, // All-time total (was incorrectly used)
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							id: 'user-123',
							lendingStats: {
								id: 'stats-123',
								loanStatsByYear: {
									count: 3, // Only 3 loans this year, less than target of 10
									amount: 75,
								},
							},
						},
					},
				});

			setMyKivaGoal.mockClear();
			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: true });
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_SUPPORT_ALL,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-01-15T00:00:00Z',
			});
			// Verify goalProgress is populated immediately (not 0)
			expect(composable.goalProgress.value).toBe(3);
			expect(composable.userGoal.value.status).toBe(GOAL_STATUS.IN_PROGRESS);
		});

		it('should fix incorrectly completed category goal when yearly progress is less than target', async () => {
			// Fixtures date their goals in 2026.
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'goal-womens-equality-2026',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{
								id: ID_WOMENS_EQUALITY,
								progressForYear: 4, // Only 4 this year, less than target of 10
								totalProgressToAchievement: 50,
							}],
						},
					},
				});

			setMyKivaGoal.mockClear();
			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: true });
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-01-15T00:00:00Z',
			});
			// Verify goalProgress is populated immediately (not 0)
			expect(composable.goalProgress.value).toBe(4);
			expect(composable.userGoal.value.status).toBe(GOAL_STATUS.IN_PROGRESS);
		});

		it('should fix hidden in-progress goal when progress is below target', async () => {
			// Fixtures date their goals in 2026.
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				hideGoalCard: true,
				goals: [{
					goalName: 'goal-support-all-2026',
					category: ID_SUPPORT_ALL,
					target: 10,
					status: GOAL_STATUS.IN_PROGRESS,
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 50 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						my: {
							id: 'user-123',
							lendingStats: {
								id: 'stats-123',
								loanStatsByYear: {
									count: 3, // Below target of 10
									amount: 75,
								},
							},
						},
					},
				});

			setMyKivaGoal.mockClear();
			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: true });
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_SUPPORT_ALL,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-01-15T00:00:00Z',
			});
		});

		it('should return wasFixed: false when category goal is legitimately completed', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-womens-equality-2026',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{
								id: ID_WOMENS_EQUALITY,
								progressForYear: 8, // More than target of 5
								totalProgressToAchievement: 50,
							}],
						},
					},
				});

			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
		});

		it('should not fix goals from years before the current goal year', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-support-all-2025',
					category: ID_SUPPORT_ALL,
					target: 10,
					status: 'completed',
					dateStarted: '2025-01-15T00:00:00Z', // 2025 is before the current goal year
				}],
			};

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify(mockPrefs),
						},
						loans: { totalCount: 50 },
					},
				},
			});

			const result = await composable.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
		});

		// eslint-disable-next-line max-len
		it('should not revert a legitimately completed category goal when fresh progress compensates for stale data', async () => {
			const mockPrefs = {
				goals: [{
					goalName: 'goal-womens-equality-2026',
					category: ID_WOMENS_EQUALITY,
					target: 5,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			// Achievement service returns stale progress (4 instead of actual 5)
			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{
								id: ID_WOMENS_EQUALITY,
								progressForYear: 4, // Stale: missing 1 recent loan
								totalProgressToAchievement: 50,
							}],
						},
					},
				});

			// Fresh progress data: loan 5 is not yet indexed by achievement service
			const freshProgressLoans = [{
				id: 5,
				gender: 'female',
				geocode: { country: { isoCode: 'KE' } },
				themes: [],
				tags: [],
				sector: { id: 1 },
			}];
			const tieredAchievements = [{
				id: ID_WOMENS_EQUALITY,
				loanPurchases: [], // Loan 5 not yet known
			}];
			const transactions = [
				{ loan: { id: 5 }, effectiveTime: '2026-02-15T00:00:00Z', createTime: '2026-02-15T00:00:00Z' },
			];

			const result = await composable.fixIncorrectlyCompletedGoals({
				freshProgressLoans,
				tieredAchievements,
				transactions,
			});

			// With fresh adjustment: 4 + 1 = 5 >= target of 5, so goal is legitimately complete
			expect(result).toEqual({ wasFixed: false });
		});

		it('should still fix incorrectly completed goal when fresh progress is not enough to meet target', async () => {
			// Fixtures date their goals in 2026.
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-06-15T12:00:00'));
			const {
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils');

			const mockPrefs = {
				goals: [{
					goalName: 'goal-womens-equality-2026',
					category: ID_WOMENS_EQUALITY,
					target: 10,
					status: 'completed',
					dateStarted: '2026-01-15T00:00:00Z',
				}],
			};

			// Achievement service returns 3, fresh progress adds 1 = 4, still below target of 10
			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-123',
								preferences: JSON.stringify(mockPrefs),
							},
							loans: { totalCount: 100 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [{
								id: ID_WOMENS_EQUALITY,
								progressForYear: 3,
								totalProgressToAchievement: 50,
							}],
						},
					},
				});

			const freshProgressLoans = [{
				id: 5,
				gender: 'female',
				geocode: { country: { isoCode: 'KE' } },
				themes: [],
				tags: [],
				sector: { id: 1 },
			}];
			const tieredAchievements = [{
				id: ID_WOMENS_EQUALITY,
				loanPurchases: [],
			}];
			const transactions = [
				{ loan: { id: 5 }, effectiveTime: '2026-02-15T00:00:00Z', createTime: '2026-02-15T00:00:00Z' },
			];

			setMyKivaGoal.mockClear();
			const result = await composable.fixIncorrectlyCompletedGoals({
				freshProgressLoans,
				tieredAchievements,
				transactions,
			});

			// Even with adjustment: 3 + 1 = 4 < target of 10, so goal is incorrectly completed
			expect(result).toEqual({ wasFixed: true });
			expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-01-15T00:00:00Z',
			});
		});
	});

	describe('setHideGoalCardPreference', () => {
		it('should set hideGoalCard preference to true', async () => {
			const {
				setUserPreference,
			} = await import('#src/util/userPreferenceUtils');

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'hide-goal-id',
							preferences: JSON.stringify({}),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			setUserPreference.mockClear();
			await composable.setHideGoalCardPreference(true);

			expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'hideGoalCard', true);
		});

		it('should write without reloading preferences first', async () => {
			mockApollo.query = vi.fn();

			await composable.setHideGoalCardPreference(true);

			expect(mockApollo.query).not.toHaveBeenCalled();
		});
	});

	describe('loadPreferences', () => {
		it('should load preferences with default cache-first fetch policy', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({ hideGoalCard: true }),
						},
						loans: { totalCount: 5 },
					},
				},
			});

			const result = await composable.loadPreferences();

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'cache-first',
				})
			);
			expect(result).toEqual({ hideGoalCard: true });
		});

		it('should load preferences with network-only fetch policy when specified', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({ hideGoalCard: false }),
						},
						loans: { totalCount: 10 },
					},
				},
			});

			const result = await composable.loadPreferences('network-only');

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					fetchPolicy: 'network-only',
				})
			);
			expect(result).toEqual({ hideGoalCard: false });
		});

		it('should update userPreferences ref with loaded data', async () => {
			const mockPrefsData = {
				id: 'pref-456',
				preferences: JSON.stringify({ goals: [] }),
			};

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: mockPrefsData,
						loans: { totalCount: 3 },
					},
				},
			});

			await composable.loadPreferences();

			expect(composable.userPreferences.value).toEqual(mockPrefsData);
		});

		it('should return empty object when preferences are null', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: null,
						loans: { totalCount: 0 },
					},
				},
			});

			const result = await composable.loadPreferences();

			expect(result).toEqual({});
		});

		it('should return null on error', async () => {
			mockApollo.query = vi.fn().mockRejectedValue(new Error('Network error'));

			const result = await composable.loadPreferences();

			expect(result).toBeNull();
		});
	});

	describe('hideGoalCard', () => {
		it('should return hideGoalCard preference value', async () => {
			const mockPrefs = {
				hideGoalCard: true,
			};

			mockApollo.query = vi.fn().mockResolvedValueOnce({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify(mockPrefs),
						},
						loans: { totalCount: 0 },
					},
				},
			}).mockResolvedValueOnce({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [],
					},
				},
			});

			await composable.loadGoalData();
			const hideCard = await composable.hideGoalCard.value;

			expect(hideCard).toBe(true);
		});

		it('should return false if preferences are empty', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({}),
						},
						loans: { totalCount: 0 },
					},
				},
			}).mockResolvedValueOnce({
				data: {
					userAchievementProgress: {
						tieredLendingAchievements: [],
					},
				},
			});

			await composable.loadGoalData();
			const hideCard = await composable.hideGoalCard.value;

			expect(hideCard).toBe(false);
		});
	});

	describe('goalProgressPercentage computed', () => {
		it('should return 0 when userGoal is null', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: null,
						loans: { totalCount: 0 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [],
					},
				},
			});

			await composable.loadGoalData();
			expect(composable.goalProgressPercentage.value).toBe(0);
		});

		it('should return 0 when target is 0', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 0,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 5 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 5,
						}],
					},
				},
			});

			await composable.loadGoalData();
			expect(composable.goalProgressPercentage.value).toBe(0);
		});

		it('should return 0 when target is NaN', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 'invalid',
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 5 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 5,
						}],
					},
				},
			});

			await composable.loadGoalData();
			expect(composable.goalProgressPercentage.value).toBe(0);
		});

		it('should return 0 when goalProgress is 0', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 10,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 0 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 0,
						}],
					},
				},
			});

			await composable.loadGoalData();
			expect(composable.goalProgressPercentage.value).toBe(0);
		});

		it('should calculate correct percentage for partial progress', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 10,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 5 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 5,
							progressForYear: 5,
						}],
					},
				},
			});

			await composable.loadGoalData();
			// 5/10 * 100 = 50%
			expect(composable.goalProgressPercentage.value).toBe(50);
		});

		it('should round percentage to nearest integer', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 3,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 2 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 2,
							progressForYear: 2,
						}],
					},
				},
			});

			await composable.loadGoalData();
			// 2/3 * 100 = 66.666... rounded to 67%
			expect(composable.goalProgressPercentage.value).toBe(67);
		});

		it('should cap percentage at COMPLETED_GOAL_THRESHOLD (100) when exceeding target', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 10,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 15 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 15,
							progressForYear: 15,
						}],
					},
				},
			});

			await composable.loadGoalData();
			// 15/10 * 100 = 150%, but capped at 100
			expect(composable.goalProgressPercentage.value).toBe(100);
		});

		it('should return 100 when progress exactly equals target', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-123',
							preferences: JSON.stringify({
								goals: [{
									goalName: 'Goal 2026',
									category: ID_WOMENS_EQUALITY,
									target: 10,
									status: GOAL_STATUS.IN_PROGRESS,
									loanTotalAtStart: 0,
								}],
							}),
						},
						loans: { totalCount: 10 },
					},
					userAchievementProgress: {
						tieredLendingAchievements: [{
							id: ID_WOMENS_EQUALITY,
							totalProgressToAchievement: 10,
							progressForYear: 10,
						}],
					},
				},
			});

			await composable.loadGoalData();
			expect(composable.goalProgressPercentage.value).toBe(100);
		});
	});

	describe('getSupportAllLoanCountByYear', () => {
		it('should return loan count for ID_SUPPORT_ALL category', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						lendingStats: {
							loanStatsByYear: {
								count: 18,
								amount: 360,
							},
						},
					},
				},
			});

			const result = await composable.getSupportAllLoanCountByYear(2026, 'network-only');

			expect(mockApollo.query).toHaveBeenCalledWith(
				expect.objectContaining({
					variables: { year: 2026 },
					fetchPolicy: 'network-only',
				}),
			);
			expect(result).toBe(18);
		});

		it('should return 0 when loanStatsByYear is null', async () => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						lendingStats: {
							loanStatsByYear: null,
						},
					},
				},
			});

			const result = await composable.getSupportAllLoanCountByYear(2026);

			expect(result).toBe(0);
		});

		it('should return null on error', async () => {
			mockApollo.query = vi.fn().mockRejectedValue(new Error('Network error'));

			const result = await composable.getSupportAllLoanCountByYear(2026);

			expect(result).toBeNull();
		});
	});

	describe('calculateGoalFreshProgressAdjustments', () => {
		// Helper to create a loan with properties that match getJourneysByLoan
		const makeLoan = (id, overrides = {}) => ({
			id,
			gender: 'female',
			geocode: { country: { isoCode: 'KE' } },
			themes: [],
			tags: [],
			sector: { id: 1 },
			...overrides,
		});

		// Helper to create tiered achievements with loanPurchases
		const makeAchievements = (knownLoanIds = []) => [{
			id: ID_WOMENS_EQUALITY,
			loanPurchases: knownLoanIds.map(id => ({ loan: { id } })),
		}];

		// Helper to create transactions with loan id and date
		const makeTransaction = (loanId, date) => ({
			loan: { id: loanId },
			effectiveTime: date,
			createTime: date,
		});

		it('should include loans with matching year in yearSpecific adjustments', () => {
			const loans = [makeLoan(1), makeLoan(2)];
			const achievements = makeAchievements([]); // none known
			const transactions = [
				makeTransaction(1, '2026-03-15T00:00:00Z'),
				makeTransaction(2, '2026-06-01T00:00:00Z'),
			];

			const result = composable.calculateGoalFreshProgressAdjustments(loans, achievements, 2026, transactions);

			expect(result.allTime[ID_WOMENS_EQUALITY]).toBe(2);
			expect(result.yearSpecific[ID_WOMENS_EQUALITY]).toBe(2);
		});

		it('should exclude loans with unknown purchase year from yearSpecific adjustments', () => {
			const loans = [makeLoan(1), makeLoan(2)];
			const achievements = makeAchievements([]); // none known
			// Only loan 1 has a transaction; loan 2 has no transaction data
			const transactions = [
				makeTransaction(1, '2026-03-15T00:00:00Z'),
			];

			const result = composable.calculateGoalFreshProgressAdjustments(loans, achievements, 2026, transactions);

			// All-time should count both loans
			expect(result.allTime[ID_WOMENS_EQUALITY]).toBe(2);
			// Year-specific should only count loan 1 (loan 2 has unknown year)
			expect(result.yearSpecific[ID_WOMENS_EQUALITY]).toBe(1);
		});

		it('should exclude loans from a different year from yearSpecific adjustments', () => {
			const loans = [makeLoan(1), makeLoan(2)];
			const achievements = makeAchievements([]);
			const transactions = [
				makeTransaction(1, '2026-03-15T00:00:00Z'),
				makeTransaction(2, '2025-11-20T00:00:00Z'), // previous year
			];

			const result = composable.calculateGoalFreshProgressAdjustments(loans, achievements, 2026, transactions);

			expect(result.allTime[ID_WOMENS_EQUALITY]).toBe(2);
			expect(result.yearSpecific[ID_WOMENS_EQUALITY]).toBe(1);
		});

		it('should return empty yearSpecific when no transactions provided', () => {
			const loans = [makeLoan(1)];
			const achievements = makeAchievements([]);

			const result = composable.calculateGoalFreshProgressAdjustments(loans, achievements, 2026, []);

			expect(result.allTime[ID_WOMENS_EQUALITY]).toBe(1);
			expect(result.yearSpecific[ID_WOMENS_EQUALITY]).toBeUndefined();
		});

		it('should not count loans already known by achievement service', () => {
			const loans = [makeLoan(1), makeLoan(2)];
			const achievements = makeAchievements([1]); // loan 1 already known
			const transactions = [
				makeTransaction(1, '2026-03-15T00:00:00Z'),
				makeTransaction(2, '2026-06-01T00:00:00Z'),
			];

			const result = composable.calculateGoalFreshProgressAdjustments(loans, achievements, 2026, transactions);

			// Only loan 2 is missing from achievement service
			expect(result.allTime[ID_WOMENS_EQUALITY]).toBe(1);
			expect(result.yearSpecific[ID_WOMENS_EQUALITY]).toBe(1);
		});

		it('should return empty adjustments when loans array is empty', () => {
			const achievements = makeAchievements([]);
			const transactions = [];

			const result = composable.calculateGoalFreshProgressAdjustments([], achievements, 2026, transactions);

			expect(result.allTime).toEqual({});
			expect(result.yearSpecific).toEqual({});
		});
	});

	describe('applyFreshProgressToGoalData', () => {
		const makeProgress = (id, allTime, yearly) => ({
			id,
			totalProgressToAchievement: allTime,
			progressForYear: yearly,
		});

		it('should apply both allTime and yearSpecific adjustments', () => {
			const progress = [makeProgress(ID_WOMENS_EQUALITY, 10, 5)];
			const adjustments = {
				allTime: { [ID_WOMENS_EQUALITY]: 2 },
				yearSpecific: { [ID_WOMENS_EQUALITY]: 1 },
			};

			const result = composable.applyFreshProgressToGoalData(progress, adjustments);

			expect(result[0].totalProgressToAchievement).toBe(12);
			expect(result[0].progressForYear).toBe(6);
		});

		it('should apply allTime adjustment without yearSpecific when yearSpecific is empty', () => {
			const progress = [makeProgress(ID_WOMENS_EQUALITY, 10, 5)];
			const adjustments = {
				allTime: { [ID_WOMENS_EQUALITY]: 2 },
				yearSpecific: {},
			};

			const result = composable.applyFreshProgressToGoalData(progress, adjustments);

			expect(result[0].totalProgressToAchievement).toBe(12);
			expect(result[0].progressForYear).toBe(5); // unchanged
		});

		it('should not modify progress for categories without adjustments', () => {
			const progress = [
				makeProgress(ID_WOMENS_EQUALITY, 10, 5),
				makeProgress(ID_CLIMATE_ACTION, 3, 2),
			];
			const adjustments = {
				allTime: { [ID_WOMENS_EQUALITY]: 1 },
				yearSpecific: { [ID_WOMENS_EQUALITY]: 1 },
			};

			const result = composable.applyFreshProgressToGoalData(progress, adjustments);

			expect(result[1].totalProgressToAchievement).toBe(3);
			expect(result[1].progressForYear).toBe(2);
		});
	});

	describe('getRecommendedLoans', () => {
		let mockRunLoansQuery;

		beforeEach(async () => {
			// Get the mock function from the mocked module
			const dataUtils = await import('#src/util/loanSearch/dataUtils');
			mockRunLoansQuery = dataUtils.runLoansQuery;
			mockRunLoansQuery.mockClear();
		});

		it('should return recommended loans for women category', async () => {
			const mockLoans = [
				{ id: 1, name: 'Loan 1', gender: 'female' },
				{ id: 2, name: 'Loan 2', gender: 'female' },
			];

			mockRunLoansQuery.mockResolvedValueOnce({
				loans: mockLoans,
				totalCount: 2,
			});

			const result = await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			expect(result).toEqual(mockLoans);
		});

		it('should call runLoansQuery with correct filter for women category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				gender: ['female'],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should return recommended loans for climate action category', async () => {
			const mockLoans = [
				{ id: 10, name: 'Climate Loan 1', tagId: 8 },
				{ id: 11, name: 'Climate Loan 2', tagId: 9 },
				{ id: 12, name: 'Climate Loan 3', tagId: 8 },
			];

			mockRunLoansQuery.mockResolvedValueOnce({
				loans: mockLoans,
				totalCount: 3,
			});

			const result = await composable.getRecommendedLoans(ID_CLIMATE_ACTION);

			expect(result).toEqual(mockLoans);
		});

		it('should call runLoansQuery with correct filter for climate category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_CLIMATE_ACTION);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				tagId: [8, 9],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should return recommended loans for basic needs category', async () => {
			const mockLoans = [
				{ id: 20, name: 'Basic Needs Loan 1', sectorId: 6 },
				{ id: 21, name: 'Basic Needs Loan 2', sectorId: 10 },
			];

			mockRunLoansQuery.mockResolvedValueOnce({
				loans: mockLoans,
				totalCount: 2,
			});

			const result = await composable.getRecommendedLoans(ID_BASIC_NEEDS);

			expect(result).toEqual(mockLoans);
		});

		it('should call runLoansQuery with correct filter for basic needs category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_BASIC_NEEDS);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				sectorId: [6, 10, 20, 21],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should return recommended loans for refugees category', async () => {
			const mockLoans = [
				{ id: 30, name: 'Refugee Loan 1', themeId: 28 },
			];

			mockRunLoansQuery.mockResolvedValueOnce({
				loans: mockLoans,
				totalCount: 1,
			});

			const result = await composable.getRecommendedLoans(ID_REFUGEE_EQUALITY);

			expect(result).toEqual(mockLoans);
		});

		it('should call runLoansQuery with correct filter for refugees category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_REFUGEE_EQUALITY);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				themeId: [28],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should return recommended loans for US entrepreneurs category', async () => {
			const mockLoans = [
				{ id: 40, name: 'US Entrepreneur Loan 1', countryIsoCode: 'US' },
				{ id: 41, name: 'US Entrepreneur Loan 2', countryIsoCode: 'PR' },
			];

			mockRunLoansQuery.mockResolvedValueOnce({
				loans: mockLoans,
				totalCount: 2,
			});

			const result = await composable.getRecommendedLoans(ID_US_ECONOMIC_EQUALITY);

			expect(result).toEqual(mockLoans);
		});

		it('should call runLoansQuery with correct filter for US entrepreneurs category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_US_ECONOMIC_EQUALITY);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				countryIsoCode: ['PR', 'US'],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should return empty array when no loans are found', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			const result = await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			expect(result).toEqual([]);
		});

		it('should return empty array when result is null', async () => {
			mockRunLoansQuery.mockResolvedValueOnce(null);

			const result = await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			expect(result).toEqual([]);
		});

		it('should include amountLeft, pageLimit, and sortBy in filter', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			const filterArg = mockRunLoansQuery.mock.calls[0][1];
			expect(filterArg).toHaveProperty('amountLeft', { range: { gte: 100 } });
			expect(filterArg).toHaveProperty('pageLimit', 4);
			expect(filterArg).toHaveProperty('sortBy', 'personalized');
		});

		it('should merge category-specific filter with common filters', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_CLIMATE_ACTION);

			const filterArg = mockRunLoansQuery.mock.calls[0][1];
			expect(filterArg).toEqual({
				tagId: [8, 9],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			});
		});

		it('should handle query errors gracefully', async () => {
			const error = new Error('Query failed');
			mockRunLoansQuery.mockRejectedValueOnce(error);

			await expect(composable.getRecommendedLoans(ID_WOMENS_EQUALITY)).rejects.toThrow('Query failed');
		});

		it('should return different results for different categories', async () => {
			const womenLoans = [{ id: 1, gender: 'female' }];
			const climateLoans = [{ id: 2, tagId: 8 }];

			mockRunLoansQuery
				.mockResolvedValueOnce({ loans: womenLoans, totalCount: 1 })
				.mockResolvedValueOnce({ loans: climateLoans, totalCount: 1 });

			const womensResult = await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);
			const climateResult = await composable.getRecommendedLoans(ID_CLIMATE_ACTION);

			expect(womensResult).toEqual(womenLoans);
			expect(climateResult).toEqual(climateLoans);
			expect(mockRunLoansQuery).toHaveBeenCalledTimes(2);
		});

		it('should pass apollo client as first argument', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);

			expect(mockRunLoansQuery.mock.calls[0][0]).toBe(mockApollo);
		});

		it('should handle multiple sequential calls with different categories', async () => {
			mockRunLoansQuery
				.mockResolvedValueOnce({ loans: [{ id: 1 }], totalCount: 1 })
				.mockResolvedValueOnce({ loans: [{ id: 2 }], totalCount: 1 })
				.mockResolvedValueOnce({ loans: [{ id: 3 }], totalCount: 1 });

			await composable.getRecommendedLoans(ID_WOMENS_EQUALITY);
			await composable.getRecommendedLoans(ID_CLIMATE_ACTION);
			await composable.getRecommendedLoans(ID_BASIC_NEEDS);

			expect(mockRunLoansQuery).toHaveBeenCalledTimes(3);
			expect(mockRunLoansQuery.mock.calls[0][1]).toHaveProperty('gender');
			expect(mockRunLoansQuery.mock.calls[1][1]).toHaveProperty('tagId');
			expect(mockRunLoansQuery.mock.calls[2][1]).toHaveProperty('sectorId');
		});

		it('should call runLoansQuery with only common filters for support_all category', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_SUPPORT_ALL);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should merge loanIds.none when filteredLoanIds is non-empty', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });
			const filteredLoanIds = [101, 202, 303];

			await composable.getRecommendedLoans(ID_WOMENS_EQUALITY, filteredLoanIds);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				gender: ['female'],
				loanIds: { none: filteredLoanIds },
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should not add loanIds filter when filteredLoanIds is empty', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [], totalCount: 0 });

			await composable.getRecommendedLoans(ID_CLIMATE_ACTION, []);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				tagId: [8, 9],
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
		});

		it('should combine support_all filters with loanIds.none when excluding loans', async () => {
			mockRunLoansQuery.mockResolvedValueOnce({ loans: [{ id: 999 }], totalCount: 1 });
			const filteredLoanIds = [1, 2];

			const result = await composable.getRecommendedLoans(ID_SUPPORT_ALL, filteredLoanIds);

			expect(mockRunLoansQuery).toHaveBeenCalledWith(mockApollo, {
				loanIds: { none: filteredLoanIds },
				amountLeft: { range: { gte: 100 } },
				pageLimit: 4,
				sortBy: 'personalized',
			}, 'web:goal-recommended-loan');
			expect(result).toEqual([{ id: 999 }]);
		});
	});

	describe('viewedGoalComplete flag', () => {
		// `setViewedGoalCompletePreference` internally calls `loadPreferences('network-only')`
		// before writing, so the apollo mock must return the same response on every call —
		// not just once — or the function's own load will hit an empty mock and treat prefs
		// as cleared.
		const loadPrefsOnce = async prefsObject => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-vgc',
							preferences: JSON.stringify(prefsObject),
						},
						loans: { totalCount: 0 },
					},
				},
			});
			await composable.loadPreferences('network-only');
		};

		it('hasViewedCompletedGoalForYear returns false when key missing', async () => {
			await loadPrefsOnce({ goals: [] });
			expect(composable.hasViewedCompletedGoalForYear(CURRENT_YEAR)).toBe(false);
		});

		it('hasViewedCompletedGoalForYear returns true when year flag is set', async () => {
			await loadPrefsOnce({ viewedGoalComplete: { [CURRENT_YEAR]: true } });
			expect(composable.hasViewedCompletedGoalForYear(CURRENT_YEAR)).toBe(true);
		});

		it('hasViewedCompletedGoalForYear is year-keyed (no cross-year leakage)', async () => {
			await loadPrefsOnce({ viewedGoalComplete: { [CURRENT_YEAR - 1]: true } });
			expect(composable.hasViewedCompletedGoalForYear(CURRENT_YEAR - 1)).toBe(true);
			expect(composable.hasViewedCompletedGoalForYear(CURRENT_YEAR)).toBe(false);
		});

		it('setViewedGoalCompletePreference persists a year-keyed flag', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({ goals: [], hideGoalCard: false });
			await composable.setViewedGoalCompletePreference(CURRENT_YEAR);

			expect(setUserPreference).toHaveBeenCalledTimes(1);
			const [, key, value] = setUserPreference.mock.calls[0];
			expect({ [key]: value }).toEqual({
				viewedGoalComplete: { [CURRENT_YEAR]: true },
			});
		});

		it('setViewedGoalCompletePreference merges with existing year entries', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({
				viewedGoalComplete: { [CURRENT_YEAR - 1]: true },
			});
			await composable.setViewedGoalCompletePreference(CURRENT_YEAR);

			expect(setUserPreference).toHaveBeenCalledTimes(1);
			const [, key, value] = setUserPreference.mock.calls[0];
			expect({ [key]: value }).toEqual({
				viewedGoalComplete: {
					[CURRENT_YEAR - 1]: true,
					[CURRENT_YEAR]: true,
				},
			});
		});

		it('setViewedGoalCompletePreference is idempotent — no write when year already set', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({ viewedGoalComplete: { [CURRENT_YEAR]: true } });
			await composable.setViewedGoalCompletePreference(CURRENT_YEAR);

			expect(setUserPreference).not.toHaveBeenCalled();
		});

		it('setViewedGoalCompletePreference is a no-op when called with a falsy year', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await composable.setViewedGoalCompletePreference(0);

			expect(setUserPreference).not.toHaveBeenCalled();
		});
	});

	describe('goalFeedbackSubmitted flag', () => {
		// `setGoalFeedbackSubmittedPreference` internally calls `loadPreferences('network-only')`
		// before writing, so the apollo mock must return the same response on every call —
		// not just once — or the function's own load will hit an empty mock and treat prefs
		// as cleared.
		const loadPrefsOnce = async prefsObject => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-gfs',
							preferences: JSON.stringify(prefsObject),
						},
						loans: { totalCount: 0 },
					},
				},
			});
			await composable.loadPreferences('network-only');
		};

		it('hasSubmittedGoalFeedbackForYear returns false when key missing', async () => {
			await loadPrefsOnce({ goals: [] });
			expect(composable.hasSubmittedGoalFeedbackForYear(CURRENT_YEAR)).toBe(false);
		});

		it('hasSubmittedGoalFeedbackForYear returns true when year flag is set', async () => {
			await loadPrefsOnce({ goalFeedbackSubmitted: { [CURRENT_YEAR]: true } });
			expect(composable.hasSubmittedGoalFeedbackForYear(CURRENT_YEAR)).toBe(true);
		});

		it('hasSubmittedGoalFeedbackForYear is year-keyed (no cross-year leakage)', async () => {
			await loadPrefsOnce({ goalFeedbackSubmitted: { [CURRENT_YEAR - 1]: true } });
			expect(composable.hasSubmittedGoalFeedbackForYear(CURRENT_YEAR - 1)).toBe(true);
			expect(composable.hasSubmittedGoalFeedbackForYear(CURRENT_YEAR)).toBe(false);
		});

		it('setGoalFeedbackSubmittedPreference persists a year-keyed flag', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({ goals: [], hideGoalCard: false });
			await composable.setGoalFeedbackSubmittedPreference(CURRENT_YEAR);

			expect(setUserPreference).toHaveBeenCalledTimes(1);
			const [, key, value] = setUserPreference.mock.calls[0];
			expect({ [key]: value }).toEqual({
				goalFeedbackSubmitted: { [CURRENT_YEAR]: true },
			});
		});

		it('setGoalFeedbackSubmittedPreference merges with existing year entries', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({
				goalFeedbackSubmitted: { [CURRENT_YEAR - 1]: true },
			});
			await composable.setGoalFeedbackSubmittedPreference(CURRENT_YEAR);

			expect(setUserPreference).toHaveBeenCalledTimes(1);
			const [, key, value] = setUserPreference.mock.calls[0];
			expect({ [key]: value }).toEqual({
				goalFeedbackSubmitted: {
					[CURRENT_YEAR - 1]: true,
					[CURRENT_YEAR]: true,
				},
			});
		});

		it('setGoalFeedbackSubmittedPreference is idempotent — no write when year already set', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await loadPrefsOnce({ goalFeedbackSubmitted: { [CURRENT_YEAR]: true } });
			await composable.setGoalFeedbackSubmittedPreference(CURRENT_YEAR);

			expect(setUserPreference).not.toHaveBeenCalled();
		});

		it('setGoalFeedbackSubmittedPreference is a no-op when called with a falsy year', async () => {
			const { setUserPreference } = await import('#src/util/userPreferenceUtils');
			setUserPreference.mockClear();

			await composable.setGoalFeedbackSubmittedPreference(0);

			expect(setUserPreference).not.toHaveBeenCalled();
		});
	});

	describe('completedGoalsHistory', () => {
		// Lock the clock to make year math deterministic — the composable reads
		// new Date().getFullYear() at compute time, so any drift between
		// build-time and run-time captures would break the assertions.
		beforeEach(() => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		const loadPrefsWithGoals = async goals => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-history',
							preferences: JSON.stringify({ goals }),
						},
						loans: { totalCount: 0 },
					},
				},
			});
			await composable.loadPreferences('network-only');
		};

		it('returns an empty array when no goals exist', async () => {
			await loadPrefsWithGoals([]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		it('excludes in-progress goals', async () => {
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.IN_PROGRESS, dateStarted: '2025-06-15', target: 5 },
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		it('excludes expired goals with loansTowardGoal explicitly set to 0', async () => {
			await loadPrefsWithGoals([
				{
					status: GOAL_STATUS.EXPIRED, dateStarted: '2024-06-15', target: 4, loansTowardGoal: 0
				},
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		it('excludes the current-year completed goal (still surfaced via userGoal)', async () => {
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.COMPLETED, dateStarted: '2026-02-15', target: 8 },
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		it('includes prior-year completed goals', async () => {
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.COMPLETED, dateStarted: '2025-06-10', target: 6 },
			]);
			expect(composable.completedGoalsHistory.value).toHaveLength(1);
			expect(composable.completedGoalsHistory.value[0].target).toBe(6);
		});

		it('includes last year\'s goal once the year turns over, on a worker loaded before it did', async () => {
			// The module loaded under the real clock; only a compute-time year sees that year as past.
			vi.setSystemTime(new Date(`${CURRENT_YEAR + 1}-01-01T12:00:00Z`));
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.COMPLETED, dateStarted: `${CURRENT_YEAR}-06-10`, target: 6 },
			]);
			expect(composable.completedGoalsHistory.value).toHaveLength(1);
		});

		it('sorts prior-year completed goals newest year first', async () => {
			// Use mid-year dates so timezone offsets can't bump the year boundary.
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.COMPLETED, dateStarted: '2023-06-15', target: 3 },
				{ status: GOAL_STATUS.COMPLETED, dateStarted: '2025-06-15', target: 10 },
				{ status: GOAL_STATUS.COMPLETED, dateStarted: '2024-06-15', target: 7 },
			]);
			const years = composable.completedGoalsHistory.value.map(
				g => new Date(g.dateStarted).getFullYear(),
			);
			expect(years).toEqual([2025, 2024, 2023]);
		});

		it('excludes completed goals without dateStarted (defensive)', async () => {
			await loadPrefsWithGoals([
				{ status: GOAL_STATUS.COMPLETED, target: 5 },
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		// Incomplete prior-year goals with progress > 0 also appear in the
		// history row; 0-progress goals stay hidden.
		it('includes prior-year EXPIRED goals where loansTowardGoal > 0', async () => {
			await loadPrefsWithGoals([
				{
					status: GOAL_STATUS.EXPIRED,
					dateStarted: '2025-06-15',
					category: 'womens-equality',
					target: 5,
					loansTowardGoal: 3,
				},
			]);
			expect(composable.completedGoalsHistory.value).toHaveLength(1);
			expect(composable.completedGoalsHistory.value[0].loansTowardGoal).toBe(3);
		});

		it('excludes prior-year EXPIRED goals where loansTowardGoal is 0', async () => {
			await loadPrefsWithGoals([
				{
					status: GOAL_STATUS.EXPIRED,
					dateStarted: '2025-06-15',
					category: 'womens-equality',
					target: 5,
					loansTowardGoal: 0,
				},
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});

		it('excludes prior-year EXPIRED goals with zero progress', async () => {
			await loadPrefsWithGoals([
				{
					status: GOAL_STATUS.EXPIRED,
					dateStarted: '2025-06-15',
					category: 'womens-equality',
					target: 5,
					loansTowardGoal: 0,
				},
			]);
			expect(composable.completedGoalsHistory.value).toEqual([]);
		});
	});

	describe('getGoalSummary', () => {
		it('defaults to most recent active goal when goalName is omitted', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-15T00:00:00Z'));

			const expiredOld = {
				goalName: 'goal-basic-needs-2025',
				category: ID_BASIC_NEEDS,
				target: 5,
				status: GOAL_STATUS.EXPIRED,
				dateStarted: '2025-01-01T00:00:00.000Z',
			};
			const activeCurrent = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [expiredOld, activeCurrent] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 4 },
							],
						},
					},
				});

			const summary = await composable.getGoalSummary();

			expect(summary).toEqual({
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				dateStarted: '2026-02-01T00:00:00.000Z',
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				count: 4,
				borrowerCount: 4,
				amount: null,
				percent: 40,
			});

			vi.useRealTimers();
		});

		it('returns badge-journey summary from userAchievementProgress', async () => {
			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 4 },
							],
						},
					},
				});

			const summary = await composable.getGoalSummary('goal-womens-equality-2026');

			expect(summary).toEqual({
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				dateStarted: '2026-02-01T00:00:00.000Z',
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				count: 4,
				borrowerCount: 4,
				amount: null,
				percent: 40,
			});
		});

		it('returns null when the named goal does not exist in preferences', async () => {
			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn().mockResolvedValueOnce({
				data: {
					my: {
						userPreferences: {
							id: 'pref-1',
							preferences: JSON.stringify({ goals: [goal] }),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const summary = await composable.getGoalSummary('goal-does-not-exist');

			expect(summary).toBeNull();
			expect(mockApollo.query).toHaveBeenCalledTimes(1); // no achievement fetch
		});

		it('returns percent=0 when target is 0 (no divide-by-zero)', async () => {
			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 0,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 4 },
							],
						},
					},
				});

			const summary = await composable.getGoalSummary('goal-womens-equality-2026');

			expect(summary.percent).toBe(0);
			expect(summary.count).toBe(4);
		});

		it('skips the yearly progress request when the caller counts the loans itself', async () => {
			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-1',
							preferences: JSON.stringify({ goals: [goal] }),
						},
						loans: { totalCount: 0 },
					},
				},
			});

			const summary = await composable.getGoalSummary('goal-womens-equality-2026', { withProgress: false });

			expect(summary.category).toBe(ID_WOMENS_EQUALITY);
			expect(mockApollo.query).toHaveBeenCalledTimes(1);
		});

		it('sets borrowerCount to progressForYear and queries by year only (no loan records)', async () => {
			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: {
						userAchievementProgress: {
							tieredLendingAchievements: [
								{ id: ID_WOMENS_EQUALITY, progressForYear: 7 },
							],
						},
					},
				});

			const summary = await composable.getGoalSummary('goal-womens-equality-2026');

			// borrowers are counted as loans, so both mirror progressForYear
			expect(summary.count).toBe(7);
			expect(summary.borrowerCount).toBe(7);
			// no loan-record fetch: the achievement query is keyed on year only
			expect(mockApollo.query).toHaveBeenCalledTimes(2);
			expect(mockApollo.query.mock.calls[1][0].variables).toEqual({ year: 2026 });
		});

		it('routes support-all through the my.goalSummary monolith endpoint', async () => {
			const goal = {
				goalName: 'goal-support-all-2026',
				category: ID_SUPPORT_ALL,
				target: 198,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-07-09T14:35:35.691Z',
			};
			const monolithSummary = {
				goalName: 'goal-support-all-2026',
				category: ID_SUPPORT_ALL,
				dateStarted: '2026-07-09T14:35:35.691Z',
				target: 198,
				status: GOAL_STATUS.IN_PROGRESS,
				count: 42,
				borrowerCount: 57,
				amount: 1050,
				percent: 21,
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockResolvedValueOnce({
					data: { my: { id: 1, goalSummary: monolithSummary } },
				});

			const summary = await composable.getGoalSummary('goal-support-all-2026');

			// returns the monolith payload verbatim, and does not hit achievements-service
			expect(summary).toEqual(monolithSummary);
			expect(mockApollo.query).toHaveBeenCalledTimes(2);
			expect(mockApollo.query.mock.calls[1][0].variables).toEqual({ goalName: 'goal-support-all-2026' });
		});

		it('returns null when the support-all monolith query fails', async () => {
			const logFormatter = (await import('#src/util/logFormatter')).default;
			logFormatter.mockClear();

			const goal = {
				goalName: 'goal-support-all-2026',
				category: ID_SUPPORT_ALL,
				target: 198,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-07-09T14:35:35.691Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockRejectedValueOnce(new Error('monolith down'));

			const summary = await composable.getGoalSummary('goal-support-all-2026');

			expect(summary).toBeNull();
			expect(logFormatter).toHaveBeenCalled();
		});

		it('degrades to count=0, percent=0 when userAchievementProgress fetch fails', async () => {
			const logFormatter = (await import('#src/util/logFormatter')).default;
			logFormatter.mockClear();

			const goal = {
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2026-02-01T00:00:00.000Z',
			};

			mockApollo.query = vi.fn()
				.mockResolvedValueOnce({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({ goals: [goal] }),
							},
							loans: { totalCount: 0 },
						},
					},
				})
				.mockRejectedValueOnce(new Error('achievements service down'));

			const summary = await composable.getGoalSummary('goal-womens-equality-2026');

			expect(summary).toEqual({
				goalName: 'goal-womens-equality-2026',
				category: ID_WOMENS_EQUALITY,
				dateStarted: '2026-02-01T00:00:00.000Z',
				target: 10,
				status: GOAL_STATUS.IN_PROGRESS,
				count: 0,
				borrowerCount: null,
				amount: null,
				percent: 0,
			});
			expect(logFormatter).toHaveBeenCalled();
		});
	});

	describe('suppressAchievementNudges', () => {
		const loadPrefs = async prefs => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: {
							id: 'pref-suppress',
							preferences: JSON.stringify(prefs),
						},
						loans: { totalCount: 0 },
					},
				},
			});
			await composable.loadPreferences('network-only');
			composable.setGoalState(prefs);
		};

		it('is false when the lender has no goal', async () => {
			await loadPrefs({ goals: [] });
			expect(composable.suppressAchievementNudges.value).toBe(false);
		});

		it('is true while the lender has an in-progress goal', async () => {
			await loadPrefs({
				goals: [{
					status: GOAL_STATUS.IN_PROGRESS,
					dateStarted: '2026-02-10T12:00:00.000Z',
					category: 'womens-equality',
					target: 5,
				}],
			});
			expect(composable.suppressAchievementNudges.value).toBe(true);
		});

		it('flips back to false as soon as the goal is completed', async () => {
			await loadPrefs({
				goals: [{
					status: GOAL_STATUS.COMPLETED,
					dateStarted: '2026-02-10T12:00:00.000Z',
					category: 'womens-equality',
					target: 5,
				}],
			});
			expect(composable.suppressAchievementNudges.value).toBe(false);
		});
	});

	describe('hydrateFromCache', () => {
		const preferencesFor = goals => ({
			my: {
				userPreferences: { id: 'pref-1', preferences: JSON.stringify({ goals }) },
				loans: { totalCount: 12 },
			},
		});

		const inProgressGoal = {
			goalName: 'goal-1',
			category: ID_WOMENS_EQUALITY,
			target: 5,
			status: GOAL_STATUS.IN_PROGRESS,
			dateStarted: `${CURRENT_YEAR}-01-05T00:00:00.000Z`,
		};

		it('leaves loading true and reports failure when nothing is cached', () => {
			mockApollo.readQuery = vi.fn().mockReturnValue(null);

			expect(composable.hydrateFromCache({ year: CURRENT_YEAR })).toBe(false);
			expect(composable.loading.value).toBe(true);
			expect(mockApollo.query).not.toHaveBeenCalled();
		});

		it('leaves loading true when the cache read throws', () => {
			mockApollo.readQuery = vi.fn(() => { throw new Error('missing field'); });

			expect(composable.hydrateFromCache({ year: CURRENT_YEAR })).toBe(false);
			expect(composable.loading.value).toBe(true);
		});

		it('populates goal state from the cache without issuing a network request', () => {
			mockApollo.readQuery = vi.fn().mockReturnValue(preferencesFor([inProgressGoal]));

			const result = composable.hydrateFromCache({
				tieredAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 9 }],
				year: CURRENT_YEAR,
			});

			expect(result).toBe(true);
			expect(composable.loading.value).toBe(false);
			expect(composable.userGoal.value).toMatchObject({ category: ID_WOMENS_EQUALITY, target: 5 });
			expect(composable.goalProgress.value).toBe(3);
			expect(composable.userGoalAchieved.value).toBe(false);
			expect(mockApollo.query).not.toHaveBeenCalled();
		});

		it('stays loading when a category goal has no cached achievement progress', () => {
			mockApollo.readQuery = vi.fn().mockReturnValue(preferencesFor([inProgressGoal]));

			// A partial prefetch failure looks exactly like this: prefs cached, achievements not.
			expect(composable.hydrateFromCache({ tieredAchievements: [], year: CURRENT_YEAR })).toBe(false);
			expect(composable.loading.value).toBe(true);
		});

		it('reads the yearly loan count from the cache for support-all goals', () => {
			const supportAllGoal = { ...inProgressGoal, category: ID_SUPPORT_ALL, target: 10 };
			mockApollo.readQuery = vi.fn(({ variables }) => (variables?.year
				? { my: { lendingStats: { loanStatsByYear: { count: 7, amount: 175 } } } }
				: preferencesFor([supportAllGoal])));

			expect(composable.hydrateFromCache({ year: CURRENT_YEAR })).toBe(true);
			expect(composable.goalProgress.value).toBe(7);
		});

		it('stays loading when a support-all goal has no cached yearly count', () => {
			const supportAllGoal = { ...inProgressGoal, category: ID_SUPPORT_ALL, target: 10 };
			mockApollo.readQuery = vi.fn(({ variables }) => (variables?.year
				? null
				: preferencesFor([supportAllGoal])));

			// goalProgress would coerce the missing count to a confident zero.
			expect(composable.hydrateFromCache({ year: CURRENT_YEAR })).toBe(false);
			expect(composable.loading.value).toBe(true);
		});

		it('does not show last year\'s unfinished goal as the active goal on the first visit of a new year', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date(2027, 0, 5));
			const lastYearGoal = { ...inProgressGoal, dateStarted: '2026-03-10T12:00:00.000Z' };
			mockApollo.readQuery = vi.fn().mockReturnValue(preferencesFor([lastYearGoal]));

			let result;
			try {
				result = composable.hydrateFromCache({
					tieredAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 0, totalProgressToAchievement: 9 }],
					year: 2027,
				});
			} finally {
				vi.useRealTimers();
			}

			expect(result).toBe(true);
			expect(composable.userHasGoal.value).toBe(false);
		});

		it('renders a lender with no goal at all without needing achievement data', () => {
			mockApollo.readQuery = vi.fn().mockReturnValue(preferencesFor([]));

			expect(composable.hydrateFromCache({ tieredAchievements: [], year: CURRENT_YEAR })).toBe(true);
			expect(composable.loading.value).toBe(false);
			expect(composable.userHasGoal.value).toBe(false);
		});

		it('hydrates a lender who has never stored a preferences record', () => {
			// Distinct from a cache miss: the query IS cached, the lender simply has no
			// preferences yet. loadGoalData treats that as empty prefs, so this must too, or
			// brand-new lenders would be the only ones never served a rendered card.
			mockApollo.readQuery = vi.fn().mockReturnValue({
				my: { userPreferences: null, loans: { totalCount: 0 } },
			});

			expect(composable.hydrateFromCache({ tieredAchievements: [], year: CURRENT_YEAR })).toBe(true);
			expect(composable.loading.value).toBe(false);
			expect(composable.userHasGoal.value).toBe(false);
			expect(mockApollo.query).not.toHaveBeenCalled();
		});

		it('reads the support-all count from the cache on the pass that reconciles a hydration', async () => {
			const supportAllGoal = { ...inProgressGoal, category: ID_SUPPORT_ALL, target: 10 };
			mockApollo.readQuery = vi.fn(({ variables }) => (variables?.year
				? { my: { lendingStats: { loanStatsByYear: { count: 7, amount: 175 } } } }
				: preferencesFor([supportAllGoal])));
			composable.hydrateFromCache({ year: CURRENT_YEAR });

			mockApollo.query = vi.fn(({ query }) => {
				if (queryName(query) === 'useGoalDataQuery') {
					return Promise.resolve({ data: preferencesFor([supportAllGoal]) });
				}
				if (queryName(query) === 'loanStatsByYear') {
					return Promise.resolve({
						data: { my: { lendingStats: { loanStatsByYear: { count: 7, amount: 175 } } } },
					});
				}
				return Promise.resolve({ data: {} });
			});

			await composable.loadGoalData({ year: CURRENT_YEAR });

			const statsCall = mockApollo.query.mock.calls
				.map(([args]) => args)
				.find(args => queryName(args.query) === 'loanStatsByYear');
			// The prefetch wrote this value milliseconds ago; re-fetching it only risks
			// swapping the number under the reader.
			expect(statsCall.fetchPolicy).toBe('cache-first');
		});

		it('goes back to the network for the support-all count on later passes', async () => {
			const supportAllGoal = { ...inProgressGoal, category: ID_SUPPORT_ALL, target: 10 };
			mockApollo.query = vi.fn(({ query }) => {
				if (queryName(query) === 'useGoalDataQuery') {
					return Promise.resolve({ data: preferencesFor([supportAllGoal]) });
				}
				if (queryName(query) === 'loanStatsByYear') {
					return Promise.resolve({
						data: { my: { lendingStats: { loanStatsByYear: { count: 9, amount: 225 } } } },
					});
				}
				return Promise.resolve({ data: {} });
			});

			// No hydration ran, so nothing on screen came from the cache.
			await composable.loadGoalData({ year: CURRENT_YEAR });

			const statsCall = mockApollo.query.mock.calls
				.map(([args]) => args)
				.find(args => queryName(args.query) === 'loanStatsByYear');
			expect(statsCall.fetchPolicy).toBe('network-only');
		});

		it('does not flip loading back on when loadGoalData reconciles after a hydration', async () => {
			mockApollo.readQuery = vi.fn().mockReturnValue(preferencesFor([inProgressGoal]));
			composable.hydrateFromCache({
				tieredAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 9 }],
				year: CURRENT_YEAR,
			});
			expect(composable.loading.value).toBe(false);

			let resolveQuery;
			mockApollo.query = vi.fn(() => new Promise(resolve => { resolveQuery = resolve; }));
			const pending = composable.loadGoalData({ year: CURRENT_YEAR });

			// Mid-flight: the resolved cards must stay put rather than fall back to skeletons.
			expect(composable.loading.value).toBe(false);

			resolveQuery({ data: preferencesFor([inProgressGoal]) });
			mockApollo.query = vi.fn().mockResolvedValue({ data: {} });
			await pending;
			expect(composable.loading.value).toBe(false);
		});

		it('still shows skeletons for loadGoalData when no hydration happened', async () => {
			let resolveQuery;
			mockApollo.query = vi.fn(() => new Promise(resolve => { resolveQuery = resolve; }));
			const pending = composable.loadGoalData({ year: CURRENT_YEAR });

			expect(composable.loading.value).toBe(true);

			resolveQuery({ data: preferencesFor([inProgressGoal]) });
			mockApollo.query = vi.fn().mockResolvedValue({ data: {} });
			await pending;
			expect(composable.loading.value).toBe(false);
		});
	});

	// hydrateFromCache() and loadGoalData() populate the same refs from the same underlying
	// data by two different routes — a synchronous cache read on the server, a network load
	// on the client. Nothing in the type system holds them together, and a divergence shows
	// up as content that changes after hydration rather than as a failure, so pin the
	// equivalence here.
	describe('hydrateFromCache / loadGoalData parity', () => {
		const goal = {
			goalName: 'goal-1',
			category: ID_WOMENS_EQUALITY,
			target: 5,
			status: GOAL_STATUS.IN_PROGRESS,
			loanTotalAtStart: 6,
			dateStarted: `${CURRENT_YEAR}-01-05T00:00:00.000Z`,
		};
		// loanPurchases: [] is what makes getMissingLoans() treat a fresh loan as uncounted,
		// so the optimistic adjustment below is non-empty and the parity check has teeth.
		const achievements = [
			{
				id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 9, loanPurchases: []
			},
			{
				id: ID_CLIMATE_ACTION, progressForYear: 1, totalProgressToAchievement: 4, loanPurchases: []
			},
		];
		const freshFemaleLoan = {
			id: 101,
			gender: 'female',
			geocode: { country: { isoCode: 'KE' } },
			themes: [],
			tags: [],
			sector: { id: 1 },
		};
		const freshTransactions = [{
			loan: { id: 101 },
			effectiveTime: `${CURRENT_YEAR}-02-01T12:00:00Z`,
		}];
		const prefsPayload = {
			my: {
				userPreferences: { id: 'pref-1', preferences: JSON.stringify({ goals: [goal] }) },
				loans: { totalCount: 12 },
			},
		};

		const mountComposable = apollo => {
			let created;
			const app = createApp({
				name: 'GoalDataParityHost',
				setup() {
					created = useGoalData({ apollo });
					return {};
				},
				template: '<div></div>',
			});
			app.provide('$kvTrackEvent', vi.fn());
			app.mount(document.createElement('div'));
			return created;
		};

		// Everything the cards actually read off the composable. The progress refs behind
		// these are internal, so comparing the exported surface is both the honest test and
		// the one that fails when a divergence would be visible to a lender.
		const snapshot = c => ({
			userGoal: c.userGoal.value,
			userHasGoal: c.userHasGoal.value,
			userGoalAchieved: c.userGoalAchieved.value,
			goalProgress: c.goalProgress.value,
			goalProgressPercentage: c.goalProgressPercentage.value,
			completedGoalsHistory: c.completedGoalsHistory.value,
			suppressAchievementNudges: c.suppressAchievementNudges.value,
			userPreferences: c.userPreferences.value,
			loading: c.loading.value,
		});

		const args = { tieredAchievements: achievements, year: CURRENT_YEAR };

		it('leaves identical state behind for the same data, with no fresh progress', async () => {
			const hydrated = mountComposable({
				query: vi.fn(),
				readQuery: vi.fn().mockReturnValue(prefsPayload),
			});
			hydrated.hydrateFromCache(args);

			const loaded = mountComposable({
				readQuery: vi.fn().mockReturnValue(null),
				query: vi.fn(({ query }) => {
					if (queryName(query) === 'useGoalDataQuery') return Promise.resolve({ data: prefsPayload });
					if (queryName(query) === 'useGoalDataYearlyProgressQuery') {
						return Promise.resolve({
							data: { userAchievementProgress: { tieredLendingAchievements: achievements } },
						});
					}
					return Promise.resolve({ data: {} });
				}),
			});
			await loaded.loadGoalData(args);

			expect(snapshot(hydrated)).toEqual(snapshot(loaded));
		});

		it('leaves identical state behind once optimistic fresh progress is applied', async () => {
			const withFresh = {
				...args,
				freshProgressLoans: [freshFemaleLoan],
				transactions: freshTransactions,
			};

			const hydrated = mountComposable({
				query: vi.fn(),
				readQuery: vi.fn().mockReturnValue(prefsPayload),
			});
			hydrated.hydrateFromCache(withFresh);

			const loaded = mountComposable({
				readQuery: vi.fn().mockReturnValue(null),
				query: vi.fn(({ query }) => {
					if (queryName(query) === 'useGoalDataQuery') return Promise.resolve({ data: prefsPayload });
					if (queryName(query) === 'useGoalDataYearlyProgressQuery') {
						return Promise.resolve({
							data: { userAchievementProgress: { tieredLendingAchievements: achievements } },
						});
					}
					return Promise.resolve({ data: {} });
				}),
			});
			await loaded.loadGoalData(withFresh);

			// Guard against this test going vacuous: the adjustment has to have actually
			// moved the number, or both sides would agree on the unadjusted value.
			expect(hydrated.goalProgress.value).toBe(4);
			expect(snapshot(hydrated)).toEqual(snapshot(loaded));
		});

		it('does not mutate the cached achievements it was handed', () => {
			const cachedAchievements = achievements.map(a => ({ ...a }));
			const hydrated = mountComposable({
				query: vi.fn(),
				readQuery: vi.fn().mockReturnValue(prefsPayload),
			});

			hydrated.hydrateFromCache({
				...args,
				tieredAchievements: cachedAchievements,
				freshProgressLoans: [freshFemaleLoan],
				transactions: freshTransactions,
			});

			// These objects belong to the Apollo cache, which is frozen in production —
			// writing optimistic progress back into them would throw during SSR.
			expect(cachedAchievements).toEqual(achievements);
		});
	});
	describe('preference writes', () => {
		const prefsResponse = (prefs, achievements = []) => ({
			data: {
				my: {
					userPreferences: { id: 'pref-writes', preferences: JSON.stringify(prefs) },
					loans: { totalCount: 0 },
				},
				userAchievementProgress: { tieredLendingAchievements: achievements },
			},
		});

		const womenGoal = {
			goalName: 'goal-women-2026',
			category: ID_WOMENS_EQUALITY,
			target: 5,
			status: GOAL_STATUS.IN_PROGRESS,
			dateStarted: '2026-03-01T00:00:00.000Z',
		};
		const basicNeedsGoal = {
			goalName: 'goal-basic-needs-2026',
			category: ID_BASIC_NEEDS,
			target: 3,
			status: GOAL_STATUS.IN_PROGRESS,
			dateStarted: '2026-02-01T00:00:00.000Z',
		};

		let setUserPreference;
		let setUserPreferenceKeys;
		let setMyKivaGoal;

		beforeEach(async () => {
			({
				setUserPreference,
				setUserPreferenceKeys,
				setMyKivaGoal,
			} = await import('#src/util/userPreferenceUtils'));
			setUserPreference.mockClear();
			setUserPreferenceKeys.mockClear();
			setMyKivaGoal.mockClear();
		});

		describe('removeGoalFromPreferences', () => {
			it('still resets hideGoalCard and keeps the goals array when the goal is not stored', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));

				await composable.removeGoalFromPreferences({ goalName: 'not-stored' });

				expect(setUserPreferenceKeys).toHaveBeenCalledTimes(1);
				expect(setUserPreferenceKeys).toHaveBeenCalledWith(
					mockApollo,
					{ goals: [womenGoal], hideGoalCard: false },
				);
			});

			it('sends goals before hideGoalCard', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));

				await composable.removeGoalFromPreferences(womenGoal);

				expect(Object.keys(setUserPreferenceKeys.mock.calls[0][1])).toEqual(['goals', 'hideGoalCard']);
			});

			it('removes from the freshly reloaded goals, not the goals loaded at page load', async () => {
				mockApollo.query = vi.fn()
					.mockResolvedValueOnce(prefsResponse({ goals: [womenGoal] }))
					.mockResolvedValueOnce(prefsResponse({ goals: [womenGoal] }))
					.mockResolvedValue(prefsResponse({ goals: [womenGoal, basicNeedsGoal] }));

				await composable.loadGoalData();
				await composable.removeGoalFromPreferences(womenGoal);

				expect(setUserPreferenceKeys).toHaveBeenCalledWith(mockApollo, {
					goals: [basicNeedsGoal],
					hideGoalCard: false,
				});
			});

			it('never touches the whole blob through the single-key helper', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));

				await composable.removeGoalFromPreferences(womenGoal);

				expect(setUserPreference).not.toHaveBeenCalled();
			});
		});

		describe('updateCurrentGoal', () => {
			it('writes only the goals key, with the edited goal keeping its stored dateStarted', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal, basicNeedsGoal] }));
				await composable.loadGoalData();

				await composable.updateCurrentGoal(womenGoal, {
					...womenGoal,
					target: 9,
					dateStarted: '2026-08-01T00:00:00.000Z',
				});

				expect(setUserPreference).toHaveBeenCalledTimes(1);
				expect(setUserPreferenceKeys).not.toHaveBeenCalled();
				const [apollo, key, goals] = setUserPreference.mock.calls[0];
				expect(apollo).toBe(mockApollo);
				expect(key).toBe('goals');
				expect(goals).toHaveLength(2);
				expect(goals[0]).toEqual({
					...womenGoal,
					target: 9,
					updatedAt: expect.any(String),
				});
				expect(goals[1]).toEqual(basicNeedsGoal);
			});

			it('writes the goals array unchanged when the previous goal is not stored', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));
				await composable.loadGoalData();

				await composable.updateCurrentGoal({ goalName: 'not-stored' }, { ...womenGoal, target: 9 });

				expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'goals', [womenGoal]);
			});
		});

		describe('storeGoalPreferences', () => {
			it('persists through setMyKivaGoal only, never the goals key', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));
				await composable.loadGoalData();

				await composable.storeGoalPreferences({ ...womenGoal, target: 7 });

				expect(setMyKivaGoal).toHaveBeenCalledTimes(1);
				expect(setUserPreference).not.toHaveBeenCalled();
				expect(setUserPreferenceKeys).not.toHaveBeenCalled();
			});

			describe('hideGoalCard', () => {
				const climateGoal = {
					goalName: 'goal-climate-2026',
					category: ID_CLIMATE_ACTION,
					target: 3,
					status: GOAL_STATUS.IN_PROGRESS,
				};

				it('clears it when a new goal is created', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({
						goals: [{ ...womenGoal, status: GOAL_STATUS.COMPLETED }],
						hideGoalCard: true,
					}));
					await composable.loadGoalData();

					await composable.storeGoalPreferences(climateGoal);

					expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'hideGoalCard', false);
				});

				it('writes nothing extra for a new goal when it is already clear', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [], hideGoalCard: false }));
					await composable.loadGoalData();

					await composable.storeGoalPreferences(climateGoal);

					expect(setUserPreference).not.toHaveBeenCalled();
				});

				it('leaves it set when an existing goal is edited', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({
						goals: [womenGoal],
						hideGoalCard: true,
					}));
					await composable.loadGoalData();

					await composable.storeGoalPreferences({ ...womenGoal, target: 7 });

					expect(setUserPreference).not.toHaveBeenCalled();
				});

				it('leaves it set when the server rejects the new goal', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({
						goals: [womenGoal],
						hideGoalCard: true,
					}));
					await composable.loadGoalData();
					setMyKivaGoal.mockResolvedValueOnce({ data: null, errors: [{ message: 'rejected' }] });

					await expect(composable.storeGoalPreferences(climateGoal)).rejects.toThrow('rejected');

					expect(setUserPreference).not.toHaveBeenCalled();
				});
			});

			describe('saving a new goal in January', () => {
				const goal2027 = {
					goalName: 'goal-basic-needs-2027',
					category: ID_BASIC_NEEDS,
					target: 4,
					status: GOAL_STATUS.IN_PROGRESS,
					// Built from local time so it is January 1 in whatever timezone the tests run in.
					dateStarted: new Date(2027, 0, 1, 9).toISOString(),
				};

				beforeEach(() => {
					vi.useFakeTimers({ toFake: ['Date'] });
					vi.setSystemTime(new Date(2027, 0, 1, 9));
				});

				afterEach(() => {
					vi.useRealTimers();
				});

				it('expires last year\'s unfinished goal before saving the new one', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));
					await composable.loadGoalData();

					await composable.storeGoalPreferences(goal2027);

					expect(setMyKivaGoal.mock.calls.map(([, { category, status }]) => [category, status])).toEqual([
						[ID_WOMENS_EQUALITY, GOAL_STATUS.EXPIRED],
						[ID_BASIC_NEEDS, GOAL_STATUS.IN_PROGRESS],
					]);
					const [[, { goals }]] = setUserPreferenceKeys.mock.calls;
					expect(goals).toEqual([expect.objectContaining({
						goalName: womenGoal.goalName, status: GOAL_STATUS.EXPIRED,
					})]);
					expect(composable.userGoal.value.goalName).toBe(goal2027.goalName);
				});

				it('saves the new goal when expiring last year\'s goal fails', async () => {
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));
					await composable.loadGoalData();
					setUserPreferenceKeys.mockRejectedValueOnce(new Error('network'));

					await composable.storeGoalPreferences(goal2027);

					expect(setMyKivaGoal).toHaveBeenLastCalledWith(mockApollo, expect.objectContaining({
						category: ID_BASIC_NEEDS, status: GOAL_STATUS.IN_PROGRESS,
					}));
				});

				it('expires nothing when last year\'s goal is finished', async () => {
					const completed2026 = { ...womenGoal, status: GOAL_STATUS.COMPLETED };
					mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [completed2026] }));
					await composable.loadGoalData();

					await composable.storeGoalPreferences(goal2027);

					expect(setMyKivaGoal).toHaveBeenCalledTimes(1);
					expect(setUserPreferenceKeys).not.toHaveBeenCalled();
				});
			});
		});

		describe('setHideGoalCardPreference', () => {
			it('writes false when asked to show the card again', async () => {
				await composable.setHideGoalCardPreference(false);

				expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'hideGoalCard', false);
			});

			it('defaults to hiding the card', async () => {
				await composable.setHideGoalCardPreference();

				expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'hideGoalCard', true);
			});
		});

		describe('goalRecapViewed flag', () => {
			it('setGoalRecapViewedPreference persists a year-keyed flag', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [] }));

				await composable.setGoalRecapViewedPreference(CURRENT_YEAR);

				expect(setUserPreference).toHaveBeenCalledWith(
					mockApollo,
					'goalRecapViewed',
					{ [CURRENT_YEAR]: true },
				);
			});

			it('setGoalRecapViewedPreference merges with other years and skips a year already set', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({
					goalRecapViewed: { [CURRENT_YEAR - 1]: true },
				}));

				await composable.setGoalRecapViewedPreference(CURRENT_YEAR - 1);
				expect(setUserPreference).not.toHaveBeenCalled();

				await composable.setGoalRecapViewedPreference(CURRENT_YEAR);
				expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'goalRecapViewed', {
					[CURRENT_YEAR - 1]: true,
					[CURRENT_YEAR]: true,
				});
			});
		});

		describe('backfillExpiredGoalProgress (via loadGoalData)', () => {
			const expiredGoal = {
				goalName: 'goal-women-2025',
				category: ID_WOMENS_EQUALITY,
				target: 5,
				status: GOAL_STATUS.EXPIRED,
				dateStarted: '2025-03-01T00:00:00.000Z',
			};

			it('writes the goals key with loansTowardGoal filled for a prior-year expired goal', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse(
					{ goals: [expiredGoal, womenGoal] },
					[{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 3 }],
				));

				await composable.loadGoalData();

				expect(setUserPreference).toHaveBeenCalledWith(mockApollo, 'goals', [
					{ ...expiredGoal, loansTowardGoal: 3 },
					womenGoal,
				]);
			});

			it('does not write when the backfilled progress is zero', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse(
					{ goals: [expiredGoal] },
					[{ id: ID_WOMENS_EQUALITY, progressForYear: 0, totalProgressToAchievement: 0 }],
				));

				await composable.loadGoalData();

				expect(setUserPreference).not.toHaveBeenCalled();
				expect(setUserPreferenceKeys).not.toHaveBeenCalled();
			});

			it('does not write when the expired goal already has loansTowardGoal', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse(
					{ goals: [{ ...expiredGoal, loansTowardGoal: 2 }] },
					[{ id: ID_WOMENS_EQUALITY, progressForYear: 3, totalProgressToAchievement: 3 }],
				));

				await composable.loadGoalData();

				expect(setUserPreference).not.toHaveBeenCalled();
				expect(setUserPreferenceKeys).not.toHaveBeenCalled();
			});
		});

		describe('renewAnnualGoal', () => {
			const lastYearGoal = {
				goalName: 'goal-women-2025',
				category: ID_WOMENS_EQUALITY,
				target: 5,
				status: GOAL_STATUS.IN_PROGRESS,
				dateStarted: '2025-01-01T00:00:00.000Z',
			};
			const today = new Date('2026-01-15T00:00:00Z');

			it('writes the expired goals and goalsRenewedDate together, after setMyKivaGoal', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse(
					{ goals: [lastYearGoal, womenGoal] },
					[{ id: ID_WOMENS_EQUALITY, progressForYear: 2, totalProgressToAchievement: 2 }],
				));

				await composable.renewAnnualGoal(today);

				expect(setMyKivaGoal).toHaveBeenCalledWith(mockApollo, {
					category: lastYearGoal.category,
					target: lastYearGoal.target,
					dateStarted: lastYearGoal.dateStarted,
					status: GOAL_STATUS.EXPIRED,
				});
				expect(setUserPreferenceKeys).toHaveBeenCalledTimes(1);
				expect(setUserPreferenceKeys).toHaveBeenCalledWith(mockApollo, {
					goals: [{ ...lastYearGoal, status: GOAL_STATUS.EXPIRED, loansTowardGoal: 2 }, womenGoal],
					goalsRenewedDate: today.toISOString(),
				});
				expect(setMyKivaGoal.mock.invocationCallOrder[0])
					.toBeLessThan(setUserPreferenceKeys.mock.invocationCallOrder[0]);
				expect(setUserPreference).not.toHaveBeenCalled();
			});

			it('writes nothing when no goal expires', async () => {
				mockApollo.query = vi.fn().mockResolvedValue(prefsResponse({ goals: [womenGoal] }));

				await composable.renewAnnualGoal(today);

				expect(setMyKivaGoal).not.toHaveBeenCalled();
				expect(setUserPreference).not.toHaveBeenCalled();
				expect(setUserPreferenceKeys).not.toHaveBeenCalled();
			});
		});
	});

	// With a ?goalDate override, goal logic runs as if it were that date and saves for real, so QA
	// can set up goal states on a test account.
	describe('with a ?goalDate override', () => {
		const lastYearGoal = {
			goalName: 'goal-women-2026',
			category: ID_WOMENS_EQUALITY,
			target: 5,
			status: GOAL_STATUS.IN_PROGRESS,
			dateStarted: '2026-03-01T12:00:00.000Z',
		};

		const mockGoals = goals => {
			mockApollo.query = vi.fn().mockResolvedValue({
				data: {
					my: {
						userPreferences: { id: 'pref-1', preferences: JSON.stringify({ goals }) },
						loans: { totalCount: 4 },
					},
				},
			});
		};

		const mountGoalData = cookieStore => {
			let created;
			const Host = {
				setup() {
					created = useGoalData({ apollo: mockApollo });
					return {};
				},
				template: '<div></div>',
			};
			const app = createApp(Host);
			app.provide('$kvTrackEvent', vi.fn());
			if (cookieStore) app.provide('cookieStore', cookieStore);
			app.mount(document.createElement('div'));
			return created;
		};

		let prefUtils;

		beforeEach(async () => {
			prefUtils = await import('#src/util/userPreferenceUtils');
			prefUtils.setMyKivaGoal.mockClear();
			prefUtils.setUserPreference.mockClear();
			prefUtils.setUserPreferenceKeys.mockClear();
			mockGoals([lastYearGoal]);
		});

		afterEach(() => {
			currentRoute.value = { query: {} };
		});

		const renewedYear = () => {
			const [[, { goalsRenewedDate }]] = prefUtils.setUserPreferenceKeys.mock.calls;
			return new Date(goalsRenewedDate).getFullYear();
		};

		it('renews into the override year and saves it', async () => {
			currentRoute.value = { query: { goalDate: '2031-01-05' } };
			const goalData = mountGoalData();

			const { expiredGoals, showRenewedAnnualGoalToast } = await goalData.renewAnnualGoal();

			expect(expiredGoals).toHaveLength(1);
			expect(showRenewedAnnualGoalToast).toBe(true);
			expect(prefUtils.setMyKivaGoal).toHaveBeenCalledWith(mockApollo, expect.objectContaining({
				category: lastYearGoal.category,
				status: GOAL_STATUS.EXPIRED,
			}));
			expect(renewedYear()).toBe(2031);
		});

		it('skips the completed-goal check, which would compare test goals with real loans', async () => {
			mockGoals([{ ...lastYearGoal, status: GOAL_STATUS.COMPLETED }]);
			currentRoute.value = { query: { goalDate: '2026-12-05' } };
			const goalData = mountGoalData();
			mockApollo.query.mockClear();

			const result = await goalData.fixIncorrectlyCompletedGoals();

			expect(result).toEqual({ wasFixed: false });
			expect(mockApollo.query).not.toHaveBeenCalled();
			expect(prefUtils.setMyKivaGoal).not.toHaveBeenCalled();
		});

		it('takes the override from the cookie when the URL has no param', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-11-05T12:00:00'));
			const cookieStore = { get: name => (name === GOAL_DATE_COOKIE ? '2027-01-05' : undefined) };
			const goalData = mountGoalData(cookieStore);

			const { expiredGoals } = await goalData.renewAnnualGoal();

			expect(expiredGoals).toHaveLength(1);
			expect(renewedYear()).toBe(2027);
		});

		it('defaults year flags to the override year', async () => {
			currentRoute.value = { query: { goalDate: '2031-01-05' } };
			const goalData = mountGoalData();

			await goalData.setGoalRecapViewedPreference();

			expect(prefUtils.setUserPreference).toHaveBeenCalledTimes(1);
			const [, key, value] = prefUtils.setUserPreference.mock.calls[0];
			expect({ [key]: value }).toEqual({ goalRecapViewed: { 2031: true } });
		});

		it('leaves a past-year completed goal alone when the override is set in that year', async () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2026-11-05T12:00:00'));
			currentRoute.value = { query: { goalDate: '2025-12-15' } };
			mockGoals([{
				...lastYearGoal,
				goalName: 'goal-women-2025',
				status: GOAL_STATUS.COMPLETED,
				dateStarted: '2025-06-01T12:00:00.000Z',
			}]);
			const goalData = mountGoalData();

			const { wasFixed } = await goalData.fixIncorrectlyCompletedGoals();

			expect(wasFixed).toBe(false);
			expect(prefUtils.setMyKivaGoal).not.toHaveBeenCalled();
		});

		it('keeps a current-year goal in progress without an override', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-11-05T12:00:00'));
			const goalData = mountGoalData();

			const { expiredGoals } = await goalData.renewAnnualGoal();

			expect(expiredGoals).toHaveLength(0);
			expect(prefUtils.setMyKivaGoal).not.toHaveBeenCalled();
			expect(prefUtils.setUserPreferenceKeys).not.toHaveBeenCalled();
		});

		describe('goalCardHiddenByPreference', () => {
			// hideGoalCard is left set from a goal celebrated earlier.
			const goalCardHidden = async ({ status, query = {} }) => {
				currentRoute.value = { query };
				mockApollo.query = vi.fn().mockResolvedValue({
					data: {
						my: {
							userPreferences: { id: 'pref-1', preferences: JSON.stringify({ hideGoalCard: true }) },
							loans: { totalCount: 4 },
						},
					},
				});
				const goalData = mountGoalData();
				await goalData.loadPreferences();
				goalData.userGoal.value = { ...lastYearGoal, goalName: 'goal-women-2027', status };
				return goalData.goalCardHiddenByPreference.value;
			};

			it('shows an in-progress goal under an override', async () => {
				expect(await goalCardHidden({
					status: GOAL_STATUS.IN_PROGRESS, query: { goalDate: '2027-02-01' },
				})).toBe(false);
			});

			it('still hides a completed goal under an override', async () => {
				expect(await goalCardHidden({
					status: GOAL_STATUS.COMPLETED, query: { goalDate: '2027-02-01' },
				})).toBe(true);
			});

			it('shows an in-progress goal without an override', async () => {
				expect(await goalCardHidden({ status: GOAL_STATUS.IN_PROGRESS })).toBe(false);
			});

			it('hides a completed goal without an override', async () => {
				expect(await goalCardHidden({ status: GOAL_STATUS.COMPLETED })).toBe(true);
			});

			it('shows the sign-up tile when last year\'s goal is completed and none is set this year', async () => {
				vi.useFakeTimers({ toFake: ['Date'] });
				vi.setSystemTime(new Date(2027, 0, 5));
				onTestFinished(() => vi.useRealTimers());
				currentRoute.value = { query: {} };
				mockApollo.query = vi.fn().mockResolvedValue({
					data: {
						my: {
							userPreferences: {
								id: 'pref-1',
								preferences: JSON.stringify({
									hideGoalCard: true,
									goals: [{ ...lastYearGoal, status: GOAL_STATUS.COMPLETED }],
								}),
							},
							loans: { totalCount: 4 },
						},
					},
				});
				const goalData = mountGoalData();
				await goalData.loadPreferences();
				expect(goalData.userGoal.value?.status).toBeUndefined();
				expect(goalData.goalCardHiddenByPreference.value).toBe(false);
			});
		});
	});
});

describe('getGoalYearDaysLeft', () => {
	// A 2026 goal; February is far from any year boundary, so the goal year is 2026 in every timezone.
	const goal = { dateStarted: '2026-02-01T12:00:00.000Z' };
	// "Now" is always built from LOCAL components — an ISO string here would parse as UTC.
	const localDate = (year, monthIndex, day, hour = 10, minute = 0) => new Date(year, monthIndex, day, hour, minute);

	it('exposes a 90-day countdown window', () => {
		expect(GOAL_YEAR_COUNTDOWN_WINDOW_DAYS).toBe(90);
	});

	it('is hidden at 91 days left (Oct 2)', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2026, 9, 2))).toBeNull();
	});

	it('shows 90 on the first day of the window (Oct 3)', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2026, 9, 3))).toBe(90);
	});

	it('counts the current day through December 31 inclusive (Nov 15 is 47)', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2026, 10, 15))).toBe(47);
	});

	it('shows 2 on Dec 30', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2026, 11, 30))).toBe(2);
	});

	it('shows 1 on Dec 31 because the last day counts', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2026, 11, 31))).toBe(1);
	});

	it('is hidden from local January 1 of the following year', () => {
		expect(getGoalYearDaysLeft(goal, localDate(2027, 0, 1, 0))).toBeNull();
	});

	it('follows the local calendar day, not the UTC date, across midnight', () => {
		// 23:30 local on Dec 31: west of UTC this is already Jan 1 in UTC — still the last day locally.
		expect(getGoalYearDaysLeft(goal, localDate(2026, 11, 31, 23, 30))).toBe(1);
		// 00:30 local on Jan 1: east of UTC this is still Dec 31 in UTC — already over locally.
		expect(getGoalYearDaysLeft(goal, localDate(2027, 0, 1, 0, 30))).toBeNull();
	});

	it('is hidden for a goal whose year is still in the future', () => {
		expect(getGoalYearDaysLeft({ dateStarted: '2027-02-01T12:00:00.000Z' }, localDate(2026, 11, 31))).toBeNull();
	});

	it('returns null without a goal, a start date, or a parseable start date', () => {
		expect(getGoalYearDaysLeft(null, localDate(2026, 11, 31))).toBeNull();
		expect(getGoalYearDaysLeft({}, localDate(2026, 11, 31))).toBeNull();
		expect(getGoalYearDaysLeft({ dateStarted: 'not-a-date' }, localDate(2026, 11, 31))).toBeNull();
	});
});

describe('buildNewGoal', () => {
	// Built from local components, so these hold in any timezone the suite runs in.
	const pad = n => String(n).padStart(2, '0');
	const localPrefix = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}`;

	it.each([
		['late on Dec 31', new Date(2026, 11, 31, 23, 30)],
		['early on Jan 1', new Date(2027, 0, 1, 0, 30)],
	])('writes dateStarted in local time %s, so its year is the goal\'s year', (_, now) => {
		const { goalName, dateStarted } = buildNewGoal({ category: 'womens-equality', target: 3, now });

		expect(goalName).toBe(`goal-womens-equality-${now.getFullYear()}`);
		expect(dateStarted.startsWith(localPrefix(now))).toBe(true);
		expect(new Date(dateStarted).getTime()).toBe(now.getTime());
	});
});
