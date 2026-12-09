/* eslint-disable import/no-extraneous-dependencies, vue/one-component-per-file */
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import MyKivaNextStepsContent from '#src/pages/MyKiva/MyKivaNextStepsContent';
import { POST_LENDING_NEXT_STEPS_COOKIE } from '#src/util/myKivaUtils';
import { MYKIVA_INPUT_FORM_KEY } from '#src/util/myKiva/myKivaJourneyCardUtils';

const mockPush = vi.fn();
const routeRef = ref({ query: {} });

vi.mock('vue-router', () => ({
	useRouter: () => ({
		push: mockPush,
		currentRoute: routeRef,
	}),
}));

const mockIsMobile = ref(false);

vi.mock('#src/composables/useBreakpoints', () => ({
	default: () => ({
		isMobile: mockIsMobile,
	}),
}));

const MyKivaContainerStub = defineComponent({
	name: 'MyKivaContainer',
	setup(_, { slots }) {
		return () => h('div', slots.default?.());
	},
});

const JourneyCardCarouselStub = defineComponent({
	name: 'JourneyCardCarousel',
	props: {
		hideGoalCard: {
			type: Boolean,
			default: false,
		},
		parentsEntrypointEnabled: {
			type: Boolean,
			default: false,
		},
	},
	template: '<div class="journey-card-carousel-stub" />',
});

const KvLoadingPlaceholderStub = defineComponent({
	name: 'KvLoadingPlaceholder',
	template: '<div class="kv-loading-placeholder-stub" />',
});

const buildGoalData = ({
	hideGoalCard = false,
	loading = false,
	userGoalAchieved = false,
} = {}) => ({
	checkCompletedGoal: vi.fn().mockResolvedValue(),
	goalProgress: ref(0),
	goalCardHiddenByPreference: ref(hideGoalCard),
	loading: ref(loading),
	loadGoalData: vi.fn().mockResolvedValue(),
	loadPreferences: vi.fn().mockResolvedValue(),
	storeGoalPreferences: vi.fn().mockResolvedValue(),
	updateCurrentGoal: vi.fn().mockResolvedValue(),
	userGoal: ref(null),
	userGoalAchieved: ref(userGoalAchieved),
});

const createWrapper = ({
	goalLoading = false,
	hideGoalCard = false,
	cookieValue,
	query = {},
	props = {},
	userGoalAchieved = false,
} = {}) => {
	routeRef.value = { query };
	const cookieStore = {
		get: vi.fn(name => (name === POST_LENDING_NEXT_STEPS_COOKIE ? cookieValue : undefined)),
		remove: vi.fn(),
	};

	const goalData = buildGoalData({ hideGoalCard, loading: goalLoading, userGoalAchieved });

	const wrapper = mount(MyKivaNextStepsContent, {
		props: {
			userInfo: {
				userPreferences: {
					preferences: '{}',
				},
				communicationSettings: {
					lenderNews: false,
					loanUpdates: false,
				},
			},
			...props,
		},
		global: {
			provide: {
				cookieStore,
				$kvTrackEvent: vi.fn(),
				goalData,
			},
			stubs: {
				MyKivaContainer: MyKivaContainerStub,
				JourneyCardCarousel: JourneyCardCarouselStub,
				MyKivaRegionExperience: true,
				AlmostFundedNextStep: true,
				ColombiaReliefNextStep: true,
				HolidayFundraiserNextStep: true,
				ParentsNextStep: true,
				GoalSettingModal: true,
				MyKivaImpactInsightModal: true,
				MyKivaSharingModal: true,
				MyKivaCard: true,
				MyKivaEmailUpdatesTransition: true,
				MyKivaLatestLoanCard: true,
				MyKivaSurveyCard: true,
				KvMaterialIcon: true,
				KvButton: true,
				KvLoadingPlaceholder: KvLoadingPlaceholderStub,
				MyKivaFeaturedSlot: defineComponent({
					name: 'MyKivaFeaturedSlot',
					props: {
						userFirstName: { type: String, default: '' },
					},
					template: '<div data-testid="featured-slot" />',
				}),
			},
		},
	});

	return {
		wrapper,
		cookieStore,
	};
};

const buildNonBadgeSlide = achievementKey => ({
	fields: {
		richText: {
			content: [
				{
					data: {
						target: {
							sys: { contentType: { sys: { id: 'uiSetting' } } },
							fields: {
								dataObject: {
									achievementKey,
									title: 'Invite friends',
									contentText: 'Share Kiva with someone new.',
								},
							},
						},
					},
				},
			],
		},
	},
});

