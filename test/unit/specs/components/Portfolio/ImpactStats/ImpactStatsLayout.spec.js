import { fireEvent, render } from '@testing-library/vue';
import { computed } from 'vue';
import ImpactStatsLayout from '#src/components/Portfolio/ImpactStats/ImpactStatsLayout';

const GROUP_HEADINGS = ['Account overview', 'Your impact diversity', 'Achievements', 'Remember them?'];
const GROUP_IDS = ['account-overview', 'impact-diversity', 'achievements', 'remember-them'];
const LEFT = [
	'impact-stats',
	'impact-geographic-reach',
	'impact-sector',
	'impact-activity',
	'impact-gender',
	'impact-partner',
];
const RIGHT = ['impact-goal', 'impact-percentile', 'impact-badges', 'impact-first-loan'];

const mockState = {};

vi.mock('#src/composables/useImpactStats', () => ({
	default: () => mockState,
}));

const renderLayout = ({ showGivingFund = false, livesTouched = 12 } = {}) => {
	Object.assign(mockState, {
		showGivingFund: computed(() => showGivingFund),
		livesTouched: computed(() => livesTouched),
	});

	return render(ImpactStatsLayout, {
		global: {
			stubs: {
				ImpactJumpMenu: {
					name: 'ImpactJumpMenu',
					props: ['hideRememberThem'],
					template: '<nav data-testid="impact-jump-menu">{{ hideRememberThem }}</nav>',
				},
				AccountOverviewCard: {
					name: 'AccountOverviewCard',
					template: '<div data-testid="impact-account-overview"></div>',
				},
				GivingFundCard: {
					name: 'GivingFundCard',
					template: '<div data-testid="impact-giving-fund"></div>',
				},
				ImpactStatsRow: {
					name: 'ImpactStatsRow',
					template: '<div data-testid="impact-stats"></div>',
				},
				GeographicReachCard: {
					name: 'GeographicReachCard',
					template: '<div data-testid="impact-geographic-reach"></div>',
				},
				ImpactBadgesCard: {
					name: 'ImpactBadgesCard',
					template: '<div data-testid="impact-badges"></div>',
				},
				ImpactBreakdownCard: {
					name: 'ImpactBreakdownCard',
					props: ['type'],
					template: '<div :data-testid="\'impact-\' + type"></div>',
				},
				ImpactGoalCard: {
					name: 'ImpactGoalCard',
					template: '<div data-testid="impact-goal"></div>',
				},
				ImpactPercentileCard: {
					name: 'ImpactPercentileCard',
					template: '<div data-testid="impact-percentile"></div>',
				},
				ImpactFirstLoanCard: {
					name: 'ImpactFirstLoanCard',
					emits: ['empty'],
					template: '<div data-testid="impact-first-loan" @click="$emit(\'empty\')"></div>',
				},
			},
		},
	});
};

