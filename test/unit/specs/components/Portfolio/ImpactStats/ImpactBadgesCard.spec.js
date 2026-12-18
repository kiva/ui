import { fireEvent, render, within } from '@testing-library/vue';
import { computed } from 'vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import ImpactBadgesCard from '#src/components/Portfolio/ImpactStats/ImpactBadgesCard';

const impactBadges = {};
const impactStats = {};

vi.mock('#src/composables/useImpactBadges', () => ({
	default: () => impactBadges,
}));

vi.mock('#src/composables/useImpactStats', () => ({
	default: () => impactStats,
}));

const TARGETS = [2, 3, 5, 10, 20, 50, 100];

const lifetimeBadge = (id, challengeName, level, { withImages = true } = {}) => ({
	id,
	challengeName,
	level,
	achievementData: { tiers: TARGETS.map((target, i) => ({ level: i + 1, target })) },
	contentfulData: TARGETS.map((target, i) => ({ imageUrl: withImages ? `/${id}-${i + 1}.svg` : '' })),
});

const eventBadge = (id, name) => ({ id, challengeName: name, contentfulData: [{ imageUrl: `/${id}.svg` }] });

const LIFETIME = [
	lifetimeBadge('womens-equality', 'Women', 3),
	lifetimeBadge('refugee-equality', 'Refugees', 1),
	lifetimeBadge('basic-needs', 'Basic Needs', undefined),
	lifetimeBadge('us-economic-equality', 'U.S. Economic Empowerment', 2),
	lifetimeBadge('climate-action', 'Climate', 0),
];
const EVENTS = [
	eventBadge('equity', 'First loan'),
	eventBadge('iwd-2026', 'IWD 2026'),
	eventBadge('earth-day', 'Earth Day 2026'),
	eventBadge('a', 'A'),
	eventBadge('b', 'B'),
	eventBadge('c', 'C'),
];
const LEVELS = TARGETS.map((target, i) => ({ level: i + 1, target }));

const LightboxStub = {
	name: 'ImpactBadgesLightbox',
	props: ['visible', 'levels'],
	template: '<div v-if="visible" data-testid="impact-badges-lightbox"></div>',
};

