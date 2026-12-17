import { render } from '@testing-library/vue';
import { nextTick } from 'vue';
import GoalProgressRing from '#src/components/MyKiva/GoalProgressRing';
import goalCopy from '#src/util/goalCopy';
import { COMPLETED_GOAL_THRESHOLD } from '#src/composables/useGoalData';
import { RECAP_CTA_LABEL } from '#src/util/goalInReview';
import {
	ID_SUPPORT_ALL,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_BASIC_NEEDS,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';
import { globalOptions } from '../../../specUtils';

const currentRoute = vi.hoisted(() => ({ value: { path: '/goal-setting', query: {} } }));

vi.mock('vue-router', () => ({
	useRouter: () => ({ currentRoute }),
}));

const GOAL_LOANS = 4;

const defaultProps = {
	goalLoans: GOAL_LOANS,
	goalProgress: 0,
	goalProgressPercentage: 0,
	variant: 'modal',
	categoryId: ID_WOMENS_EQUALITY,
	categoryName: 'Women',
	goToUrl: '/lend/filter',
	isGoalCompleted: false,
	isUpdatingGoal: false,
};

const renderRing = props => render(GoalProgressRing, {
	global: globalOptions,
	props: { ...defaultProps, ...props },
});

describe('GoalProgressRing', () => {
	describe('titleText', () => {
		it('shows completed title when isGoalCompleted and variant is modal', () => {
			const { getAllByRole } = renderRing({ isGoalCompleted: true });
			expect(getAllByRole('heading', { level: 2 })[0].textContent).toBe(goalCopy.RING_TITLE_GOAL_COMPLETED);
		});

		it('shows "Goal updated!" when isUpdatingGoal is true', () => {
			const { getAllByRole } = renderRing({ isUpdatingGoal: true });
			expect(getAllByRole('heading', { level: 2 })[0].textContent).toBe(goalCopy.RING_TITLE_GOAL_UPDATED);
		});

		it('shows "Goal set!" for modal variant when not completed or updating', () => {
			const { getAllByRole } = renderRing({});
			expect(getAllByRole('heading', { level: 2 })[0].textContent).toBe(goalCopy.RING_TITLE_GOAL_SET);
		});

		it('isGoalCompleted takes precedence over isUpdatingGoal', () => {
			const { getAllByRole } = renderRing({ isGoalCompleted: true, isUpdatingGoal: true });
			expect(getAllByRole('heading', { level: 2 })[0].textContent).toBe(goalCopy.RING_TITLE_GOAL_COMPLETED);
		});
	});

	describe('modalVariantDescriptionText - completed state', () => {
		/* eslint-disable max-len */
		const completedCases = [
			[ID_WOMENS_EQUALITY, 'Women', `Thank you for supporting ${GOAL_LOANS} women and turning your commitment into impact.`],
			[ID_SUPPORT_ALL, 'Choose as I go', `Thank you for supporting ${GOAL_LOANS} borrowers and turning your commitment into impact.`],
			[ID_CLIMATE_ACTION, 'Climate Action', `Thank you for supporting ${GOAL_LOANS} eco-friendly loans and turning your commitment into impact.`],
			[ID_REFUGEE_EQUALITY, 'Refugees', `Thank you for supporting ${GOAL_LOANS} refugees and turning your commitment into impact.`],
			[ID_BASIC_NEEDS, 'Basic Needs', `Thank you for supporting ${GOAL_LOANS} basic needs loans and turning your commitment into impact.`],
			[ID_US_ECONOMIC_EQUALITY, 'U.S. Entrepreneurs', `Thank you for supporting ${GOAL_LOANS} U.S. entrepreneurs and turning your commitment into impact.`],
		];
		/* eslint-enable max-len */

		it.each(completedCases)('shows correct copy for %s', (categoryId, categoryName, expectedText) => {
			const { container } = renderRing({ isGoalCompleted: true, categoryId, categoryName });
			expect(container.querySelector('.modal-description-text').textContent).toBe(expectedText);
		});
	});

	describe('modalVariantDescriptionText - in-progress state', () => {
		/* eslint-disable max-len */
		const inProgressCases = [
			[ID_WOMENS_EQUALITY, 'Women', `You're already on your way to making ${GOAL_LOANS} loans to women this year.`],
			[ID_SUPPORT_ALL, 'Choose as I go', `You're already on your way to making ${GOAL_LOANS} loans this year.`],
			[ID_CLIMATE_ACTION, 'Climate Action', `You're already on your way to making ${GOAL_LOANS} eco-friendly loans this year.`],
			[ID_REFUGEE_EQUALITY, 'Refugees', `You're already on your way to making ${GOAL_LOANS} loans to refugees this year.`],
			[ID_BASIC_NEEDS, 'Basic Needs', `You're already on your way to making ${GOAL_LOANS} loans to basic needs this year.`],
			[ID_US_ECONOMIC_EQUALITY, 'U.S. Entrepreneurs', `You're already on your way to making ${GOAL_LOANS} loans to U.S. entrepreneurs this year.`],
		];
		/* eslint-enable max-len */

		it.each(inProgressCases)('shows correct copy for %s', (categoryId, categoryName, expectedText) => {
			const { container } = renderRing({ goalProgress: 2, categoryId, categoryName });
			expect(container.querySelector('.modal-description-text').textContent).toBe(expectedText);
		});
	});

	describe('modalVariantDescriptionText - goal just set (no progress)', () => {
		it('shows "begins here" copy for support-all', () => {
			const { container } = renderRing({ categoryId: ID_SUPPORT_ALL, categoryName: 'Choose as I go' });
			expect(container.querySelector('.modal-description-text').textContent)
				.toBe(`Your support to ${GOAL_LOANS} loans begins here.`);
		});

		it('shows "begins here" copy with category for women', () => {
			const { container } = renderRing({});
			expect(container.querySelector('.modal-description-text').textContent)
				.toBe(`Your support to ${GOAL_LOANS} loans for women begins here.`);
		});
	});

	describe('buttonText', () => {
		it('shows "Continue my impact" when goal is completed', () => {
			const { getByRole } = renderRing({ isGoalCompleted: true });
			expect(getByRole('button', { name: goalCopy.RING_BUTTON_GOAL_COMPLETED })).toBeTruthy();
		});

		it('shows "Track my progress" for mykiva url with existing progress', () => {
			const { getByRole } = renderRing({ goToUrl: '/mykiva', goalProgress: 2 });
			expect(getByRole('button', { name: goalCopy.RING_BUTTON_HAS_PROGRESS_ON_MYKIVA })).toBeTruthy();
		});

		it('shows "Let\'s do this" for modal with no progress', () => {
			const { getByRole } = renderRing({});
			expect(getByRole('button', { name: goalCopy.RING_BUTTON_NEW_GOAL })).toBeTruthy();
		});

		it('shows "View impact progress" for card variant at 100%', () => {
			const { getByRole } = renderRing({ variant: 'card', goalProgressPercentage: 100 });
			expect(getByRole('button', { name: goalCopy.RING_BUTTON_CARD_GOAL_COMPLETED })).toBeTruthy();
		});

		it('shows "Work towards your goal" for card variant below 100%', () => {
			const { getByRole } = renderRing({ variant: 'card', goalProgressPercentage: 50 });
			expect(getByRole('button', { name: goalCopy.RING_BUTTON_CARD_IN_PROGRESS })).toBeTruthy();
		});

		it('shows the recap CTA for a card variant offering the goal recap', () => {
			const { getByRole } = renderRing({
				variant: 'card',
				goalProgressPercentage: 100,
				showRecapCta: true,
			});
			const recapButton = getByRole('button', { name: RECAP_CTA_LABEL });
			expect(recapButton).toBeTruthy();
			expect(recapButton.classList.contains('focus-visible:tw-outline')).toBe(true);
			expect(recapButton.classList.contains('focus-visible:tw-outline-eco-green-3')).toBe(true);
		});
	});

	describe('edit button behavior', () => {
		it('shows "Edit goal" button when on /goal-setting path and goal not completed', () => {
			const { getByRole } = renderRing({ isGoalCompleted: false });
			expect(getByRole('button', { name: /Edit goal/i })).toBeTruthy();
		});

		it('hides edit button when goal is completed even on /goal-setting path', () => {
			const { queryByRole } = renderRing({ isGoalCompleted: true });
			expect(queryByRole('button', { name: /Edit goal/i })).toBeNull();
		});

		it('emits edit-goal-from-settings when edit button is clicked', async () => {
			const { getByRole, emitted } = renderRing({ isGoalCompleted: false });
			const editButton = getByRole('button', { name: /Edit goal/i });
			await editButton.click();
			expect(emitted()['edit-goal-from-settings']).toBeTruthy();
		});

		it('emits edit-button-click when edit icon in card variant is clicked', async () => {
			const { getByRole, emitted } = renderRing({ variant: 'card' });
			const editLink = getByRole('button', { name: 'Edit' });
			await editLink.click();
			expect(emitted()['edit-button-click']).toBeTruthy();
		});
	});
});

describe('GoalProgressRing days left countdown', () => {
	// The ring resolves the countdown itself after mount from the goal's start date and the
	// goalDate-aware "now", so these tests pin "today" through the route exactly as MyKiva QA does.
	const GOAL_DATE_STARTED = '2026-02-01T12:00:00.000Z'; // a 2026 goal in every timezone
	const renderCard = props => renderRing({
		variant: 'card',
		goalDateStarted: GOAL_DATE_STARTED,
		goalProgressPercentage: 40,
		...props,
	});
	const pinToday = date => {
		currentRoute.value.query = { goalDate: date };
	};

	afterEach(() => {
		// Clear the goalDate so it never leaks into other tests' "now".
		currentRoute.value.query = {};
	});

	it('shows the countdown copy with its icon in the card variant inside the window', async () => {
		pinToday('2026-11-15');
		const { getByTestId } = renderCard();
		await nextTick();
		const countdown = getByTestId('goal-days-left');
		expect(countdown.textContent).toContain(goalCopy.daysLeftInGoalYear(47));
		expect(countdown.querySelector('svg')).not.toBeNull();
	});

	it('uses the singular copy on the last day', async () => {
		pinToday('2026-12-31');
		const { getByTestId } = renderCard();
		await nextTick();
		expect(getByTestId('goal-days-left').textContent).toContain('1 day left!');
	});

	it('renders no countdown outside the 90-day window', async () => {
		pinToday('2026-06-15');
		const { queryByTestId } = renderCard();
		await nextTick();
		expect(queryByTestId('goal-days-left')).toBeNull();
	});

	it('renders no countdown once the goal is complete, even inside the window', async () => {
		pinToday('2026-11-15');
		const { queryByTestId } = renderCard({ goalProgressPercentage: COMPLETED_GOAL_THRESHOLD });
		await nextTick();
		expect(queryByTestId('goal-days-left')).toBeNull();
	});

	it('never renders the countdown in the modal variant', async () => {
		pinToday('2026-11-15');
		const { queryByTestId } = renderRing({ variant: 'modal', goalDateStarted: GOAL_DATE_STARTED });
		await nextTick();
		expect(queryByTestId('goal-days-left')).toBeNull();
	});

	it('renders no countdown without a goal start date', async () => {
		pinToday('2026-11-15');
		const { queryByTestId } = renderCard({ goalDateStarted: null });
		await nextTick();
		expect(queryByTestId('goal-days-left')).toBeNull();
	});

	it('keeps the Edit button next to the title when the countdown is shown', async () => {
		pinToday('2026-11-15');
		const { getByRole, getByTestId } = renderCard();
		await nextTick();
		expect(getByTestId('goal-days-left')).toBeTruthy();
		expect(getByRole('button', { name: 'Edit' })).toBeTruthy();
	});
});

describe('GoalProgressRing card title year', () => {
	afterEach(() => {
		currentRoute.value.query = {};
		// A ?goalDate on the route is saved to the cookie, which the next test would read.
		document.cookie = 'kv_goal_date=; path=/; max-age=0';
	});

	it('names the goal year from the route goalDate', () => {
		currentRoute.value.query = { goalDate: '2031-06-01' };
		const { container } = renderRing({ variant: 'card', categoryId: ID_SUPPORT_ALL });
		expect(container.textContent).toContain(goalCopy.ringTitleSupportAllCard(2031));
	});

	it('names the current year with no goalDate on the route', () => {
		const { container } = renderRing({ variant: 'card', categoryId: ID_SUPPORT_ALL });
		expect(container.textContent).toContain(goalCopy.ringTitleSupportAllCard(new Date().getFullYear()));
	});
});

describe('GoalProgressRing featured variant', () => {
	const trackEvent = vi.fn();
	const featuredProps = {
		variant: 'featured',
		categoryId: ID_WOMENS_EQUALITY,
		categoryName: 'women',
		goalLoans: 11,
		userName: 'Sam',
		goalProgress: 2,
		goalProgressPercentage: 18,
	};
	const renderFeatured = props => render(GoalProgressRing, {
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, $kvTrackEvent: trackEvent },
		},
		props: { ...featuredProps, ...props },
	});

	beforeEach(() => {
		trackEvent.mockClear();
	});

	it('shows the goal label and an Edit link', () => {
		const { getByTestId } = renderFeatured();
		expect(getByTestId('goal-card-label').textContent)
			.toBe(`Your ${new Date().getFullYear()} goal to support women`);
		expect(getByTestId('goal-card-edit').textContent.trim()).toBe('Edit');
	});

	it('emits edit-button-click and tracks edit-goal from the Edit link', async () => {
		const { getByTestId, emitted } = renderFeatured();
		await getByTestId('goal-card-edit').click();
		expect(emitted()['edit-button-click']).toBeTruthy();
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'edit-goal');
	});

	it('hides Edit once the goal is complete', () => {
		const { queryByTestId } = renderFeatured({ goalProgress: 11, goalProgressPercentage: 100 });
		expect(queryByTestId('goal-card-edit')).toBeNull();
	});

	/* eslint-disable max-len */
	it.each([
		[0, 0, 'Start with your first loan', 'Turn your intention into consistent impact.'],
		[2, 18, 'You\'ve started something powerful.', 'Let\'s keep it growing together.'],
		[6, 50, 'You\'re half way there!', 'You\'ve made real progress and real impact. Keep it going.'],
		[9, 80, 'You\'re close to the impact you imagined', 'Continue creating opportunity for others. Finish strong!'],
		[11, 100, 'You did it, Sam! You made it happen', 'Achieving your goal means you\'ve changed 11 lives this year.'],
	])('shows each band\'s title and subtitle at %i loans, %i%%', (goalProgress, goalProgressPercentage, title, subtitle) => {
		const { getByTestId, getByRole } = renderFeatured({ goalProgress, goalProgressPercentage });
		expect(getByTestId('goal-card-title').textContent).toBe(title);
		expect(getByRole('heading', { level: 3, name: title })).toBe(getByTestId('goal-card-title'));
		expect(getByTestId('goal-card-subtitle').textContent).toBe(subtitle);
	});
	/* eslint-enable max-len */

	it('labels and tracks the button by progress', async () => {
		const first = renderFeatured();
		await first.getByTestId('goal-card-cta').click();
		expect(first.getByTestId('goal-card-cta').textContent.trim()).toBe('Work toward your goal');
		expect(trackEvent).toHaveBeenCalledTimes(1);
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'continue-towards-goal');
		expect(first.emitted()['button-click']).toHaveLength(1);
		first.unmount();

		trackEvent.mockClear();
		const done = renderFeatured({ goalProgress: 11, goalProgressPercentage: 100 });
		expect(done.getByTestId('goal-card-cta').textContent.trim()).toBe('View your achievements');
		await done.getByTestId('goal-card-cta').click();
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'goal-complete-view-achievements');
	});

	it('emits view-goal-recap from the recap button', async () => {
		const { getByTestId, emitted } = renderFeatured({
			goalProgress: 11,
			goalProgressPercentage: 100,
			showRecapCta: true,
		});
		expect(getByTestId('goal-card-cta').textContent.trim()).toBe(RECAP_CTA_LABEL);
		await getByTestId('goal-card-cta').click();
		expect(emitted()['view-goal-recap']).toHaveLength(1);
		expect(emitted()['button-click']).toBeUndefined();
		expect(trackEvent).not.toHaveBeenCalled();
	});

	it('shows progress over target and stacks many digits', () => {
		const { getByTestId, unmount } = renderFeatured();
		expect(getByTestId('goal-card-progress').textContent.trim()).toBe('2');
		expect(getByTestId('goal-card-target').textContent.trim()).toBe('/11');
		unmount();

		const many = renderFeatured({ goalLoans: 2000, goalProgress: 1250, goalProgressPercentage: 62 });
		expect(many.getByTestId('goal-card-progress').parentElement.classList.contains('tw-flex-col')).toBe(true);
	});

	it('shows no days-left line', async () => {
		currentRoute.value.query = { goalDate: '2026-11-15' };
		const { queryByTestId } = renderFeatured({ goalDateStarted: '2026-02-01T12:00:00.000Z' });
		await nextTick();
		currentRoute.value.query = {};
		expect(queryByTestId('goal-days-left')).toBeNull();
	});
});
