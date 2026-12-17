import { fireEvent, render, within } from '@testing-library/vue';
import { computed, nextTick, ref } from 'vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import ImpactBreakdownCard from '#src/components/Portfolio/ImpactStats/ImpactBreakdownCard';

const breakdown = {};

vi.mock('#src/composables/useSectorBreakdown', () => ({
	default: () => breakdown,
}));

vi.mock('#src/composables/useActivityBreakdown', () => ({
	default: () => breakdown,
}));

vi.mock('#src/composables/useGenderBreakdown', () => ({
	default: () => breakdown,
}));

vi.mock('#src/composables/usePartnerBreakdown', () => ({
	default: () => breakdown,
}));

vi.mock('@kiva/kv-components', async importOriginal => ({
	...await importOriginal(),
	KvLightbox: {
		name: 'KvLightbox',
		props: ['visible', 'title'],
		template: '<div v-if="visible" data-testid="lightbox"><h2>{{ title }}</h2><slot></slot></div>',
	},
}));

const SECTORS = [
	{ id: 1, name: 'Agriculture' },
	{ id: 9, name: 'Arts' },
	{ id: 15, name: 'Education' },
	{ id: 12, name: 'Entertainment' },
	{ id: 4, name: 'Food' },
	{ id: 6, name: 'Health' },
	{ id: 10, name: 'Housing' },
	{ id: 8, name: 'Wholesale' },
];
const DEFAULT_LENT = { Agriculture: 32, Education: 24, Housing: 18 };
const GENDERS = [{ id: 'female', name: 'Women' }, { id: 'male', name: 'Men' }, { id: 'nonbinary', name: 'Non-binary' }];
const PARTNERS = [
	{ id: 145, name: 'Al Amana' }, { id: 202, name: 'Ananya Finance' }, { id: 311, name: 'BRAC' },
	{ id: 156, name: 'Equity Bank' }, { id: 520, name: 'MFO Humo' }, { id: 99, name: 'NWTF' },
	{ id: 377, name: 'SEF' }, { id: 410, name: 'Tujijenge Tanzania' },
];

let chartProps;

const KvPieChartV2 = {
	name: 'KvPieChartV2',
	props: [
		'values', 'layout', 'listHeader', 'moreLinkLabel', 'maxChartSegments', 'listGap', 'segmentGap', 'growDuration',
	],
	setup(props) {
		chartProps = props;
	},
	template: '<div data-testid="chart"></div>',
};

