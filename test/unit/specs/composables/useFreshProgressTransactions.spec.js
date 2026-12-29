import { render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import {
	ApolloClient, ApolloLink, InMemoryCache, Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import * as freshProgressModule from '#src/composables/useFreshProgressTransactions';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesFreshProgressTransactions from '#src/../test/unit/fixtures/composables/UsesFreshProgressTransactions';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const minutesAgo = minutes => new Date(Date.now() - minutes * 60 * 1000).toISOString();

const transaction = (loanId, effectiveTime) => ({
	__typename: 'Transaction',
	category: 'loan',
	effectiveTime,
	createTime: effectiveTime,
	loan: {
		__typename: 'LoanPartner',
		id: loanId,
		gender: 'female',
		tags: [],
		themes: [],
		geocode: { __typename: 'Geocode', country: { __typename: 'Country', id: 1, isoCode: 'KE' } },
		sector: { __typename: 'Sector', id: 3 },
	},
});

const response = () => ({
	my: {
		__typename: 'My',
		id: 1,
		transactions: {
			__typename: 'TransactionCollection',
			values: [transaction(11, minutesAgo(5)), transaction(12, minutesAgo(120))],
		},
	},
});

const respondWith = data => observer => {
	observer.next({ data });
	observer.complete();
};

const TwoUsers = defineComponent({
	name: 'TwoUsers',
	render: () => h('div', [h(UsesFreshProgressTransactions), h(UsesFreshProgressTransactions)]),
});

describe('useFreshProgressTransactions', () => {
	let intersectionObserver;
	let requests;

	const renderFixture = (respond, component = UsesFreshProgressTransactions) => {
		requests = 0;
		const link = new ApolloLink(() => new Observable(observer => {
			requests += 1;
			respond(observer);
		}));
		const apollo = new ApolloClient({ link, cache: new InMemoryCache() });
		const { getByTestId } = render(component, {
			global: { ...globalOptions, provide: { ...globalOptions.provide, apollo } },
		});
		return {
			loading: () => getByTestId('loading').textContent,
			error: () => getByTestId('error').textContent,
			recentLoanIds: () => JSON.parse(getByTestId('recent-loans').textContent),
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
		const fixture = renderFixture(respondWith(response()));
		await flushPromises();

		expect(requests).toBe(0);
		expect(fixture.loading()).toBe('true');
	});

	it('returns loans from the last 15 minutes', async () => {
		const fixture = renderFixture(respondWith(response()));
		await nearViewport();

		expect(fixture.recentLoanIds()).toEqual([11]);
		expect(fixture.error()).toBe('false');
	});

	it('makes one request for two components that use it', async () => {
		renderFixture(respondWith(response()), TwoUsers);
		await nearViewport();

		expect(requests).toBe(1);
	});

	it('reports and logs an error', async () => {
		const fixture = renderFixture(observer => observer.error(new Error('Network error')));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'useFreshProgressTransactions freshProgressTransactions',
		);
	});

	it('does not prefetch', () => {
		expect(freshProgressModule.preFetchOperations).toEqual([]);
	});
});
