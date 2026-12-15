/* eslint-disable import/no-extraneous-dependencies, vue/one-component-per-file */
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import JourneyCardCarousel from '#src/components/MyKiva/JourneyCardCarousel';
import CookieStore from '#src/util/cookieStore';
import { ID_BASIC_NEEDS, ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
import { globalOptions } from '../../../specUtils';

vi.mock('vue-router', () => ({
	useRouter: () => ({
		push: vi.fn(),
	}),
}));

vi.mock('#src/composables/useBreakpoints', () => ({
	default: () => ({
		isMobile: ref(false),
		isMedium: ref(false),
		isLarge: ref(true),
	}),
}));

vi.mock('#src/composables/useGoalData', async importOriginal => {
	const actual = await importOriginal();
	return {
		...actual,
		default: () => ({
			getCategoryLoansLastYear: () => 0,
			hasGoal: goal => !!goal && Object.keys(goal).length > 0,
		}),
	};
});

vi.mock('#src/util/imageUtils', () => ({
	optimizeContentfulUrl: url => url,
}));

vi.mock('@kiva/kv-components', async importOriginal => {
	const actual = await importOriginal();
	return {
		...actual,
		KvCarousel: defineComponent({
			name: 'KvCarousel',
			setup(_, { slots }) {
				return () => h(
					'div',
					{ class: 'kv-carousel-stub' },
					Object.keys(slots).sort().map(slotName => slots[slotName]?.())
				);
			},
		}),
		KvMaterialIcon: defineComponent({
			name: 'KvMaterialIcon',
			template: '<i />',
		}),
	};
});

const buildSlide = achievementKey => ({
	fields: {
		richText: {
			content: [{
				data: {
					target: {
						sys: { contentType: { sys: { id: 'uiSetting' } } },
						fields: { dataObject: { achievementKey } },
					},
				},
			}],
		},
	},
});
const buildBadge = (id, totalProgressToAchievement, target) => ({
	id,
	contentfulData: [{ id, level: 1, imageUrl: '/badge.svg' }],
	achievementData: {
		id,
		totalProgressToAchievement,
		tiers: [{
			level: 1, target, completedDate: null, learnMoreURL: '',
		}],
	},
	hasStarted: true,
	level: 1,
});
const slotOrder = wrapper => wrapper.findAll('.kv-carousel-stub > *')
	.map(el => el.element.tagName.toLowerCase());

describe('JourneyCardCarousel', () => {
	it('renders next-step achievement progress from parent-provided heroBadgeData', () => {
		const wrapper = mount(JourneyCardCarousel, {
			props: {
				inLendingStats: true,
				slides: [{
					fields: {
						richText: {
							content: [{
								data: {
									target: {
										sys: {
											contentType: {
												sys: { id: 'uiSetting' },
											},
										},
										fields: {
											dataObject: {
												achievementKey: ID_WOMENS_EQUALITY,
											},
										},
									},
								},
							}]
						},
					},
				}],
				slidesNumber: 3,
				heroTieredAchievements: [
					{
						id: ID_WOMENS_EQUALITY,
						description: 'Women challenge',
						totalProgressToAchievement: 6,
						loanPurchases: [],
						tiers: [
							{ target: 5, completedDate: null, learnMoreURL: '' },
							{ target: 10, completedDate: null, learnMoreURL: '' },
						],
					},
				],
				heroBadgeData: [
					{
						id: ID_WOMENS_EQUALITY,
						challengeName: 'Women',
						contentfulData: [
							{
								id: ID_WOMENS_EQUALITY,
								level: 1,
								levelName: '1',
								challengeName: 'Women',
								imageUrl: '/badge.svg',
							},
							{
								id: ID_WOMENS_EQUALITY,
								level: 2,
								levelName: '2',
								challengeName: 'Women',
								imageUrl: '/badge-2.svg',
							},
						],
						achievementData: {
							id: ID_WOMENS_EQUALITY,
							description: 'Women challenge',
							totalProgressToAchievement: 6,
							tiers: [
								{
									level: 1,
									target: 5,
									completedDate: null,
									learnMoreURL: ''
								},
								{
									level: 2,
									target: 10,
									completedDate: null,
									learnMoreURL: ''
								},
							],
						},
						hasStarted: true,
						level: 1,
					},
				],
				userInfo: {
					userPreferences: {
						preferences: '{}',
					},
				},
			},
			global: {
				provide: {
					apollo: {},
					cookieStore: new CookieStore({}),
					$kvTrackEvent: vi.fn(),
				},
				directives: {
					kvTrackEvent: () => ({}),
				},
				stubs: {
					MyKivaCard: {
						props: ['title'],
						template: '<div class="my-kiva-card-title">{{ title }}</div>',
					},
					MyKivaSharingModal: true,
					GoalCard: true,
					NextYearGoalCard: true,
					MyKivaEmailUpdatesCard: true,
					MyKivaLatestLoanCard: true,
					MyKivaSurveyCard: true,
					ThankYouCard: true,
				},
			},
		});

		expect(wrapper.find('.my-kiva-card-title').text()).toContain('Your progress: 6/10 loans');
	});

	it('renders gracefully when heroBadgeData is an empty array', () => {
		const wrapper = mount(JourneyCardCarousel, {
			props: {
				inLendingStats: true,
				slides: [{
					fields: {
						richText: {
							content: [{
								data: {
									target: {
										sys: {
											contentType: {
												sys: { id: 'uiSetting' },
											},
										},
										fields: {
											dataObject: {
												achievementKey: ID_WOMENS_EQUALITY,
											},
										},
									},
								},
							}]
						},
					},
				}],
				heroTieredAchievements: [],
				heroBadgeData: [],
				userInfo: {
					userPreferences: {
						preferences: '{}',
					},
				},
			},
			global: {
				provide: {
					apollo: {},
					cookieStore: new CookieStore({}),
					$kvTrackEvent: vi.fn(),
				},
				directives: {
					kvTrackEvent: () => ({}),
				},
				stubs: {
					MyKivaCard: {
						props: ['title'],
						template: '<div class="my-kiva-card-title">{{ title }}</div>',
					},
					MyKivaSharingModal: true,
					GoalCard: true,
					NextYearGoalCard: true,
					MyKivaEmailUpdatesCard: true,
					MyKivaLatestLoanCard: true,
					MyKivaSurveyCard: true,
					ThankYouCard: true,
				},
			},
		});

		// Should not crash; card does not render when no badge matches the slide
		expect(wrapper.find('.my-kiva-card-title').exists()).toBe(false);
	});

	const mountForAlmostFunded = showLendingNextStepsCards => mount(JourneyCardCarousel, {
		props: {
			inLendingStats: true,
			showLendingNextStepsCards,
			slidesNumber: 3,
			slides: [],
			heroTieredAchievements: [],
			heroBadgeData: [],
			userInfo: { userPreferences: { preferences: '{}' } },
		},
		global: {
			provide: { apollo: {}, cookieStore: new CookieStore({}), $kvTrackEvent: vi.fn() },
			directives: { kvTrackEvent: () => ({}) },
			stubs: {
				MyKivaCard: true,
				MyKivaSharingModal: true,
				NextYearGoalCard: true,
				MyKivaEmailUpdatesTransition: true,
				MyKivaLatestLoanCard: true,
				MyKivaSurveyCard: true,
				AlmostFundedNextStep: true,
			},
		},
	});

	it('injects and renders the Almost Funded next step when showLendingNextStepsCards is true', () => {
		const wrapper = mountForAlmostFunded(true);
		expect(wrapper.findComponent({ name: 'AlmostFundedNextStep' }).exists()).toBe(true);
	});

	it('does not render the Almost Funded next step when showLendingNextStepsCards is false', () => {
		const wrapper = mountForAlmostFunded(false);
		expect(wrapper.findComponent({ name: 'AlmostFundedNextStep' }).exists()).toBe(false);
	});

	describe('Colombia recovery fund next step', () => {
		const mountForCoRecoveryFund = props => mount(JourneyCardCarousel, {
			props: {
				inLendingStats: true,
				slidesNumber: 3,
				slides: [],
				heroTieredAchievements: [],
				heroBadgeData: [],
				userInfo: { userPreferences: { preferences: '{}' } },
				...props,
			},
			global: {
				provide: { apollo: {}, cookieStore: new CookieStore({}), $kvTrackEvent: vi.fn() },
				directives: { kvTrackEvent: () => ({}) },
				stubs: {
					MyKivaCard: true,
					MyKivaSharingModal: true,
					NextYearGoalCard: true,
					MyKivaEmailUpdatesTransition: true,
					MyKivaLatestLoanCard: true,
					MyKivaSurveyCard: true,
					AlmostFundedNextStep: true,
					ColombiaReliefNextStep: true,
				},
			},
		});

		it('does not render when showCoRecoveryFundCard is false', () => {
			const wrapper = mountForCoRecoveryFund({ showCoRecoveryFundCard: false });
			expect(wrapper.findComponent({ name: 'ColombiaReliefNextStep' }).exists()).toBe(false);
		});

		it('renders when showCoRecoveryFundCard is true', () => {
			const wrapper = mountForCoRecoveryFund({ showCoRecoveryFundCard: true });
			expect(wrapper.findComponent({ name: 'ColombiaReliefNextStep' }).exists()).toBe(true);
		});

		it('takes the slot ahead of Almost Funded, which is only preceded by the goal tile', () => {
			const wrapper = mountForCoRecoveryFund({
				showCoRecoveryFundCard: true,
				showLendingNextStepsCards: true,
				userGoal: { category: ID_WOMENS_EQUALITY, target: 5 },
				goalProgressLoading: false,
			});

			expect(slotOrder(wrapper)).toEqual([
				'next-year-goal-card-stub',
				'colombia-relief-next-step-stub',
				'almost-funded-next-step-stub',
			]);
		});

		it('trails the post-lending next steps rather than displacing them', () => {
			const wrapper = mountForCoRecoveryFund({
				showCoRecoveryFundCard: true,
				showPostLendingNextStepsCards: true,
				hideGoalCard: true,
				latestLoan: { id: 1 },
				userInfo: {
					userPreferences: { preferences: '{}' },
					communicationSettings: { lenderNews: true, loanUpdates: true },
				},
			});

			const order = slotOrder(wrapper);
			expect(order.indexOf('my-kiva-latest-loan-card-stub')).toBeLessThan(
				order.indexOf('colombia-relief-next-step-stub')
			);
		});
	});

	describe('Holiday fundraiser next step', () => {
		const mountForHolidayFundraiser = props => mount(JourneyCardCarousel, {
			props: {
				inLendingStats: true,
				slidesNumber: 3,
				slides: [],
				heroTieredAchievements: [],
				heroBadgeData: [],
				userInfo: { userPreferences: { preferences: '{}' } },
				...props,
			},
			global: {
				provide: { apollo: {}, cookieStore: new CookieStore({}), $kvTrackEvent: vi.fn() },
				directives: { kvTrackEvent: () => ({}) },
				stubs: {
					MyKivaCard: true,
					MyKivaSharingModal: true,
					NextYearGoalCard: true,
					MyKivaEmailUpdatesTransition: true,
					MyKivaLatestLoanCard: true,
					MyKivaSurveyCard: true,
					AlmostFundedNextStep: true,
					ColombiaReliefNextStep: true,
					HolidayFundraiserNextStep: true,
				},
			},
		});

		it('does not render when showHolidayFundraiserCard is false', () => {
			const wrapper = mountForHolidayFundraiser({ showHolidayFundraiserCard: false });
			expect(wrapper.findComponent({ name: 'HolidayFundraiserNextStep' }).exists()).toBe(false);
		});

		it('takes the slot right after the goal card, ahead of the other next steps', () => {
			const wrapper = mountForHolidayFundraiser({
				showHolidayFundraiserCard: true,
				showCoRecoveryFundCard: true,
				showLendingNextStepsCards: true,
				userGoal: { category: ID_WOMENS_EQUALITY, target: 5 },
				goalProgressLoading: false,
			});

			expect(slotOrder(wrapper)).toEqual([
				'next-year-goal-card-stub',
				'holiday-fundraiser-next-step-stub',
				'colombia-relief-next-step-stub',
			]);
		});

		it('leads a row with no slide limit, which skips the other priority cards', () => {
			const wrapper = mountForHolidayFundraiser({
				showHolidayFundraiserCard: true,
				slidesNumber: 0,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper)[0]).toBe('holiday-fundraiser-next-step-stub');
		});

		it('comes first when there is no goal card', () => {
			const wrapper = mountForHolidayFundraiser({
				showHolidayFundraiserCard: true,
				showLendingNextStepsCards: true,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper)[0]).toBe('holiday-fundraiser-next-step-stub');
		});
	});

	describe('Parents entrypoint next step', () => {
		const mountForParents = props => mount(JourneyCardCarousel, {
			props: {
				inLendingStats: true,
				slidesNumber: 3,
				slides: [],
				heroTieredAchievements: [],
				heroBadgeData: [],
				userInfo: { userPreferences: { preferences: '{}' } },
				...props,
			},
			global: {
				provide: { apollo: {}, cookieStore: new CookieStore({}), $kvTrackEvent: vi.fn() },
				directives: { kvTrackEvent: () => ({}) },
				stubs: {
					MyKivaCard: true,
					MyKivaSharingModal: true,
					NextYearGoalCard: true,
					MyKivaEmailUpdatesTransition: true,
					MyKivaLatestLoanCard: true,
					MyKivaSurveyCard: true,
					AlmostFundedNextStep: true,
					ColombiaReliefNextStep: true,
					HolidayFundraiserNextStep: true,
					ParentsNextStep: true,
				},
			},
		});

		it('does not render when parentsEntrypointEnabled is false', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: false,
				showLendingNextStepsCards: true,
				hideGoalCard: true,
			});

			expect(wrapper.findComponent({ name: 'ParentsNextStep' }).exists()).toBe(false);
		});

		it('follows the goal and holiday fundraiser cards', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: true,
				showHolidayFundraiserCard: true,
				showLendingNextStepsCards: true,
				userGoal: { category: ID_WOMENS_EQUALITY, target: 5 },
				goalProgressLoading: false,
			});

			expect(slotOrder(wrapper)).toEqual([
				'next-year-goal-card-stub',
				'holiday-fundraiser-next-step-stub',
				'parents-next-step-stub',
			]);
		});

		it('comes first when there is no goal or holiday fundraiser card', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: true,
				showLendingNextStepsCards: true,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper)[0]).toBe('parents-next-step-stub');
		});

		it('comes before the recovery fund card', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: true,
				showCoRecoveryFundCard: true,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper).slice(0, 2)).toEqual([
				'parents-next-step-stub',
				'colombia-relief-next-step-stub',
			]);
		});

		it('follows the holiday fundraiser card in a row with no slide limit', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: true,
				showHolidayFundraiserCard: true,
				slidesNumber: 0,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper).slice(0, 2)).toEqual([
				'holiday-fundraiser-next-step-stub',
				'parents-next-step-stub',
			]);
		});

		it('leads a row with no slide limit when there is no holiday fundraiser card', () => {
			const wrapper = mountForParents({
				parentsEntrypointEnabled: true,
				slidesNumber: 0,
				hideGoalCard: true,
			});

			expect(slotOrder(wrapper)[0]).toBe('parents-next-step-stub');
		});
	});

	describe('Almost Funded next step priority', () => {
		const mountForPriority = ({ badges = 2, cookieStore = new CookieStore({}), ...props } = {}) => {
			const keys = [ID_WOMENS_EQUALITY, ID_BASIC_NEEDS].slice(0, badges);
			return mount(JourneyCardCarousel, {
				props: {
					inLendingStats: true,
					showLendingNextStepsCards: true,
					slidesNumber: 3,
					goalProgressLoading: false,
					userGoal: { category: ID_WOMENS_EQUALITY, target: 5 },
					slides: keys.map(buildSlide),
					heroBadgeData: keys.map((id, index) => buildBadge(id, index + 1, 10)),
					userInfo: { userPreferences: { preferences: '{}' } },
					...props,
				},
				global: {
					...globalOptions,
					provide: { ...globalOptions.provide, cookieStore, $kvTrackEvent: vi.fn() },
					stubs: {
						MyKivaCard: true,
						MyKivaSharingModal: true,
						NextYearGoalCard: true,
						MyKivaEmailUpdatesTransition: true,
						MyKivaLatestLoanCard: true,
						MyKivaSurveyCard: true,
						AlmostFundedNextStep: true,
						ColombiaReliefNextStep: true,
						HolidayFundraiserNextStep: true,
						ParentsNextStep: true,
					},
				},
			});
		};

		const atDate = iso => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date(iso));
		};

		// Vitest keeps process.env as a plain copy, so TZ cannot change mid-run; the calendar fields come from Intl.
		const inZone = timeZone => {
			const field = (date, type) => Number(
				new Intl.DateTimeFormat('en-US', {
					timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
				}).formatToParts(date).find(part => part.type === type).value
			);
			// Dates made under fake timers do not inherit from the global Date.prototype, so spy on their own chain.
			let dateProto = Object.getPrototypeOf(new Date());
			while (!Object.prototype.hasOwnProperty.call(dateProto, 'getMonth')) {
				dateProto = Object.getPrototypeOf(dateProto);
			}
			vi.spyOn(dateProto, 'getFullYear').mockImplementation(function getFullYear() {
				return field(this, 'year');
			});
			vi.spyOn(dateProto, 'getMonth').mockImplementation(function getMonth() {
				return field(this, 'month') - 1;
			});
			vi.spyOn(dateProto, 'getDate').mockImplementation(function getDate() {
				return field(this, 'day');
			});
		};

		afterEach(() => {
			vi.restoreAllMocks();
			vi.useRealTimers();
		});

		it('trails the achievements from January through March', () => {
			atDate('2027-02-15T12:00:00');

			expect(slotOrder(mountForPriority())).toEqual([
				'next-year-goal-card-stub',
				'my-kiva-card-stub',
				'my-kiva-card-stub',
			]);
		});

		it('fills the last slot when fewer than three other cards exist, through March 31', () => {
			atDate('2027-03-31T12:00:00');

			expect(slotOrder(mountForPriority({ badges: 1 }))).toEqual([
				'next-year-goal-card-stub',
				'my-kiva-card-stub',
				'almost-funded-next-step-stub',
			]);
		});

		it('keeps its slot right after the goal card from April', () => {
			atDate('2027-04-01T12:00:00');

			expect(slotOrder(mountForPriority())).toEqual([
				'next-year-goal-card-stub',
				'almost-funded-next-step-stub',
				'my-kiva-card-stub',
			]);
		});

		it('follows the goalDate override', () => {
			atDate('2026-12-15T12:00:00');

			const wrapper = mountForPriority({ cookieStore: new CookieStore({ kv_goal_date: '2027-02-15' }) });

			expect(slotOrder(wrapper)).toEqual([
				'next-year-goal-card-stub',
				'my-kiva-card-stub',
				'my-kiva-card-stub',
			]);
		});

		it('stays behind the campaign cards and the achievements', () => {
			atDate('2027-02-15T12:00:00');

			const wrapper = mountForPriority({ badges: 1, hideGoalCard: true, showHolidayFundraiserCard: true });

			expect(slotOrder(wrapper)).toEqual([
				'holiday-fundraiser-next-step-stub',
				'my-kiva-card-stub',
				'almost-funded-next-step-stub',
			]);
		});

		it('follows the local calendar of each lender at the end of the window', () => {
			atDate('2027-04-01T00:30:00Z');

			inZone('Europe/Madrid');
			expect(slotOrder(mountForPriority())).toEqual([
				'next-year-goal-card-stub',
				'almost-funded-next-step-stub',
				'my-kiva-card-stub',
			]);

			inZone('America/Los_Angeles');
			expect(slotOrder(mountForPriority())).toEqual([
				'next-year-goal-card-stub',
				'my-kiva-card-stub',
				'my-kiva-card-stub',
			]);
		});
	});

	describe('goal recap entry point', () => {
		const GOAL_YEAR = new Date().getFullYear();

		const mountWithGoal = ({
			goalInReviewEnable = true,
			status = 'completed',
			showRecapCta = true,
		} = {}) => mount(
			JourneyCardCarousel,
			{
				props: {
					inLendingStats: true,
					goalInReviewEnable,
					showRecapCta,
					goalProgress: 5,
					goalProgressLoading: false,
					userGoal: {
						category: ID_WOMENS_EQUALITY,
						target: 5,
						status,
						dateStarted: `${GOAL_YEAR}-02-01`,
					},
					slidesNumber: 3,
					slides: [],
					heroTieredAchievements: [],
					heroBadgeData: [],
					userInfo: { userPreferences: { preferences: '{}' } },
				},
				global: {
					provide: { apollo: {}, cookieStore: new CookieStore({}), $kvTrackEvent: vi.fn() },
					directives: { kvTrackEvent: () => ({}) },
					stubs: {
						MyKivaCard: true,
						MyKivaSharingModal: true,
						NextYearGoalCard: {
							name: 'NextYearGoalCard',
							props: ['showRecapCta'],
							template: '<div />',
						},
						MyKivaEmailUpdatesTransition: true,
						MyKivaLatestLoanCard: true,
						MyKivaSurveyCard: true,
						AlmostFundedNextStep: true,
					},
				},
			},
		);

		it('offers the recap on the goal tile for a completed goal this year', () => {
			const wrapper = mountWithGoal();
			expect(wrapper.findComponent({ name: 'NextYearGoalCard' }).props('showRecapCta')).toBe(true);
		});

		// LendingStats owns the decision (see useGoalRecapEntryPoint); the tile relays it.
		it('leaves the goal tile alone when the page says there is no recap to offer', () => {
			const wrapper = mountWithGoal({ showRecapCta: false });
			expect(wrapper.findComponent({ name: 'NextYearGoalCard' }).props('showRecapCta')).toBe(false);
		});

		it('passes the requested recap year up to the page', async () => {
			const wrapper = mountWithGoal();

			await wrapper.findComponent({ name: 'NextYearGoalCard' }).vm.$emit('view-goal-recap', GOAL_YEAR);

			expect(wrapper.emitted('view-goal-recap')).toEqual([[GOAL_YEAR]]);
		});
	});

	describe('goal card impression tracking', () => {
		const inProgressGoal = {
			category: ID_WOMENS_EQUALITY,
			target: 5,
			status: 'in-progress',
		};

		const mountForImpression = ({ props = {}, goalProgressPercentage = 40 } = {}) => {
			const trackEvent = vi.fn();
			const wrapper = mount(JourneyCardCarousel, {
				props: {
					inLendingStats: true,
					goalProgress: 2,
					goalProgressLoading: false,
					userGoal: {},
					slides: [],
					heroTieredAchievements: [],
					heroBadgeData: [],
					userInfo: { userPreferences: { preferences: '{}' } },
					...props,
				},
				global: {
					provide: {
						apollo: {},
						cookieStore: new CookieStore({}),
						$kvTrackEvent: trackEvent,
						goalData: { goalProgressPercentage: ref(goalProgressPercentage) },
					},
					directives: { kvTrackEvent: () => ({}) },
					stubs: {
						MyKivaCard: true,
						MyKivaSharingModal: true,
						NextYearGoalCard: true,
						MyKivaEmailUpdatesTransition: true,
						MyKivaLatestLoanCard: true,
						MyKivaSurveyCard: true,
						AlmostFundedNextStep: true,
					},
				},
			});
			return { wrapper, trackEvent };
		};

		const goalImpressions = trackEvent => trackEvent.mock.calls
			.filter(([category]) => category === 'portfolio');

		it('fires view/set-annual-goal for a no-goal lender with no loading transition', () => {
			const { trackEvent } = mountForImpression();

			expect(trackEvent).toHaveBeenCalledWith('portfolio', 'view', 'set-annual-goal');
		});

		it('fires show/goal-set with category and target for an in-progress goal', () => {
			const { trackEvent } = mountForImpression({ props: { userGoal: inProgressGoal } });

			expect(trackEvent).toHaveBeenCalledWith('portfolio', 'show', 'goal-set', ID_WOMENS_EQUALITY, 5);
		});

		it('fires the impression only once', async () => {
			const { wrapper, trackEvent } = mountForImpression();

			await wrapper.setProps({ hideGoalCard: true });
			await wrapper.setProps({ hideGoalCard: false });

			expect(goalImpressions(trackEvent)).toHaveLength(1);
		});

		it('does not fire again when the slides remount', async () => {
			const { wrapper, trackEvent } = mountForImpression();

			// Changing the slide count changes the KvCarousel key, remounting the goal card.
			await wrapper.setProps({ showLendingNextStepsCards: true });

			expect(goalImpressions(trackEvent)).toHaveLength(1);
		});

		it('waits for the data when the goal starts out loading', async () => {
			const { wrapper, trackEvent } = mountForImpression({ props: { goalProgressLoading: true } });

			expect(goalImpressions(trackEvent)).toHaveLength(0);

			await wrapper.setProps({ goalProgressLoading: false });

			expect(trackEvent).toHaveBeenCalledWith('portfolio', 'view', 'set-annual-goal');
		});

		it('stays quiet while the goal card is hidden', () => {
			const { trackEvent } = mountForImpression({ props: { hideGoalCard: true } });

			expect(goalImpressions(trackEvent)).toHaveLength(0);
		});

		it('stays quiet for a completed goal', () => {
			const { trackEvent } = mountForImpression({
				props: { userGoal: { ...inProgressGoal, status: 'completed' } },
				goalProgressPercentage: 100,
			});

			expect(goalImpressions(trackEvent)).toHaveLength(0);
		});

		it('stays quiet outside the lending stats carousel', () => {
			const { trackEvent } = mountForImpression({ props: { inLendingStats: false } });

			expect(goalImpressions(trackEvent)).toHaveLength(0);
		});
	});

	describe('goal category achievement order', () => {
		it('keeps the goal category achievement last when the latest loan is in that category', () => {
			const wrapper = mount(JourneyCardCarousel, {
				props: {
					inLendingStats: true,
					slidesNumber: 3,
					goalProgressLoading: false,
					userGoal: { category: ID_WOMENS_EQUALITY, target: 5 },
					slides: [buildSlide(ID_WOMENS_EQUALITY), buildSlide(ID_BASIC_NEEDS)],
					heroBadgeData: [
						buildBadge(ID_WOMENS_EQUALITY, 6, 10),
						buildBadge(ID_BASIC_NEEDS, 2, 5),
					],
					userInfo: {
						userPreferences: { preferences: '{}' },
						transactions: {
							values: [{
								type: 'loan_purchase',
								createTime: new Date().toISOString(),
								loan: { gender: 'female' },
							}],
						},
					},
				},
				global: {
					provide: {
						apollo: {},
						cookieStore: new CookieStore({}),
						$kvTrackEvent: vi.fn(),
					},
					directives: {
						kvTrackEvent: () => ({}),
					},
					stubs: {
						MyKivaCard: {
							props: ['title'],
							template: '<div class="my-kiva-card-title">{{ title }}</div>',
						},
						MyKivaSharingModal: true,
						NextYearGoalCard: true,
					},
				},
			});

			const titles = wrapper.findAll('.my-kiva-card-title').map(card => card.text());
			expect(titles).toEqual(['Your progress: 2/5 loans', 'Your progress: 6/10 loans']);
		});
	});
});
