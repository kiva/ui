import { render } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import {
	ApolloClient,
	ApolloLink,
	InMemoryCache,
	Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import * as impactFirstLoanModule from '#src/composables/useImpactFirstLoan';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesImpactFirstLoan from '#src/../test/unit/fixtures/composables/UsesImpactFirstLoan';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

// A loan transaction as the impactFirstLoan query shapes it. `overrides` lets a
// test flip the fields getMyFirstLoan/shouldShowFirstLoan read (status,
// refundedDate, anonymizationLevel).
const loanTransaction = (id, createTime, overrides = {}) => ({
	__typename: 'Transaction',
	category: 'loan',
	createTime,
	effectiveTime: createTime,
	loan: {
		__typename: 'LoanDirect',
		id,
		name: `Borrower ${id}`,
		status: 'funded',
		anonymizationLevel: 'none',
		refundedDate: null,
		use: 'Started a small business',
		loanAmount: 500,
		borrowerCount: 1,
		distributionModel: 'direct',
		whySpecial: null,
		image: { __typename: 'Image', id: `img-${id}`, hash: `hash-${id}` },
		geocode: {
			__typename: 'Geocode',
			country: {
				__typename: 'Country', id: 1, name: 'Kenya', isoCode: 'KE'
			},
		},
		sector: { __typename: 'Sector', id: 3, name: 'Arts' },
		activity: { __typename: 'Activity', id: 7, name: 'Farming' },
		...overrides,
	},
});

const response = values => ({
	my: {
		__typename: 'My',
		id: 1,
		transactions: {
			__typename: 'TransactionCollection',
			values,
		},
	},
});

const respondWith = data => observer => {
	observer.next({ data });
	observer.complete();
};

const TwoUsers = defineComponent({
	name: 'TwoUsers',
	render: () => h('div', [h(UsesImpactFirstLoan), h(UsesImpactFirstLoan)]),
});

describe('useImpactFirstLoan', () => {
	let intersectionObserver;
	let requests;

	const renderFixture = (respond, component = UsesImpactFirstLoan) => {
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
			loanId: () => getByTestId('loan-id').textContent,
			loanedOn: () => getByTestId('loaned-on').textContent,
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
		const fixture = renderFixture(respondWith(response([])));
		await flushPromises();

		expect(requests).toBe(0);
		expect(fixture.loading()).toBe('true');
	});

	it('returns the first non-refunded loan and the date it was lent', async () => {
		const lentOn = '2020-03-13T12:00:00.000Z';
		const fixture = renderFixture(respondWith(response([
			loanTransaction(101, '2019-01-01T00:00:00.000Z', {
				status: 'refunded',
				refundedDate: '2019-06-01T00:00:00.000Z',
			}),
			loanTransaction(102, lentOn),
			loanTransaction(103, '2021-05-05T00:00:00.000Z'),
		])));
		await nearViewport();

		expect(fixture.loanId()).toBe('102');
		expect(fixture.loanedOn()).toBe(lentOn);
		expect(fixture.error()).toBe('false');
	});

	it('hides the loan when the first eligible loan is anonymous', async () => {
		const fixture = renderFixture(respondWith(response([
			loanTransaction(201, '2020-03-13T12:00:00.000Z', { anonymizationLevel: 'full' }),
			loanTransaction(202, '2021-01-01T00:00:00.000Z'),
		])));
		await nearViewport();

		expect(fixture.loanId()).toBe('null');
		expect(fixture.loanedOn()).toBe('null');
	});

	it('returns no loan when there are no loan transactions', async () => {
		const fixture = renderFixture(respondWith(response([])));
		await nearViewport();

		expect(fixture.loanId()).toBe('null');
		expect(fixture.loanedOn()).toBe('null');
		expect(fixture.error()).toBe('false');
	});

	it('makes one request for two components that use it', async () => {
		renderFixture(respondWith(response([])), TwoUsers);
		await nearViewport();

		expect(requests).toBe(1);
	});

	it('reports and logs an error', async () => {
		const fixture = renderFixture(observer => observer.error(new Error('Network error')));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'useImpactFirstLoan impactFirstLoan',
		);
	});

	it('does not prefetch', () => {
		expect(impactFirstLoanModule.preFetchOperations).toEqual([]);
	});
});
