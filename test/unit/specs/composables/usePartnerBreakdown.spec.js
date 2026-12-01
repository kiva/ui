import { render } from '@testing-library/vue';
import {
	ApolloClient, ApolloLink, InMemoryCache, Observable,
} from '@apollo/client/core';
import { globalOptions } from '#src/../test/unit/specUtils';
import * as partnerBreakdownModule from '#src/composables/usePartnerBreakdown';
import logReadQueryError from '#src/util/logReadQueryError';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';
import UsesPartnerBreakdown from '#src/../test/unit/fixtures/composables/UsesPartnerBreakdown';

vi.mock('#src/util/logReadQueryError');

const flushPromises = () => new Promise(resolve => { setTimeout(resolve); });

const PARTNER_NAMES = {
	99: 'NWTF',
	145: 'Al Amana',
	156: 'Equity Bank',
	202: 'Ananya Finance',
	311: 'BRAC',
	700: 'Juhudi Kilimo',
	888: 'Sajida Foundation',
};

const DIRECT_LOANS_COLOR = '#E0E0E0';

const partner = id => ({ __typename: 'Partner', id, name: PARTNER_NAMES[id] });

const response = ({
	stats = [[99, 24], [156, 20], [700, 3], [null, 2]],
	partners = [99, 156, 145, 202, 311, 888],
	excluded = '"888"',
} = {}) => ({
	my: stats && {
		__typename: 'My',
		id: 1,
		statsPerPartner: {
			__typename: 'LenderPartnerStatisticCollection',
			values: stats.map(([id, loanCount]) => ({
				__typename: 'LenderPartnerStatistic',
				id: `partner-${id ?? 'none'}`,
				loanCount,
				partner: id === null ? null : partner(id),
			})),
		},
	},
	general: {
		__typename: 'General',
		partners: partners && { __typename: 'PartnerCollection', values: partners.map(partner) },
		excluded_partners: { __typename: 'Setting', key: 'ui.excluded_partners', value: excluded },
	},
});

const respondWith = data => observer => {
	observer.next({ data });
	observer.complete();
};

describe('usePartnerBreakdown', () => {
	let intersectionObserver;
	let requests;

	const renderFixture = respond => {
		requests = 0;
		const link = new ApolloLink(() => new Observable(observer => {
			requests += 1;
			respond(observer);
		}));
		const apollo = new ApolloClient({ link, cache: new InMemoryCache() });
		const { getByTestId } = render(UsesPartnerBreakdown, {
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
				{ id: 99, name: 'NWTF', loanCount: 24 },
				{ id: 156, name: 'Equity Bank', loanCount: 20 },
				{ id: 700, name: 'Juhudi Kilimo', loanCount: 3 },
			],
			notLentTo: [{ id: 145, name: 'Al Amana' }, { id: 202, name: 'Ananya Finance' }, { id: 311, name: 'BRAC' }],
			chartValues: [
				{ label: 'NWTF', value: 24 },
				{ label: 'Equity Bank', value: 20 },
				{ label: 'Juhudi Kilimo', value: 3 },
				{ label: 'Direct loans', value: 2, color: DIRECT_LOANS_COLOR },
			],
			lentCount: 3,
			totalCount: 6,
		});
		expect(fixture.error()).toBe('false');
	});

	it('requests once however often it nears the viewport', async () => {
		renderFixture(respondWith(response()));
		await nearViewport();
		await nearViewport();

		expect(requests).toBe(1);
	});

	it('counts an excluded partner the lender has lent to', async () => {
		const fixture = renderFixture(respondWith(response({ stats: [[99, 3], [888, 2]] })));
		await nearViewport();

		const { lentCount, totalCount, notLentTo } = fixture.breakdown();
		expect(lentCount).toBe(2);
		expect(totalCount).toBe(6);
		expect(notLentTo.map(item => item.name)).toEqual(['Al Amana', 'Ananya Finance', 'BRAC', 'Equity Bank']);
	});

	it('counts direct loans in the chart only', async () => {
		const fixture = renderFixture(respondWith(response({ stats: [[null, 50], [99, 3]] })));
		await nearViewport();

		const { lentCount, chartValues } = fixture.breakdown();
		expect(lentCount).toBe(1);
		expect(chartValues).toEqual([
			{ label: 'NWTF', value: 3 },
			{ label: 'Direct loans', value: 50, color: DIRECT_LOANS_COLOR },
		]);
	});

	it('offers every partner to a lender with only direct loans', async () => {
		const fixture = renderFixture(respondWith(response({ stats: [[null, 5]] })));
		await nearViewport();

		const {
			lentTo, lentCount, chartValues, notLentTo, totalCount,
		} = fixture.breakdown();
		expect(lentTo).toEqual([]);
		expect(lentCount).toBe(0);
		expect(chartValues).toEqual([{ label: 'Direct loans', value: 5, color: DIRECT_LOANS_COLOR }]);
		expect(notLentTo.map(item => item.name)).toEqual([
			'Al Amana', 'Ananya Finance', 'BRAC', 'Equity Bank', 'NWTF',
		]);
		expect(totalCount).toBe(5);
	});

	it('offers every partner when the lender has no loans', async () => {
		const fixture = renderFixture(respondWith(response({ stats: [] })));
		await nearViewport();

		const {
			lentTo, chartValues, lentCount, totalCount,
		} = fixture.breakdown();
		expect(lentTo).toEqual([]);
		expect(chartValues).toEqual([]);
		expect(lentCount).toBe(0);
		expect(totalCount).toBe(5);
	});

	it('leaves out partners without a name', async () => {
		const fixture = renderFixture(respondWith(response({ partners: [99, 156, 145, 202, 311, 888, 999] })));
		await nearViewport();

		expect(fixture.breakdown().notLentTo).toEqual([
			{ id: 145, name: 'Al Amana' },
			{ id: 202, name: 'Ananya Finance' },
			{ id: 311, name: 'BRAC' },
		]);
	});

	it('reports an error when the request fails', async () => {
		const fixture = renderFixture(observer => observer.error(new Error('Network error')));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(logReadQueryError).toHaveBeenCalledWith(
			expect.anything(),
			'usePartnerBreakdown impactPartnerBreakdown',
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

	it('reports an error when the partners are missing', async () => {
		const fixture = renderFixture(respondWith(response({ partners: null })));
		await nearViewport();

		expect(fixture.error()).toBe('true');
		expect(fixture.breakdown()).toEqual({
			lentTo: null, notLentTo: null, chartValues: null, lentCount: null, totalCount: null,
		});
	});

	it('does not prefetch', () => {
		expect(partnerBreakdownModule.preFetchOperations).toEqual([]);
	});
});
