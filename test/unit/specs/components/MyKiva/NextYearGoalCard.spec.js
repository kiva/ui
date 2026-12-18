/* eslint-disable import/no-extraneous-dependencies */
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import confetti from 'canvas-confetti';
import NextYearGoalCard from '#src/components/MyKiva/NextYearGoalCard';
import { COMPLETED_GOAL_THRESHOLD, GOAL_STATUS } from '#src/composables/useGoalData';
import { ID_US_ECONOMIC_EQUALITY } from '#src/composables/useBadgeData';
import goalCopy from '#src/util/goalCopy';

vi.mock('canvas-confetti', () => ({
	default: vi.fn(),
}));

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('vue-router', () => ({
	useRouter: () => router,
}));

vi.mock('@kiva/kv-components', () => ({
	KvButton: {
		template: '<button><slot /></button>',
	},
	KvLoadingPlaceholder: {
		template: '<div />',
	},
}));

describe('NextYearGoalCard', () => {
	const createGoalData = ({ hideGoalCard = false } = {}) => ({
		getCtaHref: vi.fn(() => '/lend'),
		getGoalDisplayName: vi.fn(() => 'US entrepreneurs'),
		goalProgressPercentage: ref(COMPLETED_GOAL_THRESHOLD),
		hideGoalCard: ref(hideGoalCard),
		setHideGoalCardPreference: vi.fn(),
	});

	const mountCard = ({ goalData = createGoalData(), props = {} } = {}) => {
		const trackEvent = vi.fn();
		const wrapper = mount(NextYearGoalCard, {
			props: {
				userGoal: {
					category: ID_US_ECONOMIC_EQUALITY,
					target: 5,
					status: GOAL_STATUS.COMPLETED,
				},
				goalProgress: 5,
				loading: false,
				hideGoalCard: false,
				...props,
			},
			global: {
				provide: {
					goalData,
					$kvTrackEvent: trackEvent,
				},
				directives: {
					kvTrackEvent: () => ({}),
				},
				stubs: {
					GoalProgressRing: {
						name: 'GoalProgressRing',
						props: ['showRecapCta', 'goalDateStarted', 'layout'],
						template: '<div data-testid="goal-progress-ring" />',
					},
				},
			},
		});
		return { wrapper, goalData, trackEvent };
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('shows confetti when mounted with a completed visible goal', () => {
		const { goalData } = mountCard();

		expect(confetti).toHaveBeenCalledTimes(1);
		expect(goalData.setHideGoalCardPreference).not.toHaveBeenCalled();
	});

	// The card no longer unrenders after completion, so the preference is what stops this.
	it('does not repeat the confetti once the completion has been announced', () => {
		mountCard({ goalData: createGoalData({ hideGoalCard: true }) });

		expect(confetti).not.toHaveBeenCalled();
	});

	describe('goal recap entry point', () => {
		const GOAL_YEAR = 2026;
		const recapProps = {
			showRecapCta: true,
			userGoal: {
				category: ID_US_ECONOMIC_EQUALITY,
				target: 5,
				status: GOAL_STATUS.COMPLETED,
				dateStarted: `${GOAL_YEAR}-02-01`,
			},
		};

		it('offers the recap CTA to the progress ring', () => {
			const { wrapper } = mountCard({ props: recapProps });

			expect(wrapper.findComponent({ name: 'GoalProgressRing' }).props('showRecapCta')).toBe(true);
		});

		it('emits the goal year instead of navigating when the recap CTA is pressed', async () => {
			const { wrapper, goalData, trackEvent } = mountCard({ props: recapProps });

			await wrapper.findComponent({ name: 'GoalProgressRing' }).vm.$emit('button-click');

			expect(wrapper.emitted('view-goal-recap')).toEqual([[GOAL_YEAR]]);
			expect(goalData.getCtaHref).not.toHaveBeenCalled();
			expect(trackEvent).not.toHaveBeenCalled();
		});

		it('keeps the continue behavior when the recap is not offered', async () => {
			const { wrapper } = mountCard({
				props: { ...recapProps, showRecapCta: false },
			});

			await wrapper.findComponent({ name: 'GoalProgressRing' }).vm.$emit('button-click');

			expect(wrapper.emitted('view-goal-recap')).toBeUndefined();
		});
	});

	it('uses date-based title copy', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-15T12:00:00'));

		const { wrapper } = mountCard({
			props: {
				userGoal: null,
				prevYearLoans: 2,
			},
		});

		expect(wrapper.text()).toContain('Last year, you helped 2 women shape their futures');
		expect(wrapper.text()).not.toContain("You haven't set your goal yet!");
	});

	it('uses the loan question subtitle before April', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-31T12:00:00'));

		const { wrapper } = mountCard({
			props: {
				userGoal: null,
				prevYearLoans: 30,
			},
		});

		expect(wrapper.text()).toContain('Last year, you helped 30 women shape their futures');
		expect(wrapper.text()).toContain(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
		expect(wrapper.text()).not.toContain('Make helping others a habit.');
	});

	it('uses the habit prompt subtitle starting April', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-04-01T12:00:00'));

		const { wrapper } = mountCard({
			props: {
				userGoal: null,
				prevYearLoans: 30,
			},
		});

		expect(wrapper.text()).toContain(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		expect(wrapper.text()).toContain('Make helping others a habit.');
		expect(wrapper.text()).toContain("We'll help you make it happen.");
		expect(wrapper.text()).not.toContain(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
	});

	it('shows the illustration on a panel above the copy when no goal is set', () => {
		const { wrapper } = mountCard({
			props: {
				userGoal: null,
				prevYearLoans: 2,
			},
		});

		const panel = wrapper.find('.next-year-goal-card__panel');
		const svg = panel.find('svg.next-year-goal-card__illustration');
		expect(svg.attributes('aria-hidden')).toBe('true');
		expect(svg.classes()).toContain('tw-h-auto');
		expect(svg.find('mask').attributes('id')).toBe('goal-signup-illustration-mask');
		expect(panel.element.previousElementSibling).toBeNull();
		expect(wrapper.find('button').element.nextElementSibling).toBeNull();
	});

	it('renders no panel when a goal is set', () => {
		const { wrapper } = mountCard();

		expect(wrapper.find('.next-year-goal-card__panel').exists()).toBe(false);
	});

	describe('days left countdown', () => {
		it('hands the goal start date to the ring, which resolves the countdown itself after mount', () => {
			const goalData = createGoalData();
			goalData.goalProgressPercentage.value = 40;
			const { wrapper } = mountCard({
				goalData,
				props: {
					userGoal: {
						category: ID_US_ECONOMIC_EQUALITY,
						target: 5,
						status: GOAL_STATUS.IN_PROGRESS,
						dateStarted: '2026-02-01T12:00:00.000Z',
					},
					goalProgress: 2,
				},
			});

			expect(wrapper.findComponent({ name: 'GoalProgressRing' }).props('goalDateStarted'))
				.toBe('2026-02-01T12:00:00.000Z');
		});
	});

	describe('completed goal button', () => {
		const clickContinue = wrapper => wrapper.findComponent({ name: 'GoalProgressRing' }).vm.$emit('button-click');

		afterEach(() => {
			document.body.innerHTML = '';
			router.push.mockReset();
		});

		it('scrolls to the achievements section when the page has it', async () => {
			const section = document.createElement('section');
			section.id = 'mykiva-achievements';
			section.scrollIntoView = vi.fn();
			document.body.appendChild(section);
			const { wrapper } = mountCard();

			await clickContinue(wrapper);

			expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
			expect(router.push).not.toHaveBeenCalled();
		});

		it('opens MyKiva\'s achievements from a page without them', async () => {
			const { wrapper } = mountCard();

			await clickContinue(wrapper);

			expect(router.push).toHaveBeenCalledWith({ path: '/mykiva', query: { goTo: 'mykiva-achievements' } });
		});
	});

	describe('pill', () => {
		const noGoal = { userGoal: null, prevYearLoans: 0 };
		const pill = wrapper => wrapper.find('[data-testid="goal-card-pill"]');

		it('is absent by default', () => {
			expect(pill(mountCard({ props: noGoal }).wrapper).exists()).toBe(false);
		});

		it('labels the sign-up tile when asked', () => {
			const found = pill(mountCard({ props: { ...noGoal, showPill: true } }).wrapper);

			expect(found.text()).toBe('My impact goal');
			expect(found.find('svg').attributes('aria-hidden')).toBe('true');
		});

		it('stays off the progress ring', () => {
			expect(pill(mountCard({ props: { showPill: true } }).wrapper).exists()).toBe(false);
		});
	});

	describe('layout', () => {
		it('stays stacked by default', () => {
			const { wrapper } = mountCard();

			expect(wrapper.classes()).not.toContain('next-year-goal-card--responsive');
			expect(wrapper.findComponent({ name: 'GoalProgressRing' }).props('layout')).toBe('stacked');
		});

		it('goes side by side when responsive and tells the ring', () => {
			const { wrapper } = mountCard({ props: { layout: 'responsive' } });

			expect(wrapper.classes()).toContain('next-year-goal-card--responsive');
			expect(wrapper.findComponent({ name: 'GoalProgressRing' }).props('layout')).toBe('responsive');
		});
	});
});