const renderCard = ({
	type = 'sector', items = SECTORS, lent = DEFAULT_LENT, directLoans = 0, loading = false, error = false,
} = {}) => {
	chartProps = null;
	const lentTo = Object.entries(lent).map(([name, loanCount]) => ({
		...items.find(item => item.name === name),
		loanCount,
	}));
	const notLentTo = items.filter(item => !(item.name in lent));
	const chartValues = [
		...lentTo.map(item => ({ label: item.name, value: item.loanCount })),
		...(directLoans > 0 ? [{ label: 'Direct loans', value: directLoans }] : []),
	];
	const ready = !loading && !error;
	Object.assign(breakdown, {
		lentTo: computed(() => (ready ? lentTo : null)),
		notLentTo: computed(() => (ready ? notLentTo : null)),
		chartValues: computed(() => (ready ? chartValues : null)),
		lentCount: computed(() => (ready ? lentTo.length : null)),
		totalCount: computed(() => (ready ? lentTo.length + notLentTo.length : null)),
		loading: ref(loading),
		error: computed(() => error),
	});
	const tracked = [];
	const result = render(ImpactBreakdownCard, {
		props: { type },
		global: {
			...globalOptions,
			stubs: { ...globalOptions.stubs, KvPieChartV2 },
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	return { ...result, tracked };
};

const linkNames = links => links.map(link => link.textContent.trim());

describe('ImpactBreakdownCard', () => {
	const { innerWidth } = window;

	afterEach(() => {
		window.innerWidth = innerWidth;
	});

	it('shows the lent-to share and the pill', () => {
		const { getByRole, getByTestId } = renderCard();

		getByRole('heading', { level: 3, name: 'By Sector' });
		expect(getByTestId('impact-sector-count').textContent.trim()).toBe('3 of 8');
		expect(chartProps.layout).toBe('two-column');
		expect(chartProps.listHeader).toBe('Lent to');
		expect(chartProps.moreLinkLabel).toBe('+{count} more');
		expect(chartProps.maxChartSegments).toBe(14);
		expect(chartProps.growDuration).toBeUndefined();
		expect(chartProps.values).toEqual([
			{ label: 'Agriculture', value: 32 },
			{ label: 'Education', value: 24 },
			{ label: 'Housing', value: 18 },
		]);
	});

	it('lists four not-lent-to sectors and a more link', () => {
		const { getByRole, getAllByTestId, getByTestId } = renderCard();
		const links = getAllByTestId('impact-sector-not-lent-item');

		expect(getByRole('heading', { level: 4, name: 'Not yet lent to' }).classList).toContain('tw-text-button-link');
		expect(linkNames(links)).toEqual(['Arts', 'Entertainment', 'Food', 'Health']);
		expect(links.map(link => link.getAttribute('href'))).toEqual([
			'/lend/filter?sector=9',
			'/lend/filter?sector=12',
			'/lend/filter?sector=4',
			'/lend/filter?sector=6',
		]);
		expect(getByTestId('impact-sector-more').textContent.trim()).toBe('+ 1 more');
	});

	it('shows each not-lent-to name in full on hover', () => {
		const { getAllByTestId } = renderCard();
		const links = getAllByTestId('impact-sector-not-lent-item');

		expect(links.map(link => link.getAttribute('title'))).toEqual(['Arts', 'Entertainment', 'Food', 'Health']);
	});

	it('lists every not-lent-to sector when there are four', () => {
		const { getAllByTestId, queryByTestId } = renderCard({ lent: { ...DEFAULT_LENT, Wholesale: 2 } });

		expect(getAllByTestId('impact-sector-not-lent-item')).toHaveLength(4);
		expect(queryByTestId('impact-sector-more')).toBeNull();
	});

	it('opens the lightbox with every not-lent-to sector', async () => {
		const { getByTestId, queryByTestId, getAllByTestId } = renderCard();

		expect(queryByTestId('lightbox')).toBeNull();
		await fireEvent.click(getByTestId('impact-sector-more'));

		const lightbox = getByTestId('lightbox');
		within(lightbox).getByRole('heading', { name: 'Not yet lent to' });
		const items = getAllByTestId('impact-sector-lightbox-item');
		expect(linkNames(items)).toEqual(['Arts', 'Entertainment', 'Food', 'Health', 'Wholesale']);
		expect(items[4].getAttribute('href')).toBe('/lend/filter?sector=8');
	});

	it('links the button to every not-lent-to sector', () => {
		const { getByTestId } = renderCard();
		const button = getByTestId('impact-sector-lend-new');

		expect(button.textContent.trim()).toBe('Lend to a new sector');
		expect(button.getAttribute('href')).toBe('/lend/filter?sector=9,12,4,6,8');
	});

	it('tracks every link and button', async () => {
		const { getByTestId, tracked } = renderCard();
		await fireEvent.click(getByTestId('impact-sector-more'));

		expect(tracked).toEqual(expect.arrayContaining([
			['portfolio', 'click', 'sector-breakdown-not-lent-to', 9],
			['portfolio', 'click', 'sector-breakdown-not-lent-to', 6],
			['portfolio', 'click', 'sector-breakdown-more'],
			['portfolio', 'click', 'sector-breakdown-lend-new'],
			['portfolio', 'click', 'sector-breakdown-not-lent-to', 8],
		]));
	});

	it('hides not-lent-to when everything is lent to', () => {
		const lent = Object.fromEntries(SECTORS.map(sector => [sector.name, 1]));
		const { getByTestId, queryByText, queryByTestId } = renderCard({ lent });

		expect(getByTestId('impact-sector-count').textContent.trim()).toBe('8 of 8');
		expect(queryByText('Not yet lent to')).toBeNull();
		expect(queryByTestId('impact-sector-lend-new')).toBeNull();
		getByTestId('chart');
	});

	it('shows the no-loans state', async () => {
		const {
			getByTestId, getByText, getAllByTestId, queryByTestId, queryByText,
		} = renderCard({ lent: {} });

		expect(getByTestId('impact-sector-count').textContent.trim()).toBe('8 to explore');
		const noLoans = getByTestId('impact-sector-no-loans');
		expect(noLoans.textContent.trim()).toBe('No loans yet');
		expect(noLoans.parentElement.classList).toContain('tw-text-tertiary');
		expect(getByText('Start anywhere').classList).toContain('tw-text-tertiary');
		expect(linkNames(getAllByTestId('impact-sector-not-lent-item'))).toEqual(['Agriculture', 'Arts', 'Education']);
		expect(queryByTestId('impact-sector-lend-new')).toBeNull();
		expect(queryByTestId('chart')).toBeNull();
		expect(queryByText('Not yet lent to')).toBeNull();

		const more = getByTestId('impact-sector-more');
		expect(more.textContent.trim()).toBe('+5 more');
		await fireEvent.click(more);
		expect(getAllByTestId('impact-sector-lightbox-item')).toHaveLength(8);
	});

	it('shows the loading state', () => {
		const { getByTestId, queryByTestId } = renderCard({ loading: true });

		const skeleton = getByTestId('impact-sector-loading');
		expect(skeleton.querySelectorAll('.kv-loading-text-line')).toHaveLength(4);
		expect(queryByTestId('impact-sector-not-lent-item')).toBeNull();
		expect(queryByTestId('chart')).toBeNull();
	});

	it('shows the error state, never a zero card', () => {
		const { getByText, queryByTestId } = renderCard({ error: true });

		getByText('We couldn\'t load this right now.');
		expect(queryByTestId('impact-sector-count')).toBeNull();
		expect(queryByTestId('impact-sector-no-loans')).toBeNull();
		expect(queryByTestId('chart')).toBeNull();
	});

	it.each([
		[400, 2, 7],
		[1024, 5, 5],
	])('at %ipx wide uses list gap %i and segment gap %i', async (width, listGap, segmentGap) => {
		window.innerWidth = width;
		renderCard();
		await nextTick();

		expect(chartProps.listGap).toBe(listGap);
		expect(chartProps.segmentGap).toBe(segmentGap);
	});

	it.each([
		['activity', 400],
		['activity', 1024],
		['partner', 400],
		['partner', 1024],
	])('draws up to 30 slices with a thinner gap and a faster sweep for %s at %ipx wide', async (type, width) => {
		window.innerWidth = width;
		renderCard({ type });
		await nextTick();

		expect(chartProps.maxChartSegments).toBe(30);
		expect(chartProps.segmentGap).toBe(3);
		expect(chartProps.growDuration).toBe(150);
	});

	describe('activity type', () => {
		it('shows the title and the pill', () => {
			const { getByRole, getByTestId } = renderCard({ type: 'activity' });

			getByRole('heading', { level: 3, name: 'By Activity' });
			expect(getByTestId('impact-activity-count').textContent.trim()).toBe('3 of 8');
		});

		it('links not-lent-to activities to the lend page', () => {
			const { getAllByTestId, getByTestId } = renderCard({ type: 'activity' });

			expect(getAllByTestId('impact-activity-not-lent-item').map(link => link.getAttribute('href'))).toEqual([
				'/lend/filter?activity=9',
				'/lend/filter?activity=12',
				'/lend/filter?activity=4',
				'/lend/filter?activity=6',
			]);
			expect(getByTestId('impact-activity-more').textContent.trim()).toBe('+ 1 more');
		});

		it('links the button to every not-lent-to activity', () => {
			const { getByTestId } = renderCard({ type: 'activity' });
			const button = getByTestId('impact-activity-lend-new');

			expect(button.textContent.trim()).toBe('Lend to a new activity');
			expect(button.getAttribute('href')).toBe('/lend/filter?activity=9,12,4,6,8');
		});

		it('links lightbox activities to the lend page', async () => {
			const { getByTestId, getAllByTestId } = renderCard({ type: 'activity' });
			await fireEvent.click(getByTestId('impact-activity-more'));

			const items = getAllByTestId('impact-activity-lightbox-item');
			expect(items[4].getAttribute('href')).toBe('/lend/filter?activity=8');
		});

		it('tracks every link and button', async () => {
			const { getByTestId, tracked } = renderCard({ type: 'activity' });
			await fireEvent.click(getByTestId('impact-activity-more'));

			expect(tracked).toEqual(expect.arrayContaining([
				['portfolio', 'click', 'activity-breakdown-not-lent-to', 9],
				['portfolio', 'click', 'activity-breakdown-more'],
				['portfolio', 'click', 'activity-breakdown-lend-new'],
				['portfolio', 'click', 'activity-breakdown-not-lent-to', 8],
			]));
		});
	});

	describe('gender type', () => {
		const renderGender = (options = {}) => renderCard({
			type: 'gender', items: GENDERS, lent: { Women: 30, Men: 7 }, ...options,
		});

		it('shows the title without a pill', () => {
			const { getByRole, queryByTestId } = renderGender();

			getByRole('heading', { level: 3, name: 'By Gender' });
			expect(queryByTestId('impact-gender-count')).toBeNull();
		});

		it('links not-lent-to genders to the new search', () => {
			const { getAllByTestId, queryByTestId } = renderGender();

			expect(getAllByTestId('impact-gender-not-lent-item').map(link => link.getAttribute('href'))).toEqual([
				'/lend/filter?gender=nonbinary',
			]);
			expect(queryByTestId('impact-gender-more')).toBeNull();
		});

		it('has no lend-new button', () => {
			const { getByRole, queryByTestId } = renderGender();

			getByRole('heading', { level: 4, name: 'Not yet lent to' });
			expect(queryByTestId('impact-gender-lend-new')).toBeNull();
		});

		it('tracks every link', () => {
			const { tracked } = renderGender();

			expect(tracked).toEqual(expect.arrayContaining([
				['portfolio', 'click', 'gender-breakdown-not-lent-to', 'nonbinary'],
			]));
		});

		it('hides not-lent-to when every gender is lent to', () => {
			const { getByTestId, queryByText } = renderGender({ lent: { Women: 3, Men: 2, 'Non-binary': 1 } });

			expect(queryByText('Not yet lent to')).toBeNull();
			getByTestId('chart');
		});

		it('shows the no-loans state without a pill', () => {
			const { getByTestId, getAllByTestId, queryByTestId } = renderGender({ lent: {} });

			getByTestId('impact-gender-no-loans');
			expect(linkNames(getAllByTestId('impact-gender-not-lent-item'))).toEqual(['Women', 'Men', 'Non-binary']);
			expect(queryByTestId('impact-gender-more')).toBeNull();
			expect(queryByTestId('impact-gender-count')).toBeNull();
		});

		it('shows no pill while loading', () => {
			const { getByTestId, queryByTestId } = renderGender({ loading: true });

			getByTestId('impact-gender-loading');
			expect(queryByTestId('impact-gender-count')).toBeNull();
		});
	});

	describe('partner type', () => {
		const renderPartner = (options = {}) => renderCard({
			type: 'partner', items: PARTNERS, lent: { NWTF: 24, 'Equity Bank': 20 }, ...options,
		});

		it('shows the title and the partner count', () => {
			const { getByRole, getByTestId } = renderPartner();

			getByRole('heading', { level: 3, name: 'By Lending Partner' });
			expect(getByTestId('impact-partner-count').textContent.trim()).toBe('2 partners');
		});

		it('counts one partner in the singular', () => {
			const { getByTestId } = renderPartner({ lent: { NWTF: 3 } });

			expect(getByTestId('impact-partner-count').textContent.trim()).toBe('1 partner');
		});

		it('links not-lent-to partners to the new search', () => {
			const { getAllByTestId, getByTestId } = renderPartner();

			expect(getAllByTestId('impact-partner-not-lent-item').map(link => link.getAttribute('href'))).toEqual([
				'/lend/filter?partner=145',
				'/lend/filter?partner=202',
				'/lend/filter?partner=311',
				'/lend/filter?partner=520',
			]);
			expect(getByTestId('impact-partner-more').textContent.trim()).toBe('+ 2 more');
		});

		it('links the button to every not-lent-to partner', () => {
			const { getByTestId } = renderPartner();
			const button = getByTestId('impact-partner-lend-new');

			expect(button.textContent.trim()).toBe('Lend to a new partner');
			expect(button.getAttribute('href')).toBe('/lend/filter?partner=145,202,311,520,377,410');
		});

		it('tracks every link and button', () => {
			const { tracked } = renderPartner();

			expect(tracked).toEqual(expect.arrayContaining([
				['portfolio', 'click', 'partner-breakdown-not-lent-to', 145],
				['portfolio', 'click', 'partner-breakdown-more'],
				['portfolio', 'click', 'partner-breakdown-lend-new'],
			]));
		});

		it('shows the no-loans state', () => {
			const { getByTestId, queryByTestId } = renderPartner({ lent: {} });

			getByTestId('impact-partner-no-loans');
			expect(getByTestId('impact-partner-count').textContent.trim()).toBe('8 to explore');
			expect(queryByTestId('chart')).toBeNull();
		});

		it('shows direct loans without the zero state', () => {
			const { getByRole, getByTestId, queryByTestId } = renderPartner({ lent: {}, directLoans: 4 });

			getByTestId('chart');
			expect(chartProps.values).toEqual([{ label: 'Direct loans', value: 4 }]);
			expect(queryByTestId('impact-partner-no-loans')).toBeNull();
			expect(getByTestId('impact-partner-count').textContent.trim()).toBe('0 partners');
			getByRole('heading', { level: 4, name: 'Not yet lent to' });
		});
	});
});
