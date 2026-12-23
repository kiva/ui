import { fireEvent, render } from '@testing-library/vue';
import { computed } from 'vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import ImpactPercentileCard from '#src/components/Portfolio/ImpactStats/ImpactPercentileCard';

const impactPercentile = {};

vi.mock('#src/composables/useImpactPercentile', () => ({
	default: () => impactPercentile,
}));

const RANKED = {
	yearAmount: 1010,
	yearPercentile: 94,
	nextStep: {
		amountToNext: 40, nextPercentile: 95, progressMin: 900, progressMax: 1050,
	},
	lifetimePercentile: 80,
	loading: false,
	error: false,
};

const renderCard = (state = {}) => {
	Object.entries({ ...RANKED, ...state }).forEach(([key, value]) => {
		impactPercentile[key] = computed(() => value);
	});
	const tracked = [];
	const result = render(ImpactPercentileCard, {
		global: {
			...globalOptions,
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	const text = id => result.getByTestId(id).textContent.replace(/\s+/g, ' ').trim();
	return { ...result, tracked, text };
};

const expectNoNextStep = ({ queryByTestId, queryByRole }) => {
	expect(queryByTestId('impact-percentile-next')).toBeNull();
	expect(queryByRole('progressbar')).toBeNull();
	expect(queryByTestId('impact-percentile-cta')).toBeNull();
};

describe('ImpactPercentileCard', () => {
	it('names the card for screen readers', () => {
		renderCard().getByRole('heading', { level: 3, name: 'Lending percentile' });
	});

	it('keeps its test id on the card', () => {
		renderCard().getByTestId('impact-percentile');
	});

	it('shows this year\'s percentile and how far the lender has out-lent others', () => {
		const { getByText, text } = renderCard();

		expect(text('impact-percentile-value')).toBe('94th percentile');
		getByText('of all Kiva lenders this year');
		expect(text('impact-percentile-out-lent')).toBe('You\'ve out-lent 94% of lenders');
	});

	it('says how much more reaches the next percentile', () => {
		const { getByRole, getByTestId, text } = renderCard();

		expect(text('impact-percentile-next')).toBe('Lend $40 more to reach the 95th percentile');
		const progress = getByRole('progressbar', { name: 'Progress to the 95th percentile' });
		expect(progress.getAttribute('aria-valuemin')).toBe('900');
		expect(progress.getAttribute('aria-valuemax')).toBe('1050');
		expect(progress.getAttribute('aria-valuenow')).toBe('1010');
		expect(text('impact-percentile-cta')).toBe('Lend $40 to move up');
		expect(getByTestId('impact-percentile-cta').getAttribute('href')).toBe('/lend/filter');
	});

	it('offers the first $25 when nothing was lent this year', () => {
		const { getByText, queryByTestId, text } = renderCard({
			yearAmount: 0,
			yearPercentile: 0,
			nextStep: {
				amountToNext: 25, nextPercentile: 30, progressMin: 0, progressMax: 25,
			},
		});

		expect(text('impact-percentile-value')).toBe('Not ranked yet');
		getByText('among Kiva lenders this year');
		expect(queryByTestId('impact-percentile-out-lent')).toBeNull();
		expect(text('impact-percentile-next')).toBe('Lend $25 to reach the 30th percentile');
		expect(text('impact-percentile-cta')).toBe('Lend $25 to move up');
	});

	it('shows a lender at the 0th percentile as not ranked, with the next step', () => {
		const { queryByTestId, text } = renderCard({
			yearAmount: 5,
			yearPercentile: 0,
			nextStep: {
				amountToNext: 25, nextPercentile: 30, progressMin: 5, progressMax: 30,
			},
		});

		expect(text('impact-percentile-value')).toBe('Not ranked yet');
		expect(queryByTestId('impact-percentile-out-lent')).toBeNull();
		expect(text('impact-percentile-next')).toBe('Lend $25 more to reach the 30th percentile');
	});

	it('thanks a lender at the 99th percentile instead of offering a next step', () => {
		const result = renderCard({ yearPercentile: 99, nextStep: null });

		expect(result.text('impact-percentile-value')).toBe('99th percentile');
		expect(result.text('impact-percentile-thanks'))
			.toBe('You\'re in the top 1% of Kiva lenders this year. Thank you!');
		expectNoNextStep(result);
	});

	it('shows the percentile alone when there is no next step below the top', () => {
		const result = renderCard({ yearPercentile: 90, nextStep: null });

		expect(result.text('impact-percentile-value')).toBe('90th percentile');
		expectNoNextStep(result);
		expect(result.queryByTestId('impact-percentile-thanks')).toBeNull();
	});

	it('shows the lifetime percentile without a next step', async () => {
		const result = renderCard();

		await fireEvent.click(result.getByRole('button', { name: 'Lifetime' }));

		expect(result.text('impact-percentile-value')).toBe('80th percentile');
		result.getByText('of all Kiva lenders');
		expect(result.text('impact-percentile-out-lent')).toBe('You\'ve out-lent 80% of lenders');
		expectNoNextStep(result);
		expect(result.queryByTestId('impact-percentile-thanks')).toBeNull();
	});

	it.each([0, null])('shows a lender who has never lent as not ranked for lifetime (%s)', async percentile => {
		const result = renderCard({ lifetimePercentile: percentile });

		await fireEvent.click(result.getByRole('button', { name: 'Lifetime' }));

		expect(result.text('impact-percentile-value')).toBe('Not ranked yet');
		result.getByText('among Kiva lenders');
		expect(result.queryByTestId('impact-percentile-out-lent')).toBeNull();
	});

	it('shows a content-shaped skeleton while loading', () => {
		const { getByTestId, queryByTestId } = renderCard({ loading: true });

		getByTestId('impact-percentile-loading');
		expect(queryByTestId('impact-percentile-value')).toBeNull();
	});

	it('shows the shared error state', () => {
		const { getByRole } = renderCard({ error: true });

		expect(getByRole('alert').textContent).toContain('We couldn\'t load this right now.');
	});

	it('tracks each period and the move-up button', () => {
		const { tracked } = renderCard();

		expect(tracked).toEqual(expect.arrayContaining([
			['portfolio', 'click', 'percentile-toggle', 'year'],
			['portfolio', 'click', 'percentile-toggle', 'lifetime'],
			['portfolio', 'click', 'percentile-move-up', 95],
		]));
	});
});