const renderCard = ({
	lifetime = LIFETIME,
	events = EVENTS,
	counts = {
		earned: 8, total: 37, lifetimeEarned: 6, lifetimeTotal: 35, eventEarned: 2,
	},
	loading = false,
	error = false,
	livesTouched = 12,
} = {}) => {
	const ready = !loading && !error;
	Object.assign(impactBadges, {
		lifetimeBadges: computed(() => (ready ? lifetime : null)),
		eventBadges: computed(() => (ready ? events : null)),
		counts: computed(() => (ready ? counts : null)),
		levels: computed(() => (ready ? LEVELS : null)),
		loading: computed(() => loading),
		error: computed(() => error),
	});
	Object.assign(impactStats, { livesTouched: computed(() => livesTouched) });
	const tracked = [];
	const result = render(ImpactBadgesCard, {
		global: {
			...globalOptions,
			stubs: { ...globalOptions.stubs, ImpactBadgesLightbox: LightboxStub },
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	const text = id => result.getByTestId(id).textContent.replace(/\s+/g, ' ').trim();
	return { ...result, tracked, text };
};

describe('ImpactBadgesCard', () => {
	it('shows the total pill and both group counts', () => {
		const { text } = renderCard();

		expect(text('impact-badges-count')).toBe('8 of 37');
		expect(text('impact-badges-lifetime-count')).toBe('6 of 35');
		expect(text('impact-badges-event-count')).toBe('2 earned');
	});

	it('captions each lifetime tile with its level', () => {
		const { getAllByTestId } = renderCard();

		const captions = getAllByTestId('impact-badges-lifetime-tile').map(tile => [...tile.querySelectorAll('p')]
			.map(p => p.textContent.trim()));
		expect(captions).toEqual([
			['Women', '3 of 7 badges'],
			['Refugees', '1 of 7 badges'],
			['Basic Needs', '0 of 7 badges'],
			['U.S. Economic Empowerment', '2 of 7 badges'],
			['Climate', '0 of 7 badges'],
		]);
	});

	it('greys a lifetime badge with no level and shows its level-1 image', () => {
		const { getAllByTestId } = renderCard();

		const [earned, , unearned, , zero] = getAllByTestId('impact-badges-lifetime-tile');
		expect(earned.querySelector('.tw-grayscale')).toBeNull();
		[unearned, zero].forEach(tile => expect(tile.querySelector('.tw-grayscale')).not.toBeNull());
		expect(unearned.querySelector('img').getAttribute('src')).toBe('/basic-needs-1.svg');
	});

	it('shows the highest earned level image', () => {
		const { getAllByTestId } = renderCard();

		expect(getAllByTestId('impact-badges-lifetime-tile')[0].querySelector('img').getAttribute('src'))
			.toBe('/womens-equality-3.svg');
	});

	it('renders no image when the level has none', () => {
		const { getAllByTestId } = renderCard({
			lifetime: [lifetimeBadge('womens-equality', 'Women', 2, { withImages: false })],
		});

		expect(getAllByTestId('impact-badges-lifetime-tile')[0].querySelector('img')).toBeNull();
	});

	it('describes each lifetime badge image by its topic and level', () => {
		const { getAllByTestId } = renderCard();

		const alts = getAllByTestId('impact-badges-lifetime-tile')
			.map(tile => tile.querySelector('img').getAttribute('alt'));
		expect(alts).toEqual([
			'Women badge, level 3',
			'Refugees badge, level 1',
			'Basic Needs badge, not yet earned',
			'U.S. Economic Empowerment badge, level 2',
			'Climate badge, not yet earned',
		]);
	});

	it('describes each event badge image by its topic without repeating "badge"', () => {
		const { getAllByTestId } = renderCard({
			events: [eventBadge('earth-day', 'Earth Day 2026'), eventBadge('equity', 'Equity Badge')],
		});

		const alts = getAllByTestId('impact-badges-event-tile')
			.map(tile => tile.querySelector('img').getAttribute('alt'));
		expect(alts).toEqual(['Earth Day 2026 badge', 'Equity Badge']);
	});

	it('shows every earned event badge with "Earned"', () => {
		const { getAllByTestId } = renderCard();

		const tiles = getAllByTestId('impact-badges-event-tile');
		expect(tiles).toHaveLength(6);
		expect(within(tiles[0]).getByText('First loan'));
		expect(within(tiles[0]).getByText('Earned'));
		expect(tiles[0].querySelector('img').getAttribute('src')).toBe('/equity.svg');
	});

	it('says when no event badges are earned', () => {
		const { text, getByText, queryAllByTestId } = renderCard({
			events: [],
			counts: {
				earned: 6, total: 35, lifetimeEarned: 6, lifetimeTotal: 35, eventEarned: 0,
			},
		});

		expect(text('impact-badges-event-count')).toBe('0 earned');
		getByText('You haven\'t earned any event badges yet.');
		expect(queryAllByTestId('impact-badges-event-tile')).toHaveLength(0);
	});

	it('opens the lightbox from "How to earn lifetime badges"', async () => {
		const {
			getByText, getByTestId, queryByTestId, tracked
		} = renderCard();

		expect(queryByTestId('impact-badges-lightbox')).toBeNull();
		await fireEvent.click(getByText('How to earn lifetime badges'));

		getByTestId('impact-badges-lightbox');
		expect(tracked).toContainEqual(['portfolio', 'click', 'impact-badges-how-to-earn']);
	});

	it('shows the empty state for a lender with no loans', () => {
		const {
			getByText, getByTestId, queryByTestId, tracked,
		} = renderCard({ livesTouched: 0, loading: true });

		getByText('No badges yet');
		getByText('Make your first loan to earn your first badge.');
		expect(getByTestId('impact-badges-find-a-loan').getAttribute('href')).toBe('/lend-by-category');
		expect(tracked).toContainEqual(['portfolio', 'click', 'impact-badges-find-a-loan']);
		expect(queryByTestId('impact-badges-count')).toBeNull();
		expect(queryByTestId('impact-badges-loading')).toBeNull();
	});

	it('shows grey tiles for a lender with loans and nothing earned', () => {
		const { getAllByTestId, text } = renderCard({
			livesTouched: 3,
			lifetime: LIFETIME.map(b => ({ ...b, level: 0 })),
			events: [],
			counts: {
				earned: 0, total: 35, lifetimeEarned: 0, lifetimeTotal: 35, eventEarned: 0,
			},
		});

		expect(text('impact-badges-count')).toBe('0 of 35');
		getAllByTestId('impact-badges-lifetime-tile')
			.forEach(tile => expect(tile.querySelector('.tw-grayscale')).not.toBeNull());
	});

	it('shows the loading skeleton', () => {
		const { getByTestId, queryByTestId } = renderCard({ loading: true });

		getByTestId('impact-badges-loading');
		expect(queryByTestId('impact-badges-lifetime-tile')).toBeNull();
	});

	it('shows the pill skeleton while loading', () => {
		renderCard({ loading: true }).getByTestId('impact-section-pill');
	});

	it('shows no pill for a lender with no loans', () => {
		expect(renderCard({ loading: true, livesTouched: 0 }).queryByTestId('impact-section-pill')).toBeNull();
	});

	it('shows the error state', () => {
		const { getByText } = renderCard({ error: true });

		getByText('We couldn\'t load this right now.');
	});
});
