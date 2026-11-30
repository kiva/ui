import { render } from '@testing-library/vue';
import {
	ApolloClient, ApolloLink, InMemoryCache, Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import * as genderBreakdownModule from '#src/composables/useGenderBreakdown';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesGenderBreakdown from '#src/../test/unit/fixtures/composables/UsesGenderBreakdown';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const response = ({ stats = { female: 30, male: 7, unspecified: 2 } } = {}) => ({
	my: stats && {
		__typename: 'My',
		id: 1,
		statsPerGender: {
			__typename: 'LenderGenderStatisticCollection',
			values: Object.entries(stats).map(([gender, loanCount]) => ({
				__typename: 'LenderGenderStatistic',
				id: `gender-${gender}`,
				loanCount,
				gender,
			})),
		},
	},
});

const respondWith = data => observer => {
	observer.next({ data });
	observer.complete();
};

describe('useGenderBreakdown', () => {
	let intersectionObserver;
	let requests;

	const renderFixture = respond => {
		requests = 0;
		const link = new ApolloLink(() => new Observable(observer => {
			requests += 1;
			respond(observer);
		}));
		const apollo = new ApolloClient({ link, cache: new InMemoryCache() });
		const { getByTestId } = render(UsesGenderBreakdown, {
			global: { ...globalOptions, provide: { ...globalOptions.provide, apollo } },
		});
		return {
			loading: () => getByTestId('loading').textContent,
			error: () => getByTestId('error').textContent,
			breakdown: () => JSON.parse(getByTestId('breakdown').textContent),
		};
	};

	const nearViewport = async () => {
		intersectionObserver.trigger();
		await flushPromises();
		await flushPromises();
	};

	const names = items => items.map(item => item.name);

	beforeEach(() => {
		intersectionObserver = mockIntersectionObserver();
	});

	afterEach(() => {
		intersectionObserver.restore();
		vi.clearAllMocks();
	});

	it('requests nothing until the section nears the viewport', async () => {
		const fixture = renderFixture(respondWith(response()));
		await flushPromises();

		expect(requests).toBe(0);
		expect(fixture.loading()).toBe('true');
	});

	it('loads the breakdown once it nears the viewport', async () => {
		const fixture = renderFixture(respondWith(response()));
		await nearViewport();

		expect(requests).toBe(1);
		expect(fixture.breakdown()).toEqual({
			lentTo: [
				{ id: 'female', name: 'Women', loanCount: 30 },
				{ id: 'male', name: 'Men', loanCount: 7 },
				{ id: 'unspecified', name: 'Not specified', loanCount: 2 },
			],
			notLentTo: [{ id: 'nonbinary', name: 'Non-binary' }],
			chartValues: [
				{ label: 'Women', value: 30 },
				{ label: 'Men', value: 7 },
				{ label: 'Not specified', value: 2, color: '#E0E0E0' },
			],
			lentCount: 3,
			totalCount: 4,
		});
		expect(fixture.error()).toBe('false');
	});

	it('requests once however often it nears the viewport', async () => {
		renderFixture(respondWith(response()));
		await nearViewport();
		await nearViewport();

		expect(requests).toBe(1);
	});

	it('lists not-lent-to genders in a fixed order', async () => {
		const fixture = renderFixture(respondWith(response({ stats: { nonbinary: 4 } })));
		await nearViewport();

		expect(names(fixture.breakdown().notLentTo)).toEqual(['Women', 'Men']);
	});

	it('never offers Not specified', async () => {
		const fixture = renderFixture(respondWith(response({ stats: { unspecified: 5 } })));
		await nearViewport();

		const { notLentTo, lentCount, chartValues } = fixture.breakdown();
		expect(names(notLentTo)).toEqual(['Women', 'Men', 'Non-binary']);
		expect(lentCount).toBe(1);
		expect(chartValues).toEqual([{ label: 'Not specified', value: 5, color: '#E0E0E0' }]);
	});

	it('leaves out genders without loans', async () => {
		const fixture = renderFixture(respondWith(response({ stats: { female: 3, male: 0 } })));
		await nearViewport();

		const { lentTo, notLentTo } = fixture.breakdown();
		expect(lentTo).toEqual([{ id: 'female', name: 'Women', loanCount: 3 }]);
		expect(names(notLentTo)).toEqual(['Men', 'Non-binary']);
	});

	it('offers every gender when the lender has no loans', async () => {
		const fixture = renderFixture(respondWith(response({ stats: {} })));
		await nearViewport();

		const {
			lentTo, notLentTo, chartValues, lentCount, totalCount,
		} = fixture.breakdown();
		expect(lentTo).toEqual([]);
		expect(chartValues).toEqual([]);
		expect(lentCount).toBe(0);
		expect(totalCount).toBe(3);
		expect(names(notLentTo)).toEqual(['Women', 'Men', 'Non-binary']);
	});

	it('reports an error when the request fails', async () => {
		const fixture = renderFixture(observer => observer.error(new Error('Network error')));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'useGenderBreakdown impactGenderBreakdown',
		);
	});

	it('reports an error when the lender\'s stats are missing', async () => {
		const fixture = renderFixture(respondWith(response({ stats: null })));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.breakdown()).toEqual({
			lentTo: null, notLentTo: null, chartValues: null, lentCount: null, totalCount: null,
		});
	});

	it('does not prefetch', () => {
		expect(genderBreakdownModule.preFetchOperations).toEqual([]);
	});
});