describe('ImpactStatsLayout', () => {
	it('shows the group headings as h2', () => {
		const { getByRole } = renderLayout();

		GROUP_HEADINGS.forEach(name => getByRole('heading', { level: 2, name }));
	});

	it('gives each group heading its jump id', () => {
		const { getByRole } = renderLayout();

		GROUP_HEADINGS.forEach((name, index) => {
			expect(getByRole('heading', { level: 2, name }).id).toBe(GROUP_IDS[index]);
		});
	});

	it('lets each group heading take focus from a jump', () => {
		const { getByRole } = renderLayout();

		GROUP_HEADINGS.forEach(name => {
			expect(getByRole('heading', { level: 2, name }).getAttribute('tabindex')).toBe('-1');
		});
	});

	it('puts the jump menu first', () => {
		const { container } = renderLayout();

		expect(container.firstElementChild.firstElementChild.dataset.testid).toBe('impact-jump-menu');
	});

	it('shows the geographic reach card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-geographic-reach');
		expect(queryByRole('heading', { level: 3, name: 'Geographic Reach' })).toBeNull();
	});

	it('shows the badges card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-badges');
		expect(queryByRole('heading', { level: 3, name: 'Badges' })).toBeNull();
	});

	it('shows the sector breakdown card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-sector');
		expect(queryByRole('heading', { level: 3, name: 'By Sector' })).toBeNull();
	});

	it('shows the activity breakdown card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-activity');
		expect(queryByRole('heading', { level: 3, name: 'By Activity' })).toBeNull();
	});

	it('shows the gender breakdown card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-gender');
		expect(queryByRole('heading', { level: 3, name: 'By Gender' })).toBeNull();
	});

	it('shows the partner breakdown card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-partner');
		expect(queryByRole('heading', { level: 3, name: 'By Lending Partner' })).toBeNull();
	});

	it('shows the goal card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-goal');
		expect(queryByRole('heading', { level: 3, name: 'Goal' })).toBeNull();
	});

	it('shows the percentile card in place of its placeholder', () => {
		const { getByTestId, queryByRole } = renderLayout();

		getByTestId('impact-percentile');
		expect(queryByRole('heading', { level: 3, name: 'Lending percentile' })).toBeNull();
	});

	it('renders a card per section', () => {
		const { getByTestId } = renderLayout();

		['impact-account-overview', ...LEFT, ...RIGHT].forEach(id => getByTestId(id));
	});

	it('orders the account overview, then the left column, then the right column', () => {
		const { container } = renderLayout();
		const order = [...container.querySelectorAll('[data-testid^="impact-"]')]
			.map(el => el.dataset.testid)
			.filter(id => !id.startsWith('impact-jump-'));

		expect(order).toEqual(['impact-account-overview', ...LEFT, ...RIGHT]);
	});

	it('puts "Remember them?" between badges and the first loan', () => {
		const { container } = renderLayout();
		const order = [...container.querySelectorAll('h2, [data-testid^="impact-"]')]
			.map(el => el.dataset.testid ?? el.textContent.trim());

		expect(order.slice(-3)).toEqual(['impact-badges', 'Remember them?', 'impact-first-loan']);
	});

	it('hides "Remember them?" and its jump link when there is no first loan to show', async () => {
		const { getByTestId, queryByTestId, queryByRole } = renderLayout();
		expect(getByTestId('impact-jump-menu').textContent).toBe('false');

		await fireEvent.click(getByTestId('impact-first-loan'));

		expect(queryByRole('heading', { name: 'Remember them?' })).toBeNull();
		expect(queryByTestId('impact-first-loan')).toBeNull();
		expect(getByTestId('impact-jump-menu').textContent).toBe('true');
	});

	it('hides "Remember them?" from the start for a lender with no loans', () => {
		const { getByTestId, queryByTestId, queryByRole } = renderLayout({ livesTouched: 0 });

		expect(queryByRole('heading', { name: 'Remember them?' })).toBeNull();
		expect(queryByTestId('impact-first-loan')).toBeNull();
		expect(getByTestId('impact-jump-menu').textContent).toBe('true');
	});

	it('shows "Remember them?" when the lender\'s stats are unknown', () => {
		renderLayout({ livesTouched: null }).getByTestId('impact-first-loan');
	});

	it('shows the giving fund card beside the account overview card for giving fund lenders', () => {
		const { getByTestId } = renderLayout({ showGivingFund: true });
		const accountOverview = getByTestId('impact-account-overview');
		const givingFund = getByTestId('impact-giving-fund');

		expect(accountOverview.nextElementSibling).toBe(givingFund);
		expect(givingFund.parentElement.classList).toContain('md:tw-grid-cols-2');
	});

	it('hides the giving fund card for other lenders', () => {
		const { getByTestId, queryByTestId } = renderLayout();

		expect(queryByTestId('impact-giving-fund')).toBeNull();
		expect(getByTestId('impact-account-overview').classList).toContain('lg:tw-col-span-8');
	});

	it('spans the account overview 8 of 12 columns from lg', () => {
		const { getByTestId } = renderLayout();

		expect(getByTestId('impact-account-overview').classList).toContain('lg:tw-col-span-8');
	});
});
