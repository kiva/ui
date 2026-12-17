import { fireEvent, render } from '@testing-library/vue';
import { computed, ref } from 'vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import { GOAL_STATUS } from '#src/composables/useGoalData';
import { ID_US_ECONOMIC_EQUALITY, ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
import { createGoalDefaultCategoryExp } from '#src/util/goalSignupCopyVariant';
import ImpactGoalCard from '#src/components/Portfolio/ImpactStats/ImpactGoalCard';

const router = vi.hoisted(() => ({
	currentRoute: { value: { path: '/portfolio/impact-beta', query: {} } },
	push: vi.fn(),
}));

vi.mock('vue-router', () => ({
	useRouter: () => router,
}));

const impactGoal = {};
const impactStats = {};

vi.mock('#src/composables/useImpactGoal', () => ({
	default: () => impactGoal,
}));

vi.mock('#src/composables/useImpactStats', () => ({
	default: () => impactStats,
}));

let ringProps;

const GoalProgressRing = {
	name: 'GoalProgressRing',
	props: [
		'variant',
		'goalLoans',
		'goalProgress',
		'goalProgressPercentage',
		'categoryName',
		'categoryId',
		'userName',
		'showRecapCta',
	],
	emits: ['button-click', 'edit-button-click', 'view-goal-recap'],
	setup(props) {
		ringProps = props;
	},
	template: `<div data-testid="goal-progress-ring">
		<button data-testid="ring-cta" @click="$emit('button-click')"></button>
		<button data-testid="ring-edit" @click="$emit('edit-button-click')"></button>
		<button data-testid="ring-recap" @click="$emit('view-goal-recap')"></button>
	</div>`,
};

const buildGoalData = ({
	status = null,
	hasViewedCompletedGoal = false,
	target = 5,
	progress = 0,
	percentage = 0,
	dateStarted = null,
} = {}) => ({
	loading: ref(false),
	userGoal: ref(status ? {
		category: ID_US_ECONOMIC_EQUALITY, target, status, dateStarted,
	} : null),
	goalProgress: ref(progress),
	goalProgressPercentage: ref(percentage),
	getGoalDisplayName: vi.fn(() => 'US entrepreneurs'),
	getCtaHref: vi.fn(() => '/lend'),
	hasViewedCompletedGoalForYear: vi.fn(() => hasViewedCompletedGoal),
	setViewedGoalCompletePreference: vi.fn(() => Promise.resolve()),
	hideGoalCard: ref(false),
	hasViewedGoalRecapForYear: vi.fn(() => false),
});

const IN_PROGRESS = {
	status: GOAL_STATUS.IN_PROGRESS, target: 5, progress: 2, percentage: 40,
};

const renderCard = ({
	goalDate = '2026-06-01',
	goalData = buildGoalData(),
	lastYearAchievements = [],
	chooseAsIGoDefault = false,
	peopleLoansLastYear = null,
	loading = false,
	error = false,
} = {}) => {
	ringProps = null;
	router.currentRoute.value = { path: '/portfolio/impact-beta', query: { goalDate } };
	Object.assign(impactGoal, {
		goalData,
		goalDefaultCategoryExp: Object.assign(createGoalDefaultCategoryExp(), {
			chooseAsIGoDefault,
			peopleLoansLastYear,
		}),
		lastYearAchievements: computed(() => lastYearAchievements),
		goalInReviewEnable: computed(() => false),
		loading: ref(loading),
		error: computed(() => error),
	});
	Object.assign(impactStats, { firstName: computed(() => 'Sam') });
	const trackEvent = vi.fn();
	const tracked = [];
	const result = render(ImpactGoalCard, {
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, $kvTrackEvent: trackEvent },
			stubs: { ...globalOptions.stubs, GoalProgressRing },
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	return {
		...result, goalData, trackEvent, tracked,
	};
};

const textOf = (getByTestId, id) => getByTestId(id).textContent.trim();

describe('ImpactGoalCard', () => {
	beforeEach(() => {
		router.push.mockClear();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('shows the no-goal card with the date\'s copy', () => {
		const { getByTestId, getByRole, queryByTestId } = renderCard();

		expect(textOf(getByTestId, 'goal-card-pill')).toBe('My impact goal');
		expect(textOf(getByTestId, 'goal-card-title')).toBe('You haven\'t set your goal yet!');
		expect(getByRole('heading', { level: 3, name: 'You haven\'t set your goal yet!' }))
			.toBe(getByTestId('goal-card-title'));
		expect(getByTestId('goal-card-subtitle').innerHTML)
			.toBe('Make helping others a habit.<br>We\'ll help you make it happen.');
		expect(textOf(getByTestId, 'goal-card-cta')).toBe('Set my 2026 goal');
		expect(getByTestId('goal-card-art').querySelector('svg').getAttribute('aria-hidden')).toBe('true');
		expect(queryByTestId('goal-progress-ring')).toBeNull();
	});

	it('shows last year\'s loans from January to March', () => {
		const { getByTestId } = renderCard({
			goalDate: '2027-02-01',
			lastYearAchievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 2 }],
		});

		expect(textOf(getByTestId, 'goal-card-title')).toBe('Last year, you helped 2 women shape their futures');
		expect(textOf(getByTestId, 'goal-card-subtitle')).toBe('How many loans will you make this year?');
		expect(textOf(getByTestId, 'goal-card-cta')).toBe('Set my 2027 goal');
	});

	it('uses the people copy for the choose-as-I-go variant', () => {
		const { getByTestId } = renderCard({
			goalDate: '2027-02-01',
			chooseAsIGoDefault: true,
			peopleLoansLastYear: 3,
		});

		expect(textOf(getByTestId, 'goal-card-title')).toBe('Last year, you helped 3 people shape their futures');
	});

	it('shows the featured ring for a goal in progress', () => {
		const { getByTestId, queryByTestId } = renderCard({ goalData: buildGoalData(IN_PROGRESS) });

		getByTestId('goal-progress-ring');
		expect({ ...ringProps }).toEqual({
			variant: 'featured',
			goalLoans: 5,
			goalProgress: 2,
			goalProgressPercentage: 40,
			categoryName: 'US entrepreneurs',
			categoryId: ID_US_ECONOMIC_EQUALITY,
			userName: 'Sam',
			showRecapCta: false,
		});
		expect(queryByTestId('goal-card-pill')).toBeNull();
	});

	it('keeps a completed goal the lender already saw', () => {
		const { getByTestId, goalData } = renderCard({
			goalData: {
				...buildGoalData({
					status: GOAL_STATUS.COMPLETED, hasViewedCompletedGoal: true, progress: 5, percentage: 100,
				}),
				hideGoalCard: ref(true),
			},
		});

		getByTestId('goal-progress-ring');
		expect(goalData.setViewedGoalCompletePreference).not.toHaveBeenCalled();
	});

	it('shows the skeleton while loading', () => {
		const { container, queryByTestId } = renderCard({ loading: true });

		expect(container.querySelectorAll('.loading-placeholder')).toHaveLength(1);
		expect(queryByTestId('goal-progress-ring')).toBeNull();
		expect(queryByTestId('goal-card-pill')).toBeNull();
	});

	it('shows the error card when the goal can\'t load', () => {
		const { getByRole, queryByTestId } = renderCard({ error: true });

		expect(getByRole('alert').textContent).toContain('We couldn\'t load this right now.');
		expect(queryByTestId('goal-progress-ring')).toBeNull();
		expect(queryByTestId('goal-card-pill')).toBeNull();
	});

	it('sends set goal and Edit to goal setting', async () => {
		const noGoal = renderCard();
		await fireEvent.click(noGoal.getByTestId('goal-card-cta'));
		noGoal.unmount();

		const goalSet = renderCard({ goalData: buildGoalData(IN_PROGRESS) });
		await fireEvent.click(goalSet.getByTestId('ring-edit'));

		expect(router.push.mock.calls).toEqual([['/goal-setting'], ['/goal-setting']]);
		expect(noGoal.tracked).toContainEqual(['portfolio', 'click', 'set-a-goal']);
	});

	it('follows the goal CTA', async () => {
		vi.stubGlobal('location', { href: '' });
		const { getByTestId } = renderCard({ goalData: buildGoalData(IN_PROGRESS) });

		await fireEvent.click(getByTestId('ring-cta'));

		expect(window.location.href).toBe('/lend');
	});

	it('opens the recap on MyKiva and tracks it', async () => {
		const { getByTestId, trackEvent } = renderCard({
			goalDate: '2027-01-15',
			goalData: buildGoalData({
				status: GOAL_STATUS.COMPLETED, progress: 5, percentage: 100, dateStarted: '2026-03-01',
			}),
		});

		await fireEvent.click(getByTestId('ring-recap'));

		expect(router.push).toHaveBeenCalledWith({
			path: '/mykiva',
			query: { goTo: 'goal-recap', recapYear: 2026 },
		});
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'view-goal-recap');
	});

	it('fires the slot\'s impression', () => {
		const { trackEvent } = renderCard();

		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'view', 'set-annual-goal');
	});

	it('keeps the section\'s test id', () => {
		const { container } = renderCard();

		expect(container.firstElementChild.dataset.testid).toBe('impact-goal');
	});
});
