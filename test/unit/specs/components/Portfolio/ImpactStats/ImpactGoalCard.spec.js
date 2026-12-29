/* eslint-disable import/no-extraneous-dependencies */
import {
	enableAutoUnmount,
	flushPromises,
	mount,
} from '@vue/test-utils';
import { computed, nextTick, ref } from 'vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import { GOAL_STATUS } from '#src/composables/useGoalData';
import { ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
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

vi.mock('#src/composables/useImpactGoal', () => ({
	default: () => impactGoal,
}));

const NextYearGoalCard = {
	name: 'NextYearGoalCard',
	props: {
		userGoal: Object,
		goalProgress: Number,
		loading: Boolean,
		prevYearLoans: Number,
		chooseAsIGoDefault: Boolean,
		hideGoalCard: Boolean,
		showRecapCta: Boolean,
		showPill: Boolean,
		layout: String,
	},
	emits: ['open-goal-modal', 'view-goal-recap'],
	template: '<div></div>',
};

const GoalSettingModal = {
	name: 'GoalSettingModal',
	props: {
		show: Boolean,
		showGoalSelector: Boolean,
		totalLoans: Number,
		categoriesLoanCount: Object,
		tieredAchievements: Array,
		isGoalSet: Boolean,
		isUpdatingGoal: Boolean,
	},
	emits: ['set-goal', 'close-goal-modal'],
	template: '<div></div>',
};

const IN_PROGRESS = {
	category: ID_WOMENS_EQUALITY,
	target: 5,
	status: GOAL_STATUS.IN_PROGRESS,
	dateStarted: '2026-03-01',
};
const COMPLETED = { ...IN_PROGRESS, status: GOAL_STATUS.COMPLETED };
const LAST_YEAR_ACHIEVEMENTS = [{ id: ID_WOMENS_EQUALITY, totalProgressToAchievement: 5 }];
const PREFS = { category: ID_WOMENS_EQUALITY, target: 5 };

const buildGoalData = ({
	goal = {},
	progress = 0,
	percentage = 0,
	hideGoalCard = false,
} = {}) => ({
	userGoal: ref(goal),
	goalProgress: ref(progress),
	goalProgressPercentage: ref(percentage),
	hideGoalCard: ref(hideGoalCard),
	hasGoal: g => Boolean(g && Object.keys(g).length),
	getCategoryLoansLastYear: vi.fn(() => 3),
	hasViewedGoalRecapForYear: vi.fn(() => false),
	loadGoalData: vi.fn().mockResolvedValue(),
	storeGoalPreferences: vi.fn().mockResolvedValue(),
	updateCurrentGoal: vi.fn().mockResolvedValue(),
});

const mountCard = ({
	goalDate = '2026-06-01',
	goalData = buildGoalData(),
	experiment = {},
	goalInReviewEnable = false,
	loading = false,
	error = false,
} = {}) => {
	router.currentRoute.value = { path: '/portfolio/impact-beta', query: { goalDate } };
	const loadingRef = ref(loading);
	Object.assign(impactGoal, {
		goalData,
		goalDefaultCategoryExp: Object.assign(createGoalDefaultCategoryExp(), experiment),
		lastYearAchievements: computed(() => LAST_YEAR_ACHIEVEMENTS),
		goalInReviewEnable: computed(() => goalInReviewEnable),
		totalLoans: computed(() => 30),
		loading: loadingRef,
		error: ref(error),
	});
	const trackEvent = vi.fn();
	const wrapper = mount(ImpactGoalCard, {
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, $kvTrackEvent: trackEvent },
			stubs: { NextYearGoalCard, GoalSettingModal },
		},
	});

	return {
		wrapper,
		goalData,
		trackEvent,
		loading: loadingRef,
		tile: () => wrapper.findComponent({ name: 'NextYearGoalCard' }),
		modal: () => wrapper.findComponent({ name: 'GoalSettingModal' }),
		tracked: action => trackEvent.mock.calls.filter(call => call[2] === action),
	};
};

const saveGoal = async ({ tile, modal }) => {
	tile().vm.$emit('open-goal-modal');
	await nextTick();
	modal().vm.$emit('set-goal', PREFS);
	await flushPromises();
};

enableAutoUnmount(afterEach);

