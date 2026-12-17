/* eslint-disable import/no-extraneous-dependencies */
import { mount } from '@vue/test-utils';
import { nextTick, ref } from 'vue';
import { routerKey } from 'vue-router';
import useGoalInReview, { preFetchGoalInReview, useGoalRecapEntryPoint } from '#src/composables/useGoalInReview';

const getGoalSummary = vi.fn();

// Only the two categories the summaries below use; the real list has six.
const getCategories = vi.fn(() => [
	{ badgeId: 'support-all', name: 'Choose as I go' },
	{ badgeId: 'climate-action', name: 'Climate Action' },
]);

const getCtaHref = vi.fn(() => '/lend/filter?header=finish');

// Only the composable is stubbed; the recap decisions read the real GOAL_STATUS.
vi.mock('#src/composables/useGoalData', async importOriginal => ({
	...await importOriginal(),
	default: () => ({
		getGoalSummary,
		getCategories,
		getCtaHref,
		loadPreferences: () => Promise.resolve({ goals: [] }),
	}),
}));

const supportAllSummary = {
	goalName: '2027 impact goal',
	category: 'support-all',
	status: 'completed',
	count: 14,
	borrowerCount: 14,
	amount: 1025,
	percent: 100,
};

const climateSummary = {
	goalName: '2027 climate goal',
	category: 'climate-action',
	status: 'in-progress',
	dateStarted: '2027-10-01',
	target: 4,
	count: 100,
	borrowerCount: 100,
	amount: null,
	percent: 100,
};

const monolithExtras = {
	transactionSessionCount: 6,
	sectors: [{ sector: { id: 1, name: 'Agriculture' }, loanCount: 8 }],
	countries: [{ id: 1, name: 'Kenya' }],
	loans: [{ id: 1, name: 'Aminata', image: { hash: 'hash-1' } }],
};

const makeApollo = ({ goalInReview = null } = {}) => ({
	query: vi.fn(({ query }) => {
		const name = query?.definitions?.[0]?.name?.value;
		if (name === 'goalInReviewLender') {
			return Promise.resolve({
				data: { my: { userAccount: { firstName: 'Alexandra' }, lendingStats: { amountLentPercentile: 92 } } },
			});
		}
		return Promise.resolve({ data: { goalInReview } });
	}),
});

