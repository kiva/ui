import { render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import {
	ApolloClient,
	ApolloLink,
	InMemoryCache,
	Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import * as impactPercentileModule from '#src/composables/useImpactPercentile';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesImpactPercentile from '#src/../test/unit/fixtures/composables/UsesImpactPercentile';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const year = new Date().getFullYear();

const loanStats = (amount, count = 3) => ({
	my: {
		__typename: 'My',
		id: 1,
		lendingStats: {
			__typename: 'LendingStats',
			id: 1,
			loanStatsByYear: { __typename: 'LoanStatsByYear', amount, count },
		},
	},
});

const lifetimeStats = amountLentPercentile => ({
	my: {
		__typename: 'My',
		id: 1,
		lendingStats: { __typename: 'LendingStats', id: 1, amountLentPercentile },
	},
});

const percentileStats = percentilePerYear => ({
	lend: {
		__typename: 'Lend',
		percentilePerYear: percentilePerYear && { __typename: 'PercentilePerYear', ...percentilePerYear },
	},
});

const respondWith = data => observer => {
	observer.next({ data });
	observer.complete();
};

const failWith = error => observer => observer.error(error);

const defaultPercentile = {
	percentile: 94,
	percentileNext25: 94,
	threshold: 900,
	nextPercentileThreshold: 1050,
};

const defaultAnswers = {
	loanStatsByYear: respondWith(loanStats('1010.00')),
	impactLifetimePercentile: respondWith(lifetimeStats(80)),
	percentilePerYear: respondWith(percentileStats(defaultPercentile)),
};

const TwoUsers = defineComponent({
	name: 'TwoUsers',
	render: () => h('div', [h(UsesImpactPercentile), h(UsesImpactPercentile)]),
});

describe('useImpactPercentile', () => {
	let intersectionObserver;
	let requests;

	const renderFixture = ({ answers = {}, hold, component = UsesImpactPercentile } = {}) => {
		requests = {};
		const held = [];
		const link = new ApolloLink(({ operationName, variables }) => new Observable(observer => {
			const earlier = requests[operationName] ?? [];
			requests[operationName] = [...earlier, variables];
			const answer = () => ({ ...defaultAnswers, ...answers })[operationName](observer, variables);
			if (operationName === hold && !earlier.length) {
				held.push(answer);
			} else {
				answer();
			}
		}));
		const apollo = new ApolloClient({
			link,
			cache: new InMemoryCache({ typePolicies: { Lend: { merge: true } } }),
		});
		const { getByTestId } = render(component, {
			global: { ...globalOptions, provide: { ...globalOptions.provide, apollo } },
		});
		return {
			apollo,
			release: () => held.forEach(answer => answer()),
			yearAmount: () => getByTestId('year-amount').textContent,
			yearPercentile: () => getByTestId('year-percentile').textContent,
			nextStep: () => JSON.parse(getByTestId('next-step').textContent),
			lifetimePercentile: () => getByTestId('lifetime-percentile').textContent,
			loading: () => getByTestId('loading').textContent,
			error: () => getByTestId('error').textContent,
		};
	};

	const requestCounts = () => Object.fromEntries(
		Object.entries(requests).map(([name, sent]) => [name, sent.length]),
	);

	const nearViewport = async () => {
		intersectionObserver.trigger();
		await flushPromises();
	};

	const writeLoanStats = (apollo, data) => {
		apollo.cache.writeQuery({ query: loanStatsByYearQuery, variables: { year }, data });
		return flushPromises();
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

		expect(requests).toEqual({});
		expect(fixture.loading()).toBe('true');
	});

	it('asks for this year\'s amount with the current year', async () => {
		renderFixture();
		await nearViewport();

		expect(requests.loanStatsByYear).toEqual([{ year }]);
	});

	it('waits for the amount before asking for the percentile', async () => {
		const fixture = renderFixture({ hold: 'loanStatsByYear' });
		await nearViewport();

		expect(requests.percentilePerYear).toBeUndefined();
		expect(fixture.yearAmount()).toBe('null');
		expect(fixture.yearPercentile()).toBe('null');

		fixture.release();
		await flushPromises();

		expect(requests.percentilePerYear).toEqual([{ amount: 1010 }]);
	});

	it('asks for the percentile of the whole dollars lent', async () => {
		const fixture = renderFixture({ answers: { loanStatsByYear: respondWith(loanStats('1010.75')) } });
		await nearViewport();

		expect(requests.percentilePerYear).toEqual([{ amount: 1010 }]);
		expect(fixture.yearAmount()).toBe('1010.75');
	});

	it('asks what $25 would reach when nothing was lent this year', async () => {
		const fixture = renderFixture({ answers: { loanStatsByYear: respondWith(loanStats('0.00')) } });
		await nearViewport();

		expect(requests.percentilePerYear).toEqual([{ amount: 25 }]);
		expect(fixture.yearAmount()).toBe('0');
		expect(fixture.yearPercentile()).toBe('0');
	});

	it('loads until the percentile arrives', async () => {
		const fixture = renderFixture({ hold: 'percentilePerYear' });
		await nearViewport();

		expect(fixture.loading()).toBe('true');

		fixture.release();
		await flushPromises();

		expect(fixture.loading()).toBe('false');
	});

	it('returns the percentiles and the next step', async () => {
		const fixture = renderFixture({
			answers: { percentilePerYear: respondWith(percentileStats({ ...defaultPercentile, percentile: 94.6 })) },
		});
		await nearViewport();

		expect(fixture.yearAmount()).toBe('1010');
		expect(fixture.yearPercentile()).toBe('94');
		expect(fixture.lifetimePercentile()).toBe('80');
		expect(fixture.nextStep()).toEqual({
			amountToNext: 40,
			nextPercentile: 95,
			progressMin: 900,
			progressMax: 1050,
		});
		expect(fixture.loading()).toBe('false');
		expect(fixture.error()).toBe('false');
	});

	it('reads a null lifetime percentile as 0', async () => {
		const fixture = renderFixture({ answers: { impactLifetimePercentile: respondWith(lifetimeStats(null)) } });
		await nearViewport();

		expect(fixture.lifetimePercentile()).toBe('0');
	});

	it('makes one request per query for two components that use it', async () => {
		renderFixture({ component: TwoUsers });
		await nearViewport();

		expect(requestCounts()).toEqual({
			loanStatsByYear: 1,
			impactLifetimePercentile: 1,
			percentilePerYear: 1,
		});
	});

	it('does not ask again when the amount query repeats the same amount', async () => {
		const fixture = renderFixture();
		await nearViewport();
		await writeLoanStats(fixture.apollo, loanStats('1010.00', 4));

		expect(requests.percentilePerYear).toHaveLength(1);
		expect(fixture.yearPercentile()).toBe('94');
	});

	it('keeps the newest amount\'s percentile when an older response lands late', async () => {
		const fixture = renderFixture({
			hold: 'percentilePerYear',
			answers: {
				percentilePerYear: (observer, { amount }) => respondWith(percentileStats(amount === 2000
					? {
						percentile: 97, percentileNext25: 97, threshold: 1800, nextPercentileThreshold: 2200
					}
					: defaultPercentile))(observer),
			},
		});
		await nearViewport();
		await writeLoanStats(fixture.apollo, loanStats('2000.00'));

		expect(fixture.yearPercentile()).toBe('97');

		fixture.release();
		await flushPromises();

		expect(requests.percentilePerYear).toEqual([{ amount: 1010 }, { amount: 2000 }]);
		expect(fixture.yearPercentile()).toBe('97');
	});

	it('ignores a failure for an amount that has been superseded', async () => {
		const fixture = renderFixture({
			hold: 'percentilePerYear',
			answers: {
				percentilePerYear: (observer, { amount }) => (amount === 2000
					? respondWith(percentileStats(defaultPercentile))
					: failWith(new Error('Network error')))(observer),
			},
		});
		await nearViewport();
		await writeLoanStats(fixture.apollo, loanStats('2000.00'));

		fixture.release();
		await flushPromises();

		expect(requests.percentilePerYear).toEqual([{ amount: 1010 }, { amount: 2000 }]);
		expect(fixture.error()).toBe('false');
		expect(logReadQueryError).not.toHaveBeenCalled();
	});

	it.each(['loanStatsByYear', 'impactLifetimePercentile', 'percentilePerYear'])(
		'reports and logs a failed %s request, without loading',
		async name => {
			const fixture = renderFixture({ answers: { [name]: failWith(new Error('Network error')) } });
			await nearViewport();

			expect(fixture.error()).toBe('true');
			expect(fixture.loading()).toBe('false');
			expect(logReadQueryError).toHaveBeenCalledWith(expect.anything(), `useImpactPercentile ${name}`);
		},
	);

	it('reports an error when the percentile response has no percentile', async () => {
		const fixture = renderFixture({ answers: { percentilePerYear: respondWith(percentileStats(null)) } });
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.loading()).toBe('false');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'useImpactPercentile percentilePerYear',
		);
	});

	it('does not prefetch', () => {
		expect(impactPercentileModule.preFetchOperations).toEqual([]);
	});
});