describe('MyKivaNextStepsContent', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		routeRef.value = { query: {} };
	});

	it('shows both Almost Funded and the region card in "Keep your impact going" for post-lending lenders', () => {
		const { wrapper } = createWrapper({ cookieValue: 'true' });

		expect(wrapper.text()).toContain('Keep your impact going');

		// Almost Funded next step at its natural card width (no column-span override)
		const almostFunded = wrapper.findComponent({ name: 'AlmostFundedNextStep' });
		expect(almostFunded.exists()).toBe(true);
		expect(almostFunded.classes()).not.toContain('md:tw-col-span-2');
		expect(almostFunded.classes()).not.toContain('md:tw-col-span-3');

		// The 2-tile region card sits alongside it, spanning two of the three columns
		const region = wrapper.findComponent({ name: 'MyKivaRegionExperience' });
		expect(region.exists()).toBe(true);
		expect(region.classes()).toContain('md:tw-col-span-2');
	});

	it('hides "Keep your impact going" but keeps the row-1 region card for non-post-lending lenders', () => {
		const { wrapper } = createWrapper({ goalLoading: false });

		// "Keep your impact going" (Almost Funded + region pairing) is post-lending only
		expect(wrapper.text()).not.toContain('Keep your impact going');
		expect(wrapper.findComponent({ name: 'AlmostFundedNextStep' }).exists()).toBe(false);

		// Row 1 "Next steps recommended for you" still shows the 2-tile region card
		expect(wrapper.findComponent({ name: 'MyKivaRegionExperience' }).exists()).toBe(true);
	});

	it('hides the region card entirely for superlenders who have lent to every region', () => {
		// Superlenders have no pending regions to recommend, so the region card must not
		// render in either row. Almost Funded still shows as a valid next step below.
		const { wrapper } = createWrapper({ props: { userLentToAllRegions: true } });

		expect(wrapper.text()).toContain('Keep your impact going');
		expect(wrapper.findComponent({ name: 'AlmostFundedNextStep' }).exists()).toBe(true);
		expect(wrapper.findComponent({ name: 'MyKivaRegionExperience' }).exists()).toBe(false);
	});

	it('initializes post-lending mode before first render when post-lending cookie exists', async () => {
		const { wrapper, cookieStore } = createWrapper({
			cookieValue: 'true',
			goalLoading: false,
		});
		await flushPromises();

		const carousels = wrapper.findAllComponents({ name: 'JourneyCardCarousel' });
		expect(carousels).toHaveLength(1);
		expect(cookieStore.remove).toHaveBeenCalledWith(POST_LENDING_NEXT_STEPS_COOKIE);
	});

	describe('Colombia recovery fund next step', () => {
		it('is absent from "Keep your impact going" when the card is not eligible', () => {
			const { wrapper } = createWrapper({ cookieValue: 'true' });

			expect(wrapper.findComponent({ name: 'ColombiaReliefNextStep' }).exists()).toBe(false);
		});

		it('trails the region card so the 2-column tile still completes row 1', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { showCoRecoveryFundCard: true },
			});

			const tiles = wrapper.findAll('section.tw-grid.md\\:tw-grid-cols-3 > *')
				.map(el => el.element.tagName.toLowerCase());

			expect(tiles).toEqual([
				'almost-funded-next-step-stub',
				'my-kiva-region-experience-stub',
				'colombia-relief-next-step-stub',
			]);
		});

		it('carries "Keep your impact going" on its own for lenders whose region card is in row 1', () => {
			const { wrapper } = createWrapper({ props: { showCoRecoveryFundCard: true } });

			expect(wrapper.text()).toContain('Keep your impact going');
			expect(wrapper.findComponent({ name: 'ColombiaReliefNextStep' }).exists()).toBe(true);
			// The Almost Funded / region pairing stays post-lending only
			expect(wrapper.findComponent({ name: 'AlmostFundedNextStep' }).exists()).toBe(false);
		});
	});

	describe('Holiday fundraiser next step', () => {
		it('is absent outside the experiment variant', () => {
			const { wrapper } = createWrapper({ cookieValue: 'true' });

			expect(wrapper.findComponent({ name: 'HolidayFundraiserNextStep' }).exists()).toBe(false);
		});

		it('is the first card in "Build impact beyond your loan"', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { heroSlides: [buildNonBadgeSlide('invite-friends')], showHolidayFundraiserCard: true },
			});

			const cards = wrapper.findAll('section.badges-section > *')
				.map(el => el.element.tagName.toLowerCase());

			expect(cards[0]).toBe('holiday-fundraiser-next-step-stub');
			expect(cards.length).toBeGreaterThan(1);
		});

		it('shows "Build impact beyond your loan" even when it has no other cards', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { heroSlides: [], latestLoan: null, showHolidayFundraiserCard: true },
			});

			expect(wrapper.text()).toContain('Build impact beyond your loan');
			expect(wrapper.findComponent({ name: 'HolidayFundraiserNextStep' }).exists()).toBe(true);
		});

		it('stays out of "Keep your impact going"', () => {
			const { wrapper } = createWrapper({ cookieValue: 'true', props: { showHolidayFundraiserCard: true } });

			const keepImpactTiles = wrapper.findAll('section.tw-grid.md\\:tw-grid-cols-3 > *')
				.map(el => el.element.tagName.toLowerCase());

			expect(keepImpactTiles).not.toContain('holiday-fundraiser-next-step-stub');
		});
	});

	describe('Parents entrypoint next step', () => {
		const buildImpactCards = wrapper => wrapper.findAll('section.badges-section > *')
			.map(el => el.element.tagName.toLowerCase());

		it('is absent outside the experiment variant', () => {
			const { wrapper } = createWrapper({ cookieValue: 'true', props: { showHolidayFundraiserCard: true } });

			expect(wrapper.findComponent({ name: 'ParentsNextStep' }).exists()).toBe(false);
		});

		it('follows the holiday fundraiser card in "Build impact beyond your loan"', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: {
					heroSlides: [buildNonBadgeSlide('invite-friends')],
					showHolidayFundraiserCard: true,
					parentsEntrypointEnabled: true,
				},
			});

			expect(buildImpactCards(wrapper).slice(0, 2)).toEqual([
				'holiday-fundraiser-next-step-stub',
				'parents-next-step-stub',
			]);
		});

		it('leads "Build impact beyond your loan" before lending, when the region card fills the top row', () => {
			const { wrapper } = createWrapper({
				props: { heroSlides: [], latestLoan: null, parentsEntrypointEnabled: true },
			});

			expect(wrapper.findComponent({ name: 'MyKivaRegionExperience' }).exists()).toBe(true);
			expect(wrapper.text()).toContain('Build impact beyond your loan');
			expect(buildImpactCards(wrapper)[0]).toBe('parents-next-step-stub');
		});

		it('shows "Build impact beyond your loan" when it has no other cards', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: {
					heroSlides: [],
					latestLoan: null,
					userInfo: {
						userPreferences: {
							preferences: JSON.stringify({ savedForms: [{ formName: MYKIVA_INPUT_FORM_KEY }] }),
						},
					},
					parentsEntrypointEnabled: true,
				},
			});

			expect(wrapper.text()).toContain('Build impact beyond your loan');
			expect(buildImpactCards(wrapper)).toEqual(['parents-next-step-stub']);
		});

		describe('on mobile', () => {
			beforeEach(() => {
				mockIsMobile.value = true;
			});

			afterEach(() => {
				mockIsMobile.value = false;
			});

			it('shows the card only through the "Build impact beyond your loan" carousel', () => {
				const { wrapper } = createWrapper({
					cookieValue: 'true',
					props: { userLentToAllRegions: true, parentsEntrypointEnabled: true },
				});

				const flagged = wrapper.findAllComponents({ name: 'JourneyCardCarousel' })
					.filter(carousel => carousel.props('parentsEntrypointEnabled'));

				expect(wrapper.text()).toContain('Build impact beyond your loan');
				expect(wrapper.findComponent({ name: 'ParentsNextStep' }).exists()).toBe(false);
				expect(flagged).toHaveLength(1);
				expect(flagged[0].element.closest('section.badges-section')).not.toBeNull();
			});
		});

		it('keeps the card out of the top row, so it never pushes another next step out', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { userLentToAllRegions: true, parentsEntrypointEnabled: true },
			});

			const carousels = wrapper.findAllComponents({ name: 'JourneyCardCarousel' });
			expect(carousels.length).toBeGreaterThan(0);
			carousels.forEach(carousel => expect(carousel.props('parentsEntrypointEnabled')).toBe(false));
		});
	});

	it('hides the goal card in next steps when the goal is achieved for this page view', () => {
		const { wrapper } = createWrapper({
			goalLoading: false,
			userGoalAchieved: true,
		});

		const carousels = wrapper.findAllComponents({ name: 'JourneyCardCarousel' });
		expect(carousels[0].props('hideGoalCard')).toBe(true);
	});

	describe('MyKivaFeaturedSlot integration', () => {
		it('does not mount the slot when goalsRowEnabled is false', () => {
			const { wrapper } = createWrapper({
				props: { goalsRowEnabled: false, shouldRenderFeaturedSlot: true },
			});
			expect(wrapper.find('[data-testid="featured-slot"]').exists()).toBe(false);
		});

		it('does not mount the slot when shouldRenderFeaturedSlot is false', () => {
			const { wrapper } = createWrapper({
				props: { goalsRowEnabled: true, shouldRenderFeaturedSlot: false },
			});
			expect(wrapper.find('[data-testid="featured-slot"]').exists()).toBe(false);
		});

		it('mounts the slot when both goalsRowEnabled and shouldRenderFeaturedSlot are true', () => {
			const { wrapper } = createWrapper({
				props: { goalsRowEnabled: true, shouldRenderFeaturedSlot: true },
			});
			expect(wrapper.find('[data-testid="featured-slot"]').exists()).toBe(true);
		});

		it('passes the lender first name from userInfo.userAccount.firstName', () => {
			const { wrapper } = createWrapper({
				props: {
					goalsRowEnabled: true,
					shouldRenderFeaturedSlot: true,
					userInfo: {
						userAccount: { firstName: 'Ada' },
						userPreferences: { preferences: '{}' },
						communicationSettings: { lenderNews: false, loanUpdates: false },
					},
				},
			});
			const slot = wrapper.findComponent({ name: 'MyKivaFeaturedSlot' });
			expect(slot.props('userFirstName')).toBe('Ada');
		});

		it('suppresses the in-carousel goal tile when goalsRowEnabled is true', () => {
			const { wrapper } = createWrapper({
				props: { goalsRowEnabled: true, shouldRenderFeaturedSlot: true },
			});
			const carousels = wrapper.findAllComponents({ name: 'JourneyCardCarousel' });
			expect(carousels[0].props('hideGoalCard')).toBe(true);
		});

		it('does not suppress the in-carousel goal tile when goalsRowEnabled is false', () => {
			const { wrapper } = createWrapper({
				props: { goalsRowEnabled: false, shouldRenderFeaturedSlot: true },
			});
			const carousels = wrapper.findAllComponents({ name: 'JourneyCardCarousel' });
			expect(carousels[0].props('hideGoalCard')).toBe(false);
		});
	});

	describe('build impact section', () => {
		it('hides the section when there are no Contentful slides and no other eligible cards', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { heroSlides: [], latestLoan: null },
			});

			expect(wrapper.text()).not.toContain('Build impact beyond your loan');
		});

		it('shows the section when a non-badge Contentful slide is available', () => {
			const { wrapper } = createWrapper({
				cookieValue: 'true',
				props: { heroSlides: [buildNonBadgeSlide('invite-friends')] },
			});

			expect(wrapper.text()).toContain('Build impact beyond your loan');
		});

		it('hides the section when an email card is eligible but no latest loan is available', () => {
			const { wrapper } = createWrapper({
				props: {
					heroSlides: [],
					latestLoan: null,
					loans: [{ id: 1 }],
					userInfo: {
						userPreferences: {
							preferences: JSON.stringify({ savedForms: [{ formName: 'mykiva-input-form' }] }),
						},
						communicationSettings: { lenderNews: false, loanUpdates: false },
					},
				},
			});

			expect(wrapper.text()).not.toContain('Build impact beyond your loan');
		});

		it('shows the section when a non-anonymous latest loan makes the latest-loan card eligible', () => {
			const { wrapper } = createWrapper({
				props: {
					heroSlides: [],
					latestLoan: { id: 42, anonymizationLevel: null },
					loans: [{ id: 42 }],
					userInfo: {
						userPreferences: {
							preferences: JSON.stringify({ savedForms: [{ formName: 'mykiva-input-form' }] }),
						},
						communicationSettings: { lenderNews: true, loanUpdates: true },
					},
				},
			});

			expect(wrapper.text()).toContain('Build impact beyond your loan');
		});
	});
});