describe('useGoalInReview', () => {
	beforeEach(() => {
		getGoalSummary.mockReset();
		getGoalSummary.mockResolvedValue({ ...supportAllSummary, ...monolithExtras });
	});

	describe('the default target year', () => {
		const loadDefaultYear = async router => {
			let composable;
			mount({
				template: '<div />',
				setup() {
					composable = useGoalInReview({ apollo: makeApollo() });
					return {};
				},
			}, { global: { provide: router ? { [routerKey]: router } : {} } });
			return (await composable.loadGoalInReview()).year;
		};

		afterEach(() => {
			vi.useRealTimers();
		});

		it('defaults the target year from the clock', async () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2028-03-01T12:00:00'));

			expect(await loadDefaultYear({ currentRoute: ref({ query: {} }) })).toBe(2028);
		});

		it('defaults the target year from the route goalDate', async () => {
			// Read as local noon, so a Jan 1 date keeps its year in any timezone (MP-3143).
			const router = { currentRoute: ref({ query: { goalDate: '2031-01-01' } }) };

			expect(await loadDefaultYear(router)).toBe(2031);
		});

		it('defaults to the clock rather than failing when there is no router', async () => {
			vi.useFakeTimers({ toFake: ['Date'] });
			vi.setSystemTime(new Date('2028-03-01T12:00:00'));

			expect(await loadDefaultYear(null)).toBe(2028);
		});
	});

	it('loads the recap payload for the requested year', async () => {
		const composable = useGoalInReview({ apollo: makeApollo() });

		const result = await composable.loadGoalInReview({ year: 2027 });

		expect(result.year).toBe(2027);
		expect(result.firstName).toBe('Alexandra');
		expect(result.lifetimePercentile).toBe(92);
		expect(composable.goalInReviewData.value).toBe(result);
		expect(composable.isEligible.value).toBe(true);
		expect(composable.loading.value).toBe(false);
	});

	it('defaults to the current recap year', async () => {
		const { loadGoalInReview } = useGoalInReview({ apollo: makeApollo() });

		const result = await loadGoalInReview();

		expect(result.year).toBe(new Date().getFullYear());
	});

	it('derives the slide 1 stats from the goal summary', async () => {
		const { loadGoalInReview } = useGoalInReview({ apollo: makeApollo() });

		const result = await loadGoalInReview({ year: 2027 });

		expect(result.loanStats).toEqual({ totalLent: 1025, borrowers: 14, percentComplete: 100 });
	});

	it('merges the monolith extras onto the summary for support-all goals', async () => {
		const { loadGoalInReview } = useGoalInReview({ apollo: makeApollo() });

		const result = await loadGoalInReview({ year: 2027 });

		expect(result.goalSummary.countries).toEqual(monolithExtras.countries);
		expect(result.goalSummary.sectors).toEqual(monolithExtras.sectors);
		expect(result.goalLoans).toEqual(monolithExtras.loans);
	});

	describe('category goals', () => {
		// The monolith only computes support-all, so my.goalSummary is null here and the
		// summary has to come from achievements-service via useGoalData.
		const apolloForCategoryGoal = () => makeApollo({
			goalInReview: {
				id: '1#climate-action#2027',
				count: 100,
				transactionSessionCount: 7,
				photos: [
					{ id: 1, name: 'Before the goal' },
					{ id: 2, name: 'Siti' },
					{ id: 3, name: 'Aminata' },
				],
				stats: [
					{ id: 1, sector: { id: 9, name: 'Agriculture' }, geocode: { country: { id: 1, name: 'Kenya' } } },
					{ id: 2, sector: { id: 9, name: 'Agriculture' }, geocode: { country: { id: 1, name: 'Kenya' } } },
					{ id: 3, sector: { id: 8, name: 'Retail' }, geocode: { country: { id: 2, name: 'Peru' } } },
				],
			},
		});

		beforeEach(() => {
			getGoalSummary.mockResolvedValue(climateSummary);
		});

		it('is eligible for a climate-action goal even without a monolith summary', async () => {
			const composable = useGoalInReview({ apollo: apolloForCategoryGoal() });

			const result = await composable.loadGoalInReview({ year: 2027 });

			expect(result.isEligible).toBe(true);
			expect(result.goalSummary.category).toBe('climate-action');
		});

		it('asks for the goal\'s own category and year', async () => {
			const apollo = apolloForCategoryGoal();
			const { loadGoalInReview } = useGoalInReview({ apollo });

			await loadGoalInReview({ year: 2027 });

			const call = apollo.query.mock.calls
				.map(([options]) => options)
				.find(({ query }) => query?.definitions?.[0]?.name?.value === 'goalInReview');
			expect(call).toBeDefined();
			expect(call.variables).toEqual({ achievementId: 'climate-action', year: 2027 });
		});

		it('asks for the recap while the lender query is still loading', async () => {
			const apollo = apolloForCategoryGoal();
			const answerQuery = apollo.query.getMockImplementation();
			apollo.query.mockImplementation(options => (
				options.query?.definitions?.[0]?.name?.value === 'goalInReviewLender'
					? new Promise(() => {})
					: answerQuery(options)
			));
			const { loadGoalInReview } = useGoalInReview({ apollo });

			loadGoalInReview({ year: 2027 });
			await vi.waitFor(() => {
				const asked = apollo.query.mock.calls.map(([{ query }]) => query?.definitions?.[0]?.name?.value);
				expect(asked).toContain('goalInReview');
			});
		});

		it('reads the recap the page prefetched instead of requesting it again', async () => {
			const apollo = apolloForCategoryGoal();
			const { loadGoalInReview } = useGoalInReview({ apollo });

			await loadGoalInReview({ year: 2027, fetchPolicy: 'cache-first' });

			const policies = Object.fromEntries(apollo.query.mock.calls
				.map(([options]) => [options.query?.definitions?.[0]?.name?.value, options.fetchPolicy]));
			expect(policies.goalInReview).toBe('cache-first');
			expect(policies.goalInReviewLender).toBe('cache-first');
		});

		it('reports the whole year rather than capping at the goal target', async () => {
			const { loadGoalInReview } = useGoalInReview({ apollo: apolloForCategoryGoal() });

			const result = await loadGoalInReview({ year: 2027 });

			// 100 loans against a target of 4
			expect(result.loanStats).toEqual({ totalLent: null, borrowers: 100, percentComplete: 100 });
		});

		it('takes the borrower photos from the recap, oldest first', async () => {
			const { loadGoalInReview } = useGoalInReview({ apollo: apolloForCategoryGoal() });

			const result = await loadGoalInReview({ year: 2027 });

			expect(result.goalLoans.map(loan => loan.name)).toEqual(['Before the goal', 'Siti', 'Aminata']);
		});

		it('derives the map and chart from the recap, and leaves the monolith loan list empty', async () => {
			const { loadGoalInReview } = useGoalInReview({ apollo: apolloForCategoryGoal() });

			const result = await loadGoalInReview({ year: 2027 });

			expect(result.goalSummary.countries).toEqual([{ id: 1, name: 'Kenya' }, { id: 2, name: 'Peru' }]);
			expect(result.goalSummary.sectors).toEqual([
				{ sector: { id: 9, name: 'Agriculture' }, loanCount: 2 },
				{ sector: { id: 8, name: 'Retail' }, loanCount: 1 },
			]);
			// my.goalSummary.loans is support-all only, so nothing fills it here
			expect(result.goalSummary.loans).toEqual([]);
		});

		it('builds the finish-goal href from the loaded recap via the goal cards\' getCtaHref', async () => {
			const router = { currentRoute: { value: { path: '/mykiva' } } };
			const { loadGoalInReview, getFinishGoalHref } = useGoalInReview({ apollo: apolloForCategoryGoal() });

			await loadGoalInReview({ year: 2027 });

			expect(getFinishGoalHref(router)).toBe('/lend/filter?header=finish');
			expect(getCtaHref).toHaveBeenCalledWith(4, 'climate-action', router, expect.any(Number));
		});
	});

	it('skips the achievements query for support-all, which reads none of it', async () => {
		const apollo = makeApollo();
		const { loadGoalInReview } = useGoalInReview({ apollo });

		await loadGoalInReview({ year: 2027 });

		const queried = apollo.query.mock.calls
			.map(([{ query }]) => query?.definitions?.[0]?.name?.value);
		expect(queried).not.toContain('goalInReview');
	});

	it('is not eligible without a goal', async () => {
		getGoalSummary.mockResolvedValue(null);
		const composable = useGoalInReview({ apollo: makeApollo() });

		const result = await composable.loadGoalInReview({ year: 2027 });

		expect(result.isEligible).toBe(false);
		expect(composable.isEligible.value).toBe(false);
	});

	it('settles loading and stays ineligible when the queries fail', async () => {
		getGoalSummary.mockRejectedValue(new Error('network'));
		const composable = useGoalInReview({ apollo: makeApollo() });

		const result = await composable.loadGoalInReview({ year: 2027 });

		expect(result.isEligible).toBe(false);
		expect(result.goalSummary).toBeNull();
		expect(composable.loading.value).toBe(false);
	});

	describe('opening the recap again in the same page load', () => {
		it('reuses the loaded recap instead of querying again', async () => {
			const apollo = makeApollo();
			const composable = useGoalInReview({ apollo });
			const first = await composable.loadGoalInReview({ year: 2027 });
			apollo.query.mockClear();
			getGoalSummary.mockClear();

			const second = await composable.loadGoalInReview({ year: 2027 });

			expect(second).toEqual(first);
			expect(composable.goalInReviewData.value).toEqual(first);
			expect(apollo.query).not.toHaveBeenCalled();
			expect(getGoalSummary).not.toHaveBeenCalled();
		});

		it('shares one load between clicks that land before it settles', async () => {
			const composable = useGoalInReview({ apollo: makeApollo() });

			await Promise.all([
				composable.loadGoalInReview({ year: 2027 }),
				composable.loadGoalInReview({ year: 2027 }),
			]);

			expect(getGoalSummary).toHaveBeenCalledTimes(1);
		});

		it('loads a different year afresh', async () => {
			const composable = useGoalInReview({ apollo: makeApollo() });
			await composable.loadGoalInReview({ year: 2027 });

			const result = await composable.loadGoalInReview({ year: 2026 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
			expect(result.year).toBe(2026);
		});

		it('tries again after the lender query failed', async () => {
			const apollo = makeApollo();
			apollo.query.mockRejectedValueOnce(new Error('network'));
			const composable = useGoalInReview({ apollo });
			await composable.loadGoalInReview({ year: 2027 });

			const retry = await composable.loadGoalInReview({ year: 2027 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
			expect(retry.firstName).toBe('Alexandra');
		});

		it('tries again after a load that came back ineligible', async () => {
			getGoalSummary.mockResolvedValueOnce(null);
			const composable = useGoalInReview({ apollo: makeApollo() });
			await composable.loadGoalInReview({ year: 2027 });

			const retry = await composable.loadGoalInReview({ year: 2027 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
			expect(retry.isEligible).toBe(true);
		});

		it('tries again after the category names failed to load', async () => {
			const apollo = makeApollo();
			const answer = apollo.query.getMockImplementation();
			apollo.query.mockImplementation(options => (
				options.query?.definitions?.[0]?.name?.value === 'contentfulEntries'
					? Promise.reject(new Error('network'))
					: answer(options)
			));
			const composable = useGoalInReview({ apollo });
			await composable.loadGoalInReview({ year: 2027 });
			apollo.query.mockImplementation(answer);

			await composable.loadGoalInReview({ year: 2027 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
		});

		it('tries again after the recap query itself failed', async () => {
			getGoalSummary.mockResolvedValue(climateSummary);
			const apollo = makeApollo();
			const answer = apollo.query.getMockImplementation();
			apollo.query.mockImplementation(options => (
				options.query?.definitions?.[0]?.name?.value === 'goalInReview'
					? Promise.reject(new Error('network'))
					: answer(options)
			));
			const composable = useGoalInReview({ apollo });
			await composable.loadGoalInReview({ year: 2027 });
			apollo.query.mockImplementation(answer);

			await composable.loadGoalInReview({ year: 2027 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
		});

		it('tries again after a load that threw', async () => {
			getCategories.mockImplementationOnce(() => { throw new Error('boom'); });
			const composable = useGoalInReview({ apollo: makeApollo() });
			await expect(composable.loadGoalInReview({ year: 2027 })).rejects.toThrow('boom');

			const retry = await composable.loadGoalInReview({ year: 2027 });

			expect(retry.isEligible).toBe(true);
			expect(getGoalSummary).toHaveBeenCalledTimes(2);
		});

		it('does not share loads between composable instances', async () => {
			await useGoalInReview({ apollo: makeApollo() }).loadGoalInReview({ year: 2027 });

			await useGoalInReview({ apollo: makeApollo() }).loadGoalInReview({ year: 2027 });

			expect(getGoalSummary).toHaveBeenCalledTimes(2);
		});
	});

	const THIS_YEAR = new Date().getFullYear();

	const goalOf = (status, year = THIS_YEAR) => ({
		goalName: `${year} impact goal`,
		status,
		dateStarted: `${year}-02-01T00:00:00.000Z`,
	});

	// Stands in for useGoalData; findMostRecentActiveGoal has its own spec.
	const goalDataWith = ({
		goal = null,
		goals = goal ? [goal] : [],
		hasViewed = false,
		announced = true,
	} = {}) => ({
		findMostRecentActiveGoal: list => list[0] ?? null,
		getCategories,
		getCtaHref,
		getGoalSummary,
		hasViewedGoalRecapForYear: () => hasViewed,
		hideGoalCard: ref(announced),
		loadPreferences: vi.fn(() => Promise.resolve({ goals })),
		setGoalRecapViewedPreference: vi.fn(),
		hasSubmittedGoalFeedbackForYear: () => false,
		setGoalFeedbackSubmittedPreference: vi.fn(),
	});

	describe('the goal the recap is for', () => {
		const LAST_YEAR = THIS_YEAR - 1;

		it('reaches a goal that expired, which the active-goal default drops', async () => {
			const goal = { ...goalOf('expired', LAST_YEAR), loansTowardGoal: 14 };
			const { loadGoalInReview } = useGoalInReview({ apollo: makeApollo(), goalData: goalDataWith({ goal }) });

			await loadGoalInReview({ year: LAST_YEAR });

			expect(getGoalSummary).toHaveBeenCalledWith(goal.goalName, { withProgress: false });
		});

		it('reaches a goal completed in an earlier year', async () => {
			const goal = goalOf('completed', LAST_YEAR);
			const { loadGoalInReview } = useGoalInReview({ apollo: makeApollo(), goalData: goalDataWith({ goal }) });

			await loadGoalInReview({ year: LAST_YEAR });

			expect(getGoalSummary).toHaveBeenCalledWith(goal.goalName, { withProgress: false });
		});

		it('picks the year asked for, not the goal that happens to be active', async () => {
			const lastYear = goalOf('completed', LAST_YEAR);
			const thisYear = goalOf('in-progress');
			const { loadGoalInReview } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goals: [thisYear, lastYear] }),
			});

			await loadGoalInReview({ year: LAST_YEAR });

			expect(getGoalSummary).toHaveBeenCalledWith(lastYear.goalName, { withProgress: false });
		});

		it('leaves the choice to the active-goal default when no goal ran that year', async () => {
			const { loadGoalInReview } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goal: goalOf('completed') }),
			});

			await loadGoalInReview({ year: LAST_YEAR });

			expect(getGoalSummary).toHaveBeenCalledWith(undefined, { withProgress: false });
		});
	});

	describe('opening the recap by itself', () => {
		const dayOffset = days => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

		it('loads the recap and opens it for a completed goal', async () => {
			const apollo = makeApollo();
			const { loadAutoOpenRecap } = useGoalInReview({
				apollo,
				goalData: goalDataWith({ goal: goalOf('completed') }),
			});

			const result = await loadAutoOpenRecap({ enabled: true });

			expect(result).not.toBeNull();
			expect(getGoalSummary).toHaveBeenCalled();
		});

		it('hands over the recap while the seen flag is still saving', async () => {
			const goalData = goalDataWith({ goal: goalOf('completed') });
			goalData.setGoalRecapViewedPreference.mockReturnValue(new Promise(() => {}));
			const { loadAutoOpenRecap } = useGoalInReview({ apollo: makeApollo(), goalData });

			const result = await Promise.race([
				loadAutoOpenRecap({ enabled: true }),
				new Promise(resolve => { setTimeout(() => resolve('still waiting'), 200); }),
			]);

			expect(result).not.toBe('still waiting');
			expect(result).not.toBeNull();
		});

		it('stays shut when the goal turns out to have nothing to show', async () => {
			getGoalSummary.mockResolvedValue({ ...supportAllSummary, count: 0 });
			const { loadAutoOpenRecap } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goal: goalOf('completed') }),
			});

			const result = await loadAutoOpenRecap({ enabled: true });

			expect(result).toBeNull();
			expect(getGoalSummary).toHaveBeenCalled();
		});

		it.each([
			['the goal ran in a previous year', { goal: goalOf('completed', THIS_YEAR - 1) }],
			['the goal expired', { goal: goalOf('expired') }],
			['this is the visit that announces the win', { goal: goalOf('completed'), announced: false }],
			['the recap has already been seen', { goal: goalOf('completed'), hasViewed: true }],
			['there is no goal at all', {}],
		])('does not pay for the payload when %s', async (_, options) => {
			const apollo = makeApollo();
			const { loadAutoOpenRecap } = useGoalInReview({ apollo, goalData: goalDataWith(options) });

			const result = await loadAutoOpenRecap({ enabled: true });

			expect(result).toBeNull();
			expect(getGoalSummary).not.toHaveBeenCalled();
			expect(apollo.query).not.toHaveBeenCalled();
		});

		it('does not pay for the payload while an in-progress goal waits for its release date', async () => {
			const apollo = makeApollo();
			const { loadAutoOpenRecap } = useGoalInReview({
				apollo,
				goalData: goalDataWith({ goal: goalOf('in-progress') }),
			});

			const result = await loadAutoOpenRecap({ enabled: true, inProgressStartDate: dayOffset(30) });

			expect(result).toBeNull();
			expect(getGoalSummary).not.toHaveBeenCalled();
		});

		it('loads it once that release date has passed', async () => {
			const { loadAutoOpenRecap } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goal: goalOf('in-progress') }),
			});

			// The start of this year: a day earlier would be last year's date on Jan 1.
			const startOfYear = new Date(new Date().getFullYear(), 0, 1);
			const result = await loadAutoOpenRecap({ enabled: true, inProgressStartDate: startOfYear });

			expect(result).not.toBeNull();
			expect(getGoalSummary).toHaveBeenCalled();
		});

		it('counts as this visit\'s opening of that year', async () => {
			const { hasOpenedRecap, loadAutoOpenRecap } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goal: goalOf('completed') }),
			});

			const result = await loadAutoOpenRecap({ enabled: true });

			expect(hasOpenedRecap(result.year)).toBe(true);
		});

		it('does not count a recap that stayed shut', async () => {
			getGoalSummary.mockResolvedValue({ ...supportAllSummary, count: 0 });
			const { hasOpenedRecap, loadAutoOpenRecap } = useGoalInReview({
				apollo: makeApollo(),
				goalData: goalDataWith({ goal: goalOf('completed') }),
			});

			await loadAutoOpenRecap({ enabled: true });

			expect(hasOpenedRecap(THIS_YEAR)).toBe(false);
		});
	});

	describe('marking the recap seen', () => {
		const goalDataMarking = () => ({
			getCategories,
			getCtaHref,
			getGoalSummary,
			setGoalRecapViewedPreference: vi.fn(() => Promise.resolve()),
		});

		it('writes the seen flag and counts the year as opened', async () => {
			const goalData = goalDataMarking();
			const { hasOpenedRecap, markRecapViewed } = useGoalInReview({ apollo: makeApollo(), goalData });

			await markRecapViewed(2026);

			expect(goalData.setGoalRecapViewedPreference).toHaveBeenCalledWith(2026);
			expect(hasOpenedRecap(2026)).toBe(true);
			expect(hasOpenedRecap(2025)).toBe(false);
		});

		it('writes it once per year for the visit', async () => {
			const goalData = goalDataMarking();
			const { markRecapViewed } = useGoalInReview({ apollo: makeApollo(), goalData });

			await markRecapViewed(2026);
			await markRecapViewed(2026);
			await markRecapViewed(2025);

			expect(goalData.setGoalRecapViewedPreference).toHaveBeenCalledTimes(2);
		});

		it('shares one write between calls that overlap', async () => {
			const goalData = goalDataMarking();
			const { markRecapViewed } = useGoalInReview({ apollo: makeApollo(), goalData });

			await Promise.all([markRecapViewed(2026), markRecapViewed(2026)]);

			expect(goalData.setGoalRecapViewedPreference).toHaveBeenCalledTimes(1);
		});

		it('leaves the year unopened when the write throws, so the next opening tries again', async () => {
			const goalData = goalDataMarking();
			goalData.setGoalRecapViewedPreference.mockRejectedValueOnce(new Error('network'));
			const { hasOpenedRecap, markRecapViewed } = useGoalInReview({ apollo: makeApollo(), goalData });

			await expect(markRecapViewed(2026)).rejects.toThrow('network');

			expect(hasOpenedRecap(2026)).toBe(false);
		});
	});
});