describe('ImpactGoalCard', () => {
	beforeEach(() => {
		router.push.mockClear();
	});

	it('shows the sign-up tile with the pill, side by side', () => {
		const { tile, goalData } = mountCard();

		expect(tile().props()).toEqual({
			userGoal: {},
			goalProgress: 0,
			loading: false,
			prevYearLoans: 3,
			chooseAsIGoDefault: false,
			hideGoalCard: true,
			showRecapCta: false,
			showPill: true,
			layout: 'responsive',
		});
		expect(goalData.getCategoryLoansLastYear).toHaveBeenCalledWith(LAST_YEAR_ACHIEVEMENTS);
	});

	it('uses last year\'s people count for choose as I go', () => {
		const { tile } = mountCard({ experiment: { chooseAsIGoDefault: true, peopleLoansLastYear: 7 } });

		expect(tile().props()).toMatchObject({ prevYearLoans: 7, chooseAsIGoDefault: true });
	});

	it('passes an active goal and its progress', () => {
		const { tile } = mountCard({ goalData: buildGoalData({ goal: IN_PROGRESS, progress: 2 }) });

		expect(tile().props('userGoal')).toEqual(IN_PROGRESS);
		expect(tile().props('goalProgress')).toBe(2);
	});

	it('still shows a completed goal that has been celebrated', () => {
		const { tile } = mountCard({ goalData: buildGoalData({ goal: COMPLETED, hideGoalCard: true }) });

		expect(tile().props('userGoal')).toEqual(COMPLETED);
		expect(tile().props('hideGoalCard')).toBe(true);
	});

	it('shows the sign-up tile in late December', () => {
		const { tile } = mountCard({ goalDate: '2026-12-28' });

		expect(tile().exists()).toBe(true);
		expect(tile().props('userGoal')).toEqual({});
	});

	it('passes loading to the tile', () => {
		const { tile } = mountCard({ loading: true });

		expect(tile().props('loading')).toBe(true);
	});

	it('shows the error card instead of the tile', () => {
		const { wrapper, tile } = mountCard({ error: true });

		expect(tile().exists()).toBe(false);
		expect(wrapper.text()).toContain('We couldn\'t load this right now.');
	});

	it('offers the recap once the completion was announced', () => {
		const announced = mountCard({
			goalData: buildGoalData({ goal: COMPLETED, hideGoalCard: true }),
			goalInReviewEnable: true,
		});
		const unannounced = mountCard({
			goalData: buildGoalData({ goal: COMPLETED }),
			goalInReviewEnable: true,
		});

		expect(announced.tile().props('showRecapCta')).toBe(true);
		expect(unannounced.tile().props('showRecapCta')).toBe(false);
	});

	it('opens the goal modal to set a goal', async () => {
		const { tile, modal } = mountCard();
		expect(modal().exists()).toBe(false);

		tile().vm.$emit('open-goal-modal');
		await nextTick();

		expect(modal().props()).toEqual({
			show: true,
			showGoalSelector: true,
			totalLoans: 30,
			categoriesLoanCount: { [ID_WOMENS_EQUALITY]: 5 },
			tieredAchievements: LAST_YEAR_ACHIEVEMENTS,
			isGoalSet: false,
			isUpdatingGoal: false,
		});
	});

	it('opens the goal modal to edit', async () => {
		const { tile, modal, trackEvent } = mountCard({ goalData: buildGoalData({ goal: IN_PROGRESS }) });

		tile().vm.$emit('open-goal-modal', { updating: true });
		await nextTick();

		expect(modal().props('isUpdatingGoal')).toBe(true);
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'view', 'edit-goal-modal');
	});

	it('saves a new goal and reloads the tile on close', async () => {
		const card = mountCard();

		await saveGoal(card);

		expect(card.goalData.storeGoalPreferences).toHaveBeenCalledWith(PREFS, false);
		expect(card.modal().props('isGoalSet')).toBe(true);

		card.modal().vm.$emit('close-goal-modal');
		await flushPromises();

		expect(card.goalData.loadGoalData).toHaveBeenCalled();
		expect(card.modal().exists()).toBe(false);
	});

	it('opens the recap on MyKiva', () => {
		const { tile, trackEvent } = mountCard();

		tile().vm.$emit('view-goal-recap', 2026);

		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'view-goal-recap');
		expect(router.push).toHaveBeenCalledWith({
			path: '/mykiva',
			query: { goTo: 'goal-recap', recapYear: 2026 },
		});
	});

	it('tracks the sign-up impression once loaded', async () => {
		const { loading, tracked } = mountCard({ loading: true });
		expect(tracked('set-annual-goal')).toEqual([]);

		loading.value = false;
		await nextTick();

		expect(tracked('set-annual-goal')).toEqual([['portfolio', 'view', 'set-annual-goal']]);
	});

	it('tracks an active goal\'s impression', () => {
		const { tracked } = mountCard({
			goalData: buildGoalData({ goal: IN_PROGRESS, progress: 2, percentage: 40 }),
		});

		expect(tracked('goal-set')).toEqual([['portfolio', 'show', 'goal-set', ID_WOMENS_EQUALITY, 5]]);
	});

	it('tracks no impression while loading or on error', () => {
		[mountCard({ loading: true }), mountCard({ error: true })].forEach(({ tracked }) => {
			expect(tracked('set-annual-goal')).toEqual([]);
			expect(tracked('goal-set')).toEqual([]);
		});
	});

	it('tracks the impression once across a save', async () => {
		const card = mountCard();

		await saveGoal(card);
		card.goalData.userGoal.value = IN_PROGRESS;
		card.modal().vm.$emit('close-goal-modal');
		await flushPromises();

		expect(card.tracked('set-annual-goal')).toHaveLength(1);
		expect(card.tracked('goal-set')).toEqual([]);
	});
});
