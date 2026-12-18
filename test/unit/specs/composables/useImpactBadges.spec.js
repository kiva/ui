import { render } from '@testing-library/vue';
import {
	ApolloClient, ApolloLink, InMemoryCache, Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import { contentfulData } from '#src/../test/unit/fixtures/useBadgeDataMock';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesImpactBadges from '#src/../test/unit/fixtures/composables/UsesImpactBadges';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const TARGETS = [2, 5, 10, 20, 50, 100, 200];
const LIFETIME_IDS = ['womens-equality', 'refugee-equality', 'basic-needs', 'us-economic-equality', 'climate-action'];

const tieredAchievement = (id, { totalProgress = 0, loanPurchases = [] } = {}) => ({
	__typename: 'TieredLendingAchievement',
	id,
	description: id,
	totalProgressToAchievement: totalProgress,
	progressForYear: 0,
	loanPurchases,
	tiers: TARGETS.map(target => ({
		__typename: 'Tier',
		target,
		tierStatement: `${target} loans`,
		completedDate: null,
		learnMoreURL: 'https://www.kiva.org/',
	})),
});

const milestoneAchievement = (id, earnedAtDate) => ({
	__typename: 'LendingAchievement',
	id,
	description: id,
	milestoneProgress: [{
		__typename: 'MilestoneProgress',
		id: `${id}-milestone`,
		earnedAtDate,
		milestoneStatus: 'COMPLETE',
		progress: 1,
		target: 1,
	}],
});

const achievementsResponse = ({ women = {}, tiered } = {}) => ({
	userAchievementProgress: {
		__typename: 'UserAchievements',
		id: 'user-1',
		lendingAchievements: [
			milestoneAchievement('iwd-2024-challenge', '2024-03-08T12:00:00Z[UTC]'),
			milestoneAchievement('equity', '2024-02-01T12:00:00Z[UTC]'),
		],
		tieredLendingAchievements: tiered ?? [
			tieredAchievement('womens-equality', women),
			tieredAchievement('refugee-equality'),
			tieredAchievement('basic-needs'),
			tieredAchievement('us-economic-equality', { totalProgress: 5 }),
			tieredAchievement('climate-action'),
		],
	},
});

const transaction = (loanId, id) => ({
	__typename: 'Transaction',
	category: 'loan',
	effectiveTime: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
	createTime: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
	loan: {
		__typename: 'LoanPartner',
		id: loanId,
		gender: 'female',
		tags: [],
		themes: [],
		geocode: { __typename: 'Geocode', country: { __typename: 'Country', id: 1, isoCode: 'KE' } },
		sector: { __typename: 'Sector', id: 3 },
	},
	id,
});

const transactionsResponse = loanIds => ({
	my: {
		__typename: 'My',
		id: 1,
		transactions: {
			__typename: 'TransactionCollection',
			values: loanIds.map(loanId => transaction(loanId)),
		},
	},
});

describe('useImpactBadges', () => {
	let intersectionObserver;
	let requests;
	let achievementsVariables;

	const renderFixture = ({
		achievements = achievementsResponse(),
		transactions = transactionsResponse([]),
		fail = [],
		hang = [],
	} = {}) => {
		requests = [];
		achievementsVariables = undefined;
		const responses = {
			UserAchievementProgress: achievements,
			contentfulEntries: contentfulData,
			freshProgressTransactions: transactions,
		};
		const link = new ApolloLink(operation => new Observable(observer => {
			const { operationName, variables } = operation;
			requests.push(operationName);
			if (operationName === 'UserAchievementProgress') achievementsVariables = variables;
			if (hang.includes(operationName)) return;
			if (fail.includes(operationName)) {
				observer.error(new Error('Network error'));
				return;
			}
			observer.next({ data: responses[operationName] });
			observer.complete();
		}));
		const apollo = new ApolloClient({ link, cache: new InMemoryCache() });
		const { getByTestId } = render(UsesImpactBadges, {
			global: { ...globalOptions, provide: { ...globalOptions.provide, apollo } },
		});
		const json = testId => JSON.parse(getByTestId(testId).textContent);
		return {
			loading: () => getByTestId('loading').textContent,
			error: () => getByTestId('error').textContent,
			counts: () => json('counts'),
			lifetime: () => json('lifetime'),
			events: () => json('events'),
			levels: () => json('levels'),
			lifetimeLevel: id => json('lifetime').find(([badgeId]) => badgeId === id)?.[1] ?? 0,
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

	it('requests nothing until it nears the viewport', async () => {
		const fixture = renderFixture();
		await flushPromises();

		expect(requests).toEqual([]);
		expect(fixture.loading()).toBe('true');
		expect(fixture.counts()).toBeNull();
	});

	it('asks for achievements with the goal year and 20 loan purchases', async () => {
		renderFixture();
		await nearViewport();

		expect(achievementsVariables).toEqual({ year: new Date().getFullYear(), loanPurchasesLimit: 20 });
	});

	it('combines achievements and Contentful into lifetime and event badges', async () => {
		const fixture = renderFixture();
		await nearViewport();

		expect(fixture.error()).toBe('false');
		expect(fixture.lifetime().map(([id]) => id)).toEqual(LIFETIME_IDS);
		expect(fixture.lifetimeLevel('us-economic-equality')).toBe(2);
		expect(fixture.events()).toEqual(['equity', 'iwd-2024-challenge']);
		expect(fixture.counts()).toEqual({
			lifetimeEarned: 2,
			lifetimeTotal: 35,
			eventEarned: 2,
			earned: 4,
			total: 37,
		});
		expect(fixture.levels()).toEqual(TARGETS.map((target, i) => ({ level: i + 1, target })));
	});

	it('raises a level for a recent loan the achievement service has not counted', async () => {
		const fixture = renderFixture({
			achievements: achievementsResponse({ women: { totalProgress: 1, loanPurchases: [{ loan: { id: 10 } }] } }),
			transactions: transactionsResponse([11]),
		});
		await nearViewport();

		expect(fixture.lifetimeLevel('womens-equality')).toBe(1);
	});

	it('does not count a recent loan already in loanPurchases', async () => {
		const fixture = renderFixture({
			achievements: achievementsResponse({ women: { totalProgress: 1, loanPurchases: [{ loan: { id: 10 } }] } }),
			transactions: transactionsResponse([10]),
		});
		await nearViewport();

		expect(fixture.lifetimeLevel('womens-equality')).toBe(0);
	});

	it('is loading while any query loads', async () => {
		const fixture = renderFixture({ hang: ['freshProgressTransactions'] });
		await nearViewport();

		expect(fixture.loading()).toBe('true');
		expect(fixture.counts()).toBeNull();
	});

	it.each([
		['UserAchievementProgress', 'useImpactBadges userAchievementProgress'],
		['contentfulEntries', 'useImpactBadges contentfulEntries'],
		['freshProgressTransactions', 'useFreshProgressTransactions freshProgressTransactions'],
	])('reports an error when %s fails', async (operationName, label) => {
		const fixture = renderFixture({ fail: [operationName] });
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.counts()).toBeNull();
		expect(logReadQueryError).toHaveBeenCalledWith(expect.anything(), label);
	});

	it('reports an error when no lifetime badges load', async () => {
		const fixture = renderFixture({ achievements: achievementsResponse({ tiered: [] }) });
		await nearViewport();

		expect(fixture.loading()).toBe('false');
		expect(fixture.error()).toBe('true');
		expect(fixture.counts()).toBeNull();
	});
});