describe('preFetchGoalInReview', () => {
	it('still waits for the preferences when the lender query fails', async () => {
		let preferencesLoaded = false;
		const client = {
			query: vi.fn(({ query }) => {
				if (query?.definitions?.[0]?.name?.value === 'goalInReviewLender') {
					return Promise.reject(new Error('network'));
				}
				return new Promise(resolve => {
					setTimeout(() => {
						preferencesLoaded = true;
						resolve({ data: { my: { userPreferences: { preferences: '{}' } } } });
					});
				});
			}),
		};

		await preFetchGoalInReview(client, 2027);

		expect(preferencesLoaded).toBe(true);
	});
});

describe('useGoalRecapEntryPoint', () => {
	const CURRENT_YEAR = new Date().getFullYear();

	// `announced` is the hideGoalCard preference; false means this is the announcing visit.
	const setupEntryPoint = ({
		enabled = true,
		goalStatus = 'completed',
		goalYear = CURRENT_YEAR,
		loansTowardGoal = 5,
		announced = true,
		hasViewedRecap = false,
		routeQuery = {},
	} = {}) => {
		const goalStatusRef = ref(goalStatus);
		const announcedRef = ref(announced);
		const viewedRef = ref(hasViewedRecap);
		const router = { currentRoute: ref({ query: routeQuery }) };
		let entryPoint;
		let askedForYear;
		mount({
			template: '<div />',
			setup() {
				entryPoint = useGoalRecapEntryPoint({
					enabled: ref(enabled),
					goalStatus: goalStatusRef,
					goalYear: ref(goalYear),
					loansTowardGoal: ref(loansTowardGoal),
					announced: announcedRef,
					// The composable picks the year and asks about it, so record which year
					// it asked for along with the answer.
					hasViewedRecap: year => {
						askedForYear = year;
						return viewedRef.value;
					},
				});
				return {};
			},
		}, { global: { provide: { [routerKey]: router } } });
		return {
			...entryPoint, goalStatusRef, announcedRef, viewedRef, askedForYear: () => askedForYear,
		};
	};

	describe('the visit that announces the completion', () => {
		it('offers no CTA, leaving the card to celebrate the win', () => {
			const { showRecapCta } = setupEntryPoint({ announced: false });

			expect(showRecapCta.value).toBe(false);
		});

		it('keeps the card on the page for the whole of that visit', () => {
			expect(setupEntryPoint({ announced: false }).keepGoalCardForRecap.value).toBe(true);
		});

		// Read live, the CTA would appear seconds after the confetti (MP-3175).
		it('does not offer the CTA when the preference is written mid-visit', async () => {
			const { announcedRef, showRecapCta } = setupEntryPoint({ announced: false });

			announcedRef.value = true;
			await nextTick();

			expect(showRecapCta.value).toBe(false);
		});
	});

	describe('the next visit', () => {
		it('offers the CTA and keeps the card that carries it', () => {
			const { keepGoalCardForRecap, showRecapCta } = setupEntryPoint();

			expect(showRecapCta.value).toBe(true);
			expect(keepGoalCardForRecap.value).toBe(true);
		});

		// Opening the recap marks it seen, which must not pull the card away underneath it.
		it('keeps the card when the recap is opened mid-visit', async () => {
			const entryPoint = setupEntryPoint();

			entryPoint.viewedRef.value = true;
			await nextTick();

			expect(entryPoint.keepGoalCardForRecap.value).toBe(true);
		});
	});

	describe('once the recap has been seen', () => {
		// The card has done its job. The Impact Progress row keeps a durable entry point.
		it('lets the card retire on the visit after', () => {
			const { keepGoalCardForRecap } = setupEntryPoint({ hasViewedRecap: true });

			expect(keepGoalCardForRecap.value).toBe(false);
		});

		it('still leaves the celebration alone on the announcing visit', () => {
			const entryPoint = setupEntryPoint({ announced: false, hasViewedRecap: true });

			expect(entryPoint.keepGoalCardForRecap.value).toBe(true);
		});
	});

	describe('with no recap to offer', () => {
		it('lets the card retire once the feature is off', () => {
			const { keepGoalCardForRecap, showRecapCta } = setupEntryPoint({ enabled: false });

			expect(showRecapCta.value).toBe(false);
			expect(keepGoalCardForRecap.value).toBe(false);
		});

		it('lets the card retire while the goal is still in progress', () => {
			expect(setupEntryPoint({ goalStatus: 'in-progress' }).keepGoalCardForRecap.value).toBe(false);
		});
	});

	describe('before the goal is known', () => {
		// A preference that has not arrived would read as mid-announcement for everyone.
		it('waits for the goal before deciding which visit this is', async () => {
			const entryPoint = setupEntryPoint({ goalStatus: null, announced: true });

			expect(entryPoint.announcedBeforeThisVisit.value).toBeNull();
			// The card holds its place rather than flickering out and back.
			expect(entryPoint.keepGoalCardForRecap.value).toBe(true);

			entryPoint.goalStatusRef.value = 'completed';
			await nextTick();

			expect(entryPoint.announcedBeforeThisVisit.value).toBe(true);
			expect(entryPoint.showRecapCta.value).toBe(true);
		});

		// The CTA is right as soon as the card can render it, not once the pop-up is ready.
		it('does not wait for the rest of the goal data', () => {
			expect(setupEntryPoint().showRecapCta.value).toBe(true);
		});
	});

	describe('the year it asks about', () => {
		afterEach(() => {
			window.history.pushState({}, '', '/');
		});

		it('asks about the year it resolved itself', () => {
			expect(setupEntryPoint().askedForYear()).toBe(CURRENT_YEAR);
		});

		it('asks about the year the route overrides to, which the server can read as well', () => {
			// One owner for the year, so no caller answers with a different one, and it comes
			// off the route so the server answers as the client does.
			expect(setupEntryPoint({ routeQuery: { goalDate: '2031-01-01' } }).askedForYear()).toBe(2031);
		});

		it('ignores a date in the address bar that the route does not carry', () => {
			window.history.pushState({}, '', '/?goalDate=2032-01-01');

			expect(setupEntryPoint().askedForYear()).toBe(CURRENT_YEAR);
		});
	});
});
