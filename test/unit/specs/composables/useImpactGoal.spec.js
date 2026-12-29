import { render } from '@testing-library/vue';
import { routeLocationKey, routerKey } from 'vue-router';
import {
	ApolloClient, ApolloLink, InMemoryCache, Observable,
} from '@apollo/client/core';
import { globalOptions, mockRouterObject } from '#src/../test/unit/specUtils';
import * as impactGoalModule from '#src/composables/useImpactGoal';
import { ID_SUPPORT_ALL, ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
import logFormatter from '#src/util/logFormatter';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesImpactGoal from '#src/../test/unit/fixtures/composables/UsesImpactGoal';

vi.mock('#src/util/logFormatter');
vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const YEAR = new Date().getFullYear();

const loan = (id, fields = {}) => ({ __typename: 'LoanPartner', id, ...fields });

const achievement = (id, progressForYear, loanIds = []) => ({
	__typename: 'TieredLendingAchievement',
	id,
	description: id,
	totalProgressToAchievement: progressForYear,
	progressForYear,
	loanPurchases: loanIds.map(loanId => ({
		__typename: 'LoanPurchase',
		loan: loan(loanId, {
			name: 'Borrower',
			image: {
				__typename: 'Image', id: loanId, hash: 'hash', url: 'url',
			},
		}),
	})),
	tiers: [],
});

const transaction = (loanId, loanFields = {}) => ({
	__typename: 'Transaction',
	category: 'loan',
	effectiveTime: new Date(Date.now() - 60 * 1000).toISOString(),
	createTime: new Date(Date.now() - 60 * 1000).toISOString(),
	loan: loan(loanId, {
		gender: 'female',
		tags: [],
		themes: [],
		geocode: { __typename: 'Geocode', country: { __typename: 'Country', id: 1, isoCode: 'KE' } },
		sector: { __typename: 'Sector', id: 1 },
		...loanFields,
	}),
});

const responses = ({
	category = ID_WOMENS_EQUALITY,
	progress = [achievement(ID_WOMENS_EQUALITY, 2, [100])],
	lastYearProgress = [achievement(ID_WOMENS_EQUALITY, 5, [101])],
	loansThisYear = 2,
	loansLastYear = 4,
	recapSetting = 'false',
	transactions = [],
} = {}) => ({
	useGoalDataQuery: () => ({
		my: {
			__typename: 'My',
			id: 1,
			userPreferences: {
				__typename: 'UserPreferences',
				id: 1,
				preferences: JSON.stringify({
					goals: [{
						category,
						target: 11,
						dateStarted: `${YEAR}-01-01T12:00:00.000Z`,
						status: 'in-progress',
					}],
				}),
			},
			loans: { __typename: 'LoanBasicCollection', totalCount: 30, values: [] },
		},
	}),
	UserAchievementProgress: ({ year }) => ({
		userAchievementProgress: {
			__typename: 'UserAchievements',
			id: 'achievements',
			lendingAchievements: [],
			tieredLendingAchievements: { [YEAR]: progress, [YEAR - 1]: lastYearProgress }[year],
		},
	}),
	loanStatsByYear: ({ year }) => {
		const count = { [YEAR]: loansThisYear, [YEAR - 1]: loansLastYear }[year];
		return {
			my: {
				__typename: 'My',
				id: 1,
				lendingStats: {
					__typename: 'LendingStats',
					id: 1,
					loanStatsByYear: count === null ? null : { __typename: 'LoanStatsByYear', amount: '0.00', count },
				},
			},
		};
	},
	uiConfigSetting: () => ({
		general: {
			__typename: 'General',
			uiConfigSetting: recapSetting === undefined
				? null
				: { __typename: 'Setting', key: 'ui.goal_in_review_enable', value: recapSetting },
		},
	}),
	freshProgressTransactions: () => ({
		my: {
			__typename: 'My',
			id: 1,
			transactions: { __typename: 'TransactionCollection', values: transactions },
		},
	}),
});

describe('useImpactGoal', () => {
	let intersectionObserver;
	let requests;
	let mutate;
	let trackEvent;

	const renderFixture = (answers = responses(), { experimentVersion = 'a', failing } = {}) => {
		requests = 0;
		const link = new ApolloLink(operation => new Observable(observer => {
			requests += 1;
			if (operation.operationName === failing) {
				observer.error(new Error('Network error'));
				return;
			}
			observer.next({ data: answers[operation.operationName](operation.variables) });
			observer.complete();
		}));
		const apollo = new ApolloClient({
			link,
			cache: new InMemoryCache({
				typePolicies: {
					UserAchievements: { keyFields: false },
					TieredLendingAchievement: { keyFields: false },
				},
			}),
			resolvers: {
				Query: {
					experiment: (_, { id }) => ({ __typename: 'Experiment', id, version: experimentVersion }),
				},
			},
		});
		mutate = vi.spyOn(apollo, 'mutate');
		trackEvent = vi.fn();
		const { getByTestId, unmount } = render(UsesImpactGoal, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					apollo,
					$kvTrackEvent: trackEvent,
					[routerKey]: mockRouterObject,
					[routeLocationKey]: mockRouterObject.currentRoute.value,
				},
			},
		});
		const text = testId => getByTestId(testId).textContent;
		return {
			unmount,
			loading: () => text('loading'),
			error: () => text('error'),
			goalCategory: () => text('goal-category'),
			goalProgress: () => text('goal-progress'),
			goalInReviewEnable: () => text('goal-in-review-enable'),
			chooseAsIGoDefault: () => text('choose-as-i-go-default'),
			peopleLoansLastYear: () => text('people-loans-last-year'),
			lastYearAchievements: () => JSON.parse(text('last-year-achievements')),
			totalLoans: () => text('total-loans'),
		};
	};

	const nearViewport = async () => {
		intersectionObserver.trigger();
		await flushPromises();
	};

	beforeEach(() => {
		intersectionObserver = mockIntersectionObserver();
	});

	afterEach(() => {
		intersectionObserver.restore();
		vi.clearAllMocks();
	});

	it('requests nothing until the section nears the viewport', async () => {
		const fixture = renderFixture();
		await flushPromises();

		expect(requests).toBe(0);
		expect(fixture.loading()).toBe('true');
	});

	it('hydrates the goal once every operation loads', async () => {
		const fixture = renderFixture();
		await nearViewport();

		expect(fixture.goalCategory()).toBe(ID_WOMENS_EQUALITY);
		expect(fixture.goalProgress()).toBe('2');
		expect(fixture.loading()).toBe('false');
		expect(fixture.error()).toBe('false');
	});

	it('requests each operation once however often it nears the viewport', async () => {
		renderFixture();
		await nearViewport();
		await nearViewport();

		expect(requests).toBe(7);
	});

	it('counts a just-made loan the achievement service hasn\'t indexed', async () => {
		const fixture = renderFixture(responses({ transactions: [transaction(200, { gender: 'female' })] }));
		await nearViewport();

		expect(fixture.goalProgress()).toBe('3');
	});

	it('reads choose-as-I-go progress from the year\'s loan stats', async () => {
		const fixture = renderFixture(responses({ category: ID_SUPPORT_ALL, loansThisYear: 7 }));
		await nearViewport();

		expect(fixture.goalProgress()).toBe('7');
		expect(fixture.error()).toBe('false');
	});

	it('reports an error rather than zero when choose-as-I-go stats are missing', async () => {
		const fixture = renderFixture(responses({ category: ID_SUPPORT_ALL, loansThisYear: null }));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.loading()).toBe('false');
		expect(logFormatter).toHaveBeenCalledWith(expect.stringContaining('hydrateFromCache'), 'error');
	});

	it('exposes last year\'s achievements', async () => {
		const lastYearProgress = [achievement(ID_WOMENS_EQUALITY, 5, [101]), achievement(ID_SUPPORT_ALL, 9)];
		const fixture = renderFixture(responses({ lastYearProgress }));
		await nearViewport();

		expect(fixture.lastYearAchievements()).toEqual(lastYearProgress);
	});

	it('exposes the lender\'s total loan count', async () => {
		const fixture = renderFixture();
		await nearViewport();

		expect(fixture.totalLoans()).toBe('30');
	});

	it('reads the recap setting', async () => {
		const enabled = renderFixture(responses({ recapSetting: 'true' }));
		await nearViewport();
		expect(enabled.goalInReviewEnable()).toBe('true');
		enabled.unmount();

		const missing = renderFixture(responses({ recapSetting: undefined }));
		await nearViewport();
		expect(missing.goalInReviewEnable()).toBe('false');
	});

	it('reads the default category variant without logging exposure', async () => {
		const fixture = renderFixture(responses({ loansLastYear: 4 }), { experimentVersion: 'b' });
		await nearViewport();

		expect(fixture.chooseAsIGoDefault()).toBe('true');
		expect(fixture.peopleLoansLastYear()).toBe('4');
		expect(trackEvent).not.toHaveBeenCalled();
	});

	it('reports an error when an operation fails', async () => {
		const fixture = renderFixture(responses(), { failing: 'freshProgressTransactions' });
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.loading()).toBe('false');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'useFreshProgressTransactions freshProgressTransactions',
		);
	});

	it('never writes', async () => {
		const fixture = renderFixture(
			responses({ transactions: [transaction(200)] }),
			{ experimentVersion: 'b' },
		);
		await nearViewport();

		expect(fixture.goalProgress()).toBe('3');
		expect(mutate).not.toHaveBeenCalled();
	});

	it('does not prefetch', () => {
		expect(impactGoalModule.preFetchOperations).toEqual([]);
	});
});
