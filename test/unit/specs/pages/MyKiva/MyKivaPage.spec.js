import MyKivaPage from '#src/pages/MyKiva/MyKivaPage';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import { createGoalDefaultCategoryExp } from '#src/util/goalSignupCopyVariant';
import countryListQuery from '#src/graphql/query/countryList.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import { GOAL_DATE_COOKIE } from '#src/util/goalDate';

vi.mock('#src/util/logReadQueryError', () => ({
	default: vi.fn(),
}));

// What setup's useGoalNow() hands the options API when no ?goalDate override is set.
const CURRENT_YEAR = new Date().getFullYear();
const LAST_YEAR = CURRENT_YEAR - 1;
const goalNowState = () => ({
	goalNow: new Date(),
	goalYear: CURRENT_YEAR,
	lastGoalYear: LAST_YEAR,
});

describe('MyKivaPage', () => {
	const getTimestampMinutesAgo = minutesAgo => {
		const date = new Date();
		date.setTime(date.getTime() - (minutesAgo * 60 * 1000));
		return date.toISOString();
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe('methods', () => {
		it('applyMyKivaFreshProgress centralizes and applies fresh progress to hero achievements', () => {
			const context = {
				transactions: [
					{
						type: 'loan_purchase',
						effectiveTime: getTimestampMinutesAgo(10),
						loan: { id: 1, gender: 'female' },
					},
					{
						type: 'direct_loan_purchase',
						effectiveTime: getTimestampMinutesAgo(3),
						loan: { id: 2, gender: 'female' },
					},
				],
				currentYearTieredAchievements: [
					{
						id: 'womens-equality',
						totalProgressToAchievement: 1,
						loanPurchases: [{ loan: { id: 1, gender: 'female' } }],
					}
				],
				heroTieredAchievements: [
					{
						id: 'womens-equality',
						totalProgressToAchievement: 5,
						loanPurchases: [{ loan: { id: 1, gender: 'female' } }],
					}
				],
				recentTransactionLoans: [],
			};

			MyKivaPage.methods.applyMyKivaFreshProgress.call(context);

			expect(context.recentTransactionLoans).toHaveLength(2);
			expect(context.heroTieredAchievements[0].totalProgressToAchievement).toBe(6);
			expect(context.heroTieredAchievements[0].loanPurchases.map(p => p.loan.id)).toEqual([2, 1]);
		});

		it('applyMyKivaFreshProgress filters out transactions outside the recent window', () => {
			const context = {
				transactions: [
					{
						type: 'loan_purchase',
						effectiveTime: getTimestampMinutesAgo(20),
						loan: { id: 1001, gender: 'female' },
					},
					{
						type: 'loan_purchase',
						effectiveTime: getTimestampMinutesAgo(5),
						loan: { id: 1002, gender: 'female' },
					},
				],
				currentYearTieredAchievements: [{ id: 'womens-equality', loanPurchases: [] }],
				heroTieredAchievements: [{ id: 'womens-equality', totalProgressToAchievement: 0, loanPurchases: [] }],
				recentTransactionLoans: [],
			};

			MyKivaPage.methods.applyMyKivaFreshProgress.call(context);

			expect(context.recentTransactionLoans.map(loan => loan.id)).toEqual([1002]);
		});

		it('applyMyKivaFreshProgress uses hero achievements as adjustment baseline to avoid stale duplicates', () => {
			const context = {
				transactions: [
					{
						type: 'loan_purchase',
						effectiveTime: getTimestampMinutesAgo(2),
						loan: { id: 5001, gender: 'female' },
					},
				],
				// Different snapshot that would produce a stale duplicate if used.
				currentYearTieredAchievements: [{ id: 'womens-equality', loanPurchases: [] }],
				heroTieredAchievements: [
					{
						id: 'womens-equality',
						totalProgressToAchievement: 8,
						loanPurchases: [{ loan: { id: 5001, gender: 'female' } }],
					}
				],
				recentTransactionLoans: [],
			};

			MyKivaPage.methods.applyMyKivaFreshProgress.call(context);

			expect(context.heroTieredAchievements[0].totalProgressToAchievement).toBe(8);
		});

		it('applyMyKivaFreshProgress is idempotent across repeated invocations', () => {
			const context = {
				transactions: [
					{
						type: 'loan_purchase',
						effectiveTime: getTimestampMinutesAgo(2),
						loan: { id: 7001, gender: 'female' },
					},
				],
				heroTieredAchievements: [
					{
						id: 'womens-equality',
						totalProgressToAchievement: 4,
						loanPurchases: [],
					}
				],
				recentTransactionLoans: [],
			};

			MyKivaPage.methods.applyMyKivaFreshProgress.call(context);
			MyKivaPage.methods.applyMyKivaFreshProgress.call(context);

			expect(context.heroTieredAchievements[0].totalProgressToAchievement).toBe(5);
			expect(context.heroTieredAchievements[0].loanPurchases.map(p => p.loan.id)).toEqual([7001]);
		});

		it('readTieredAchievementsFromCache returns tiered achievements from high-limit cache key', () => {
			const tieredLendingAchievements = [{ id: 'womens-equality' }];
			const context = {
				apollo: {
					readQuery: vi.fn().mockReturnValue({
						userAchievementProgress: { tieredLendingAchievements }
					}),
				},
			};

			const result = MyKivaPage.methods.readTieredAchievementsFromCache.call(context, 2025);

			expect(result).toEqual(tieredLendingAchievements);
			expect(context.apollo.readQuery).toHaveBeenCalledTimes(1);
			expect(context.apollo.readQuery).toHaveBeenCalledWith({
				query: expect.anything(),
				variables: { year: 2025, loanPurchasesLimit: 20 },
			});
		});

		it('readTieredAchievementsFromCache returns empty array when high-limit cache key misses', () => {
			const context = {
				apollo: {
					readQuery: vi.fn()
						.mockReturnValueOnce(null),
				},
			};

			const result = MyKivaPage.methods.readTieredAchievementsFromCache.call(context, 2025);

			expect(result).toEqual([]);
			expect(context.apollo.readQuery).toHaveBeenCalledTimes(1);
			expect(context.apollo.readQuery).toHaveBeenCalledWith({
				query: expect.anything(),
				variables: { year: 2025, loanPurchasesLimit: 20 },
			});
		});

		it('readTieredAchievementsFromCache returns empty array when high-limit cache key throws', () => {
			const context = {
				apollo: {
					readQuery: vi.fn()
						.mockImplementationOnce(() => {
							throw new Error('cache miss');
						}),
				},
			};

			const result = MyKivaPage.methods.readTieredAchievementsFromCache.call(context, 2025);

			expect(result).toEqual([]);
			expect(context.apollo.readQuery).toHaveBeenCalledTimes(1);
			expect(context.apollo.readQuery).toHaveBeenCalledWith({
				query: expect.anything(),
				variables: { year: 2025, loanPurchasesLimit: 20 },
			});
		});

		it('readContentfulSlides returns slides when Contentful has carousel content', () => {
			const slides = [{ fields: { richText: {} } }];
			const cachedResult = {
				contentful: { searchEntries: { items: [{ entryId: 'carousel', entry: { fields: { slides } } }] } },
			};
			const context = {
				apollo: {
					readQuery: vi.fn().mockReturnValue(cachedResult),
				},
			};

			const result = MyKivaPage.methods.readContentfulSlides.call(context);

			expect(result).toEqual(slides);
		});

		it('readContentfulSlides returns empty array when Contentful has no carousel entries', () => {
			const context = {
				apollo: {
					readQuery: vi.fn().mockReturnValue({ contentful: { searchEntries: { items: [] } } }),
				},
			};

			const result = MyKivaPage.methods.readContentfulSlides.call(context);

			expect(result).toEqual([]);
		});

		it('readContentfulSlides returns empty array when the cache read throws', () => {
			const error = new Error('cache miss');
			const context = {
				apollo: {
					readQuery: vi.fn().mockImplementation(() => { throw error; }),
				},
			};

			const result = MyKivaPage.methods.readContentfulSlides.call(context);

			expect(result).toEqual([]);
			expect(logReadQueryError).toHaveBeenCalledWith(error, 'MyKivaPage readContentfulSlides');
		});

		it('readContentfulBadgeData normalizes challenge entries when Contentful has content', () => {
			const context = {
				apollo: {
					readQuery: vi.fn().mockReturnValue({
						contentful: {
							searchEntries: {
								items: [
									{
										entryId: 'womens-equality-level-2',
										entry: {
											fields: {
												key: 'womens-equality-level-2',
												levelName: '2',
												challengeName: 'Women',
												badgeImage: { fields: { file: { url: '/badge-2.svg' } } },
											}
										}
									}
								]
							}
						}
					}),
				},
			};

			const result = MyKivaPage.methods.readContentfulBadgeData.call(context);

			expect(result).toEqual([
				{
					id: 'womens-equality',
					level: 2,
					levelName: '2',
					challengeName: 'Women',
					imageUrl: '/badge-2.svg',
					shareFact: '',
					shareFactFootnote: '',
					shareFactUrl: '',
				}
			]);
		});

		it('readContentfulBadgeData returns empty array when Contentful has no challenge entries', () => {
			const context = {
				apollo: {
					readQuery: vi.fn().mockReturnValue({ contentful: { searchEntries: { items: [] } } }),
				},
			};

			const result = MyKivaPage.methods.readContentfulBadgeData.call(context);

			expect(result).toEqual([]);
		});

		it('readContentfulBadgeData returns empty array when the cache read throws', () => {
			const error = new Error('network error');
			const context = {
				apollo: {
					readQuery: vi.fn().mockImplementation(() => { throw error; }),
				},
			};

			const result = MyKivaPage.methods.readContentfulBadgeData.call(context);

			expect(result).toEqual([]);
			expect(logReadQueryError).toHaveBeenCalledWith(error, 'MyKivaPage readContentfulBadgeData');
		});
	});

	describe('computed', () => {
		it('heroBadgeData is derived from a single parent combine call', () => {
			const combined = [{ id: 'womens-equality' }];
			const context = {
				combineBadgeData: vi.fn().mockReturnValue(combined),
				heroTieredAchievements: [{ id: 'womens-equality', totalProgressToAchievement: 4 }],
				heroBadgeContentfulData: [{ id: 'womens-equality', level: 1 }],
			};

			const result = MyKivaPage.computed.heroBadgeData.call(context);

			expect(context.combineBadgeData).toHaveBeenCalledTimes(1);
			expect(context.combineBadgeData).toHaveBeenCalledWith(
				context.heroTieredAchievements,
				context.heroBadgeContentfulData
			);
			expect(result).toEqual(combined);
		});

		describe('showCoRecoveryFundCard', () => {
			const callWith = context => MyKivaPage.computed.showCoRecoveryFundCard.call({
				userInfo: { reliefFundParticipation: { totalCount: 0 } },
				...context,
			});

			beforeEach(() => {
				vi.useFakeTimers();
				vi.setSystemTime(new Date('2026-09-01T12:00:00.000Z'));
			});

			afterEach(() => {
				vi.useRealTimers();
			});

			it('shows the card for a lender who has not donated to the fund', () => {
				expect(callWith()).toBe(true);
			});

			it('hides the card once the lender has donated to the fund', () => {
				expect(callWith({ userInfo: { reliefFundParticipation: { totalCount: 1 } } })).toBe(false);
			});

			it('hides the card while myKivaQuery has not resolved yet', () => {
				// userInfo starts as {}, which must not read as "has not donated"
				expect(callWith({ userInfo: {} })).toBe(false);
			});

			it('hides the card after the promo window closes', () => {
				vi.setSystemTime(new Date('2026-10-20T12:00:00.000Z'));
				expect(callWith()).toBe(false);
			});
		});
	});

	describe('apollo.preFetch', () => {
		it('queries achievement progress with the higher loanPurchasesLimit for MyKiva', async () => {
			const client = {
				query: vi.fn().mockResolvedValue({ data: {} })
			};

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			const achievementCalls = client.query.mock.calls
				.map(call => call[0])
				.filter(call => call?.variables?.loanPurchasesLimit != null);

			expect(achievementCalls).toHaveLength(2);
			expect(achievementCalls[0].variables).toMatchObject({ loanPurchasesLimit: 20 });
			expect(achievementCalls[1].variables).toMatchObject({ loanPurchasesLimit: 20 });
		});

		it('prefetches the recap of the goal when the link opens the goal recap', async () => {
			const goal = {
				goalName: 'goal-climate-action',
				category: 'climate-action',
				dateStarted: `${CURRENT_YEAR}-02-01T00:00:00.000Z`,
				status: 'in-progress',
			};
			const preferences = JSON.stringify({ goals: [goal] });
			const client = {
				query: vi.fn().mockResolvedValue({ data: { my: { userPreferences: { preferences } } } })
			};

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: { goTo: 'goal-recap' } } });

			const recapCall = client.query.mock.calls
				.map(call => call[0])
				.find(call => call?.variables?.achievementId);
			expect(recapCall.variables).toEqual({ achievementId: 'climate-action', year: CURRENT_YEAR });
		});

		it('prefetches the support-all yearly loan count so goal cards can server-render', async () => {
			const client = {
				query: vi.fn().mockResolvedValue({ data: {} })
			};

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			const yearOnlyCalls = client.query.mock.calls
				.map(call => call[0])
				.filter(call => call?.variables?.year != null && call?.variables?.loanPurchasesLimit == null)
				.filter(call => call.query !== loanStatsByYearQuery);

			expect(yearOnlyCalls).toHaveLength(1);
			expect(yearOnlyCalls[0].variables).toEqual({ year: new Date().getFullYear() });
		});

		it('prefetches last year\'s total loans for the default category experiment copy', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			expect(client.query).toHaveBeenCalledWith({
				query: loanStatsByYearQuery,
				variables: { year: LAST_YEAR },
			});
		});

		it('prefetches the goal years the route goalDate previews', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: { goalDate: '2031-02-01' } } });

			const years = client.query.mock.calls
				.map(call => call[0])
				.filter(call => call?.variables?.year != null);
			const achievementYears = years.filter(call => call.variables.loanPurchasesLimit != null);
			const lendingStatsYears = years.filter(call => (
				call.variables.loanPurchasesLimit == null && call.query !== loanStatsByYearQuery
			));
			expect(years.find(call => call.query === loanStatsByYearQuery).variables).toEqual({ year: 2030 });
			expect(achievementYears.map(call => call.variables.year)).toEqual([2030, 2031]);
			expect(lendingStatsYears.map(call => call.variables)).toEqual([{ year: 2031 }]);
		});

		it('prefetches the goal years for the date saved in the cookie', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };
			const cookieStore = { get: name => (name === GOAL_DATE_COOKIE ? '2031-02-01' : undefined) };

			await MyKivaPage.apollo.preFetch({}, client, { cookieStore, route: { query: {} } });

			const years = client.query.mock.calls
				.map(call => call[0])
				.filter(call => call?.variables?.year != null);
			expect(years.find(call => call.query === loanStatsByYearQuery).variables).toEqual({ year: 2030 });
		});

		it('prefetches the fundraisers row experiment assignment', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			const experimentIds = client.query.mock.calls
				.map(call => call[0]?.variables?.id)
				.filter(Boolean);

			expect(experimentIds).toContain('mykiva_fundraisers_row');
		});

		it('prefetches the holiday fundraiser card experiment assignment', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			const experimentIds = client.query.mock.calls
				.map(call => call[0]?.variables?.id)
				.filter(Boolean);

			expect(experimentIds).toContain('holiday_fundraiser_card');
		});

		it('prefetches the parents entrypoint experiment assignment', async () => {
			const client = { query: vi.fn().mockResolvedValue({ data: {} }) };

			await MyKivaPage.apollo.preFetch({}, client, { route: { query: {} } });

			const experimentIds = client.query.mock.calls
				.map(call => call[0]?.variables?.id)
				.filter(Boolean);

			expect(experimentIds).toContain('parents_entrypoint');
		});

		// Regression: this was route-gated to /mykiva/next-steps, but both routes resolve to
		// this same component, so Vue patches it in place and created() -> fetchMyKivaData()
		// never re-runs. regionsData then stayed empty from the /mykiva render and the
		// next-steps regions card appeared for lenders who had already lent everywhere.
		it('prefetches country facets on /mykiva too, not just on /mykiva/next-steps', async () => {
			const operationsFor = async path => {
				const client = { query: vi.fn().mockResolvedValue({ data: {} }) };
				await MyKivaPage.apollo.preFetch({}, client, { route: { path, query: {} } });
				return client.query.mock.calls.map(call => call[0].query);
			};

			const onMyKiva = await operationsFor('/mykiva');
			const onNextSteps = await operationsFor('/mykiva/next-steps');

			expect(onMyKiva).toContain(countryListQuery);
			expect(onMyKiva).toHaveLength(onNextSteps.length);
		});
	});

	describe('mounted', () => {
		it('does not recompute fresh progress during mounted goals maintenance', async () => {
			const applyMyKivaFreshProgress = vi.fn();
			const renewAnnualGoal = vi.fn().mockResolvedValue({
				showRenewedAnnualGoalToast: false,
				expiredGoals: [],
			});
			const fixIncorrectlyCompletedGoals = vi.fn().mockResolvedValue({ wasFixed: false });
			const context = {
				apollo: {
					watchQuery: vi.fn(() => ({
						subscribe: vi.fn(),
					}))
				},
				$route: { query: {} },
				loadGoalData: vi.fn().mockResolvedValue(),
				applyMyKivaFreshProgress,
				renewAnnualGoal,
				fixIncorrectlyCompletedGoals,
				setHideGoalCardPreference: vi.fn().mockResolvedValue(),
				setupGoalDefaultCategoryExpIfShown: vi.fn(),
				goalRefreshKey: 0,
				userInfo: {},
			};

			await MyKivaPage.mounted.call(context);

			expect(applyMyKivaFreshProgress).not.toHaveBeenCalled();
			expect(renewAnnualGoal).toHaveBeenCalledTimes(1);
			// No date of its own: useGoalData renews for the goalDate preview's year, if any.
			expect(renewAnnualGoal).toHaveBeenCalledWith();
			expect(fixIncorrectlyCompletedGoals).toHaveBeenCalledTimes(1);
			expect(context.loadGoalData).toHaveBeenCalledWith(
				expect.objectContaining({ checkMyKivaCompletedGoalAfterLoad: true })
			);
		});

		it('names the previewed goal year in the renewal toast and the goal load', async () => {
			const context = {
				apollo: {
					watchQuery: vi.fn(() => ({
						subscribe: vi.fn(),
					}))
				},
				$showTipMsg: vi.fn(),
				$refs: { goalRenewalToast: { show: vi.fn() } },
				loadGoalData: vi.fn().mockResolvedValue(),
				applyMyKivaFreshProgress: vi.fn(),
				renewAnnualGoal: vi.fn().mockResolvedValue({
					showRenewedAnnualGoalToast: true,
					expiredGoals: [{ goalName: 'goal-2030' }],
				}),
				fixIncorrectlyCompletedGoals: vi.fn().mockResolvedValue({ wasFixed: false }),
				setHideGoalCardPreference: vi.fn().mockResolvedValue(),
				setupGoalDefaultCategoryExpIfShown: vi.fn(),
				goalRefreshKey: 0,
				userInfo: {},
				goalNow: new Date(2031, 0, 15),
				goalYear: 2031,
				lastGoalYear: 2030,
			};

			await MyKivaPage.mounted.call(context);

			expect(context.$refs.goalRenewalToast.show).toHaveBeenCalledWith(
				expect.stringContaining('Your 2030 goal is complete. Set one for 2031 to keep growing your impact.'),
			);
			expect(context.loadGoalData).toHaveBeenCalledWith(expect.objectContaining({ year: 2031 }));
		});
	});

	describe('created', () => {
		describe('parents entrypoint experiment', () => {
			const runCreatedWithParentsVersion = (version, initialEnabled) => {
				const context = {
					fetchMyKivaData: vi.fn(),
					readTieredAchievementsFromCache: vi.fn().mockReturnValue([]),
					applyMyKivaFreshProgress: vi.fn(),
					hydrateGoalDataFromCache: vi.fn(),
					setupGoalDefaultCategoryExpIfShown: vi.fn(),
					readContentfulSlides: vi.fn().mockReturnValue([]),
					readContentfulBadgeData: vi.fn().mockReturnValue([]),
					parentsEntrypointEnabled: initialEnabled,
					apollo: {
						readFragment: vi.fn(({ id }) => (id === 'Experiment:parents_entrypoint'
							? { id: 'parents_entrypoint', version }
							: undefined)),
						readQuery: vi.fn().mockReturnValue(null),
					},
					cookieStore: {
						get: vi.fn().mockReturnValue(undefined),
					},
					$route: { query: {} },
					$kvTrackEvent: vi.fn(),
					goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
					...goalNowState(),
				};

				MyKivaPage.created.call(context);
				return context;
			};

			it.each([
				['b', true],
				['a', false],
			])('sets the parents entrypoint for version %s to %s', (version, enabled) => {
				// Start opposite so the assertion proves the write
				const context = runCreatedWithParentsVersion(version, !enabled);

				expect(context.parentsEntrypointEnabled).toBe(enabled);
			});

			it('leaves exposure tracking to the header', () => {
				const context = runCreatedWithParentsVersion('b', false);

				const parentsCalls = context.$kvTrackEvent.mock.calls.filter(call => call[1] === 'EXP-MP-3640-Dec2026');
				expect(parentsCalls).toEqual([]);
			});
		});

		it('loads tiered achievements from cache and applies fresh progress during created', () => {
			const heroTieredAchievements = [{ id: 'womens-equality', totalProgressToAchievement: 2 }];
			const currentYearTieredAchievements = [{ id: 'climate-action', totalProgressToAchievement: 1 }];
			const context = {
				fetchMyKivaData: vi.fn(),
				readTieredAchievementsFromCache: vi.fn()
					.mockReturnValueOnce(heroTieredAchievements)
					.mockReturnValueOnce(currentYearTieredAchievements),
				applyMyKivaFreshProgress: vi.fn(),
				hydrateGoalDataFromCache: vi.fn(),
				setupGoalDefaultCategoryExpIfShown: vi.fn(),
				readContentfulSlides: vi.fn().mockReturnValue([]),
				readContentfulBadgeData: vi.fn().mockReturnValue([]),
				heroTieredAchievements: [],
				currentYearTieredAchievements: [],
				apollo: {
					readFragment: vi.fn().mockReturnValue(undefined),
					readQuery: vi.fn().mockReturnValue(null),
				},
				cookieStore: {
					get: vi.fn().mockReturnValue(undefined),
				},
				$route: { query: {} },
				$kvTrackEvent: vi.fn(),
				goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
				...goalNowState(),
			};

			MyKivaPage.created.call(context);

			expect(context.fetchMyKivaData).toHaveBeenCalledTimes(1);
			expect(context.readTieredAchievementsFromCache).toHaveBeenCalledTimes(2);
			expect(context.heroTieredAchievements).toEqual(heroTieredAchievements);
			expect(context.currentYearTieredAchievements).toEqual(currentYearTieredAchievements);
			expect(context.applyMyKivaFreshProgress).toHaveBeenCalledTimes(1);
			expect(context.readTieredAchievementsFromCache.mock.invocationCallOrder[0])
				.toBeLessThan(context.applyMyKivaFreshProgress.mock.invocationCallOrder[0]);
		});

		it('hydrates goal state from the cache with the optimistic loan adjustments included', () => {
			const currentYearTieredAchievements = [{ id: 'climate-action', totalProgressToAchievement: 1 }];
			const transactions = [{ type: 'loan_purchase', loan: { id: 7 } }];
			const recentTransactionLoans = [{ id: 7 }];
			const context = {
				fetchMyKivaData: vi.fn(),
				readTieredAchievementsFromCache: vi.fn()
					.mockReturnValueOnce([])
					.mockReturnValueOnce(currentYearTieredAchievements),
				applyMyKivaFreshProgress: vi.fn(),
				hydrateGoalDataFromCache: vi.fn(),
				setupGoalDefaultCategoryExpIfShown: vi.fn(),
				readContentfulSlides: vi.fn().mockReturnValue([]),
				readContentfulBadgeData: vi.fn().mockReturnValue([]),
				heroTieredAchievements: [],
				currentYearTieredAchievements: [],
				recentTransactionLoans,
				transactions,
				apollo: {
					readFragment: vi.fn().mockReturnValue(undefined),
					readQuery: vi.fn().mockReturnValue(null),
				},
				cookieStore: {
					get: vi.fn().mockReturnValue(undefined),
				},
				$route: { query: {} },
				$kvTrackEvent: vi.fn(),
				goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
				...goalNowState(),
			};

			MyKivaPage.created.call(context);

			expect(context.hydrateGoalDataFromCache).toHaveBeenCalledWith({
				tieredAchievements: currentYearTieredAchievements,
				freshProgressLoans: recentTransactionLoans,
				transactions,
				year: CURRENT_YEAR,
			});
			expect(context.readTieredAchievementsFromCache.mock.calls).toEqual([[LAST_YEAR], [CURRENT_YEAR]]);
			// applyMyKivaFreshProgress is what populates recentTransactionLoans, which is
			// passed straight into the hydration above. Called the other way round, hydration
			// gets an empty array and renders progress short by any just-purchased loan the
			// achievement service has not attributed yet.
			expect(context.applyMyKivaFreshProgress.mock.invocationCallOrder[0])
				.toBeLessThan(context.hydrateGoalDataFromCache.mock.invocationCallOrder[0]);
		});

		it('wires heroSlides and heroBadgeContentfulData from the isolated Contentful readers', () => {
			const slides = [{ fields: { slides: [] } }];
			const badgeData = [{ id: 'womens-equality' }];
			const context = {
				fetchMyKivaData: vi.fn(),
				readTieredAchievementsFromCache: vi.fn()
					.mockReturnValueOnce([])
					.mockReturnValueOnce([]),
				applyMyKivaFreshProgress: vi.fn(),
				hydrateGoalDataFromCache: vi.fn(),
				setupGoalDefaultCategoryExpIfShown: vi.fn(),
				readContentfulSlides: vi.fn().mockReturnValue(slides),
				readContentfulBadgeData: vi.fn().mockReturnValue(badgeData),
				heroTieredAchievements: [],
				currentYearTieredAchievements: [],
				heroBadgeContentfulData: [],
				apollo: {
					readFragment: vi.fn().mockReturnValue(undefined),
					readQuery: vi.fn().mockReturnValue(null),
				},
				cookieStore: {
					get: vi.fn().mockReturnValue(undefined),
				},
				$route: { query: {} },
				$kvTrackEvent: vi.fn(),
				goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
				...goalNowState(),
			};

			MyKivaPage.created.call(context);

			expect(context.heroSlides).toEqual(slides);
			expect(context.heroBadgeContentfulData).toEqual(badgeData);
		});

		it('sets the default category experiment state from the cache', () => {
			const context = {
				fetchMyKivaData: vi.fn(),
				readTieredAchievementsFromCache: vi.fn().mockReturnValue([]),
				applyMyKivaFreshProgress: vi.fn(),
				hydrateGoalDataFromCache: vi.fn(),
				setupGoalDefaultCategoryExpIfShown: MyKivaPage.methods.setupGoalDefaultCategoryExpIfShown,
				userHasGoal: false,
				goalInReviewInProgressStart: null,
				readContentfulSlides: vi.fn().mockReturnValue([]),
				readContentfulBadgeData: vi.fn().mockReturnValue([]),
				apollo: {
					readFragment: vi.fn(({ id }) => (id === 'Experiment:goal_default_category'
						? { id: 'goal_default_category', version: 'b' }
						: undefined)),
					readQuery: vi.fn().mockReturnValue({ my: { lendingStats: { loanStatsByYear: { count: 12 } } } }),
				},
				cookieStore: {
					get: vi.fn().mockReturnValue(undefined),
				},
				$route: { query: {} },
				$kvTrackEvent: vi.fn(),
				goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
				...goalNowState(),
			};

			MyKivaPage.created.call(context);

			expect(context.goalDefaultCategoryExp.chooseAsIGoDefault).toBe(true);
			expect(context.goalDefaultCategoryExp.peopleLoansLastYear).toBe(12);
			expect(context.apollo.readQuery).toHaveBeenCalledWith({
				query: loanStatsByYearQuery,
				variables: { year: LAST_YEAR },
			});
		});
	});
});
