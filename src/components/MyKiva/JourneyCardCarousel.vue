<template>
	<div class="journey-card-carousel">
		<KvCarousel
			:key="`${dynamicOrderedSlides.length}-${shouldDisableDrag}`"
			:embla-options="emblaOptions"
			:controls-top-right="controlsTopRight"
			:slide-max-width="singleSlideWidth"
			:multiple-slides-visible="true"
			class="tw-w-full"
			@change="handleChange"
		>
			<template
				v-for="(slide, index) in dynamicOrderedSlides"
				#[`slide${index}`]
				:key="index"
			>
				<NextYearGoalCard
					v-if="showGoalCard(index)"
					:goal-progress="goalProgress"
					:loading="goalProgressLoading"
					:user-goal="userGoal"
					:prev-year-loans="prevYearLoans"
					:choose-as-i-go-default="chooseAsIGoDefault"
					:hide-goal-card="hideGoalCard"
					:show-recap-cta="showRecapCta"
					@open-goal-modal="$emit('open-goal-modal', $event)"
					@view-goal-recap="$emit('view-goal-recap', $event)"
				/>
				<MyKivaSurveyCard
					v-else-if="slide?.isSurveyCard"
				/>
				<MyKivaEmailUpdatesTransition
					v-else-if="isEmailUpdatesSlide(slide)"
					:accepted="acceptedEmailMarketingUpdates"
					:loans="loans"
					:latest-loan="latestLoan"
					@accept-email-updates="acceptedEmailMarketingUpdates = true"
				/>
				<MyKivaLatestLoanCard
					v-else-if="slide?.isLatestLoan"
					:loan="latestLoan"
					@open-impact-insight-modal="$emit('open-impact-insight-modal')"
				/>
				<AlmostFundedNextStep
					v-else-if="slide?.isAlmostFunded"
					class="tw-h-full"
				/>
				<ColombiaReliefNextStep
					v-else-if="slide?.isCoRecoveryFund"
					class="tw-h-full"
				/>
				<HolidayFundraiserNextStep
					v-else-if="slide?.isHolidayFundraiser"
				/>
				<ParentsNextStep
					v-else-if="slide?.isParentsEntrypoint"
				/>
				<MyKivaCard
					v-else-if="isCustomCard(slide)"
					class="kiva-card"
					:title="slide.title"
					:show-cta-icon="true"
					:primary-cta-text="slide.ctaText"
					primary-cta-variant="primary"
					:is-full-width-primary-cta="true"
					title-color="tw-text-action-highlight"
					:loans="slide.loans"
					:tag-text="slide.tagText"
					:show-tag-icon="slide.showTagIcon"
					@primary-cta-clicked="slide.primaryCta"
				/>
				<MyKivaCard
					v-else
					class="tw-w-full tw-h-full"
					:bg-image="getSlideBackgroundImg(slide, isNonBadgeSlide(slide), isMobile)"
					:is-bg-top-aligned="isNonBadgeSlide(slide)"
					:has-gradient="!isNonBadgeSlide(slide)"
					:title="getSlideTitle(slide)"
					:subtitle="getSlideSubTitle(slide, isNonBadgeSlide(slide))"
					:is-black-subtitle="isNonBadgeSlide(slide)"
					:secondary-cta-text="getSlideSecondaryCtaText(slide)"
					:primary-cta-text="getSlidePrimaryCtaText(slide)"
					:primary-cta-variant="getSlidePrimaryCtaVariant(slide)"
					:is-full-width-primary-cta="isNonBadgeSlide(slide)"
					:title-color="getSlideTitleColor(slide, isNonBadgeSlide(slide))"
					@primary-cta-clicked="onPrimaryCtaClick(slide)"
					@secondary-cta-clicked="onSecondaryCtaClick(slide)"
				/>
			</template>
		</KvCarousel>
		<MyKivaSharingModal
			v-if="isSharingModalVisible"
			:lender="lender"
			:is-visible="isSharingModalVisible"
			@close-modal="isSharingModalVisible = false"
		/>
	</div>
</template>

<script setup>
import {
	computed,
	ref,
	inject,
	watch,
} from 'vue';
import useBreakpoints from '#src/composables/useBreakpoints';
import { isNonBadgeSlide } from '#src/util/achievementUtils';
import useBadgeData from '#src/composables/useBadgeData';
import { KvCarousel } from '@kiva/kv-components';
import MyKivaSharingModal from '#src/components/MyKiva/MyKivaSharingModal';
import MyKivaCard from '#src/components/MyKiva/MyKivaCard';
import NextYearGoalCard from '#src/components/MyKiva/NextYearGoalCard';
import useGoalData, { COMPLETED_GOAL_THRESHOLD } from '#src/composables/useGoalData';
import MyKivaEmailUpdatesTransition from '#src/components/MyKiva/MyKivaEmailUpdatesTransition';
import MyKivaLatestLoanCard from '#src/components/MyKiva/MyKivaLatestLoanCard';
import MyKivaSurveyCard from '#src/components/MyKiva/MyKivaSurveyCard';
import { useHideGoalSignup } from '#src/composables/useGoalInReview';
import useGoalNow from '#src/composables/useGoalNow';
import { GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';
import goalCopy, { GOAL_SIGNUP_COPY_LAST_YEAR } from '#src/util/goalCopy';
import AlmostFundedNextStep from '#src/components/MyKiva/AlmostFundedNextStep';
import ColombiaReliefNextStep from '#src/components/MyKiva/ColombiaReliefNextStep';
import HolidayFundraiserNextStep from '#src/components/MyKiva/HolidayFundraiserNextStep';
import ParentsNextStep from '#src/components/MyKiva/ParentsNextStep';
import {
	getSlideTitle,
	getSlideSubTitle,
	getSlidePrimaryCtaText,
	getSlidePrimaryCtaVariant,
	getSlideSecondaryCtaText,
	getSlideTitleColor,
	getSlideBackgroundImg,
} from '#src/util/myKiva/myKivaContentfulUtils';
import {
	buildAchievementSlides,
	checkShouldShowEmailMarketing,
	checkShowLatestLoan,
	checkShowSurveyCard,
	filterNonBadgesSlides,
	handlePrimaryCtaClick,
	handleSecondaryCtaClick,
	moveGoalCategoryAchievementLast,
	sortAchievementSlidesByLatestLoan,
} from '#src/util/myKiva/myKivaJourneyCardUtils';

const apollo = inject('apollo');
const $kvTrackEvent = inject('$kvTrackEvent');
const goalData = inject('goalData', null);
const goalDefaultCategoryExp = inject(GOAL_DEFAULT_CATEGORY_EXP_STATE, null);

const {
	getActiveTierData,
	isTieredAchievementComplete,
} = useBadgeData(apollo);

const { getCategoryLoansLastYear, hasGoal } = useGoalData();

const emit = defineEmits(['update-journey', 'open-goal-modal', 'open-impact-insight-modal', 'view-goal-recap']);

const props = defineProps({
	userInfo: {
		type: Object,
		default: () => ({}),
	},
	lender: {
		type: Object,
		default: () => ({})
	},
	loans: {
		type: Array,
		default: () => ([]),
	},
	slides: {
		type: Array,
		default: () => ([]),
	},
	heroBadgeData: {
		type: Array,
		default: () => ([]),
	},
	heroTieredAchievements: {
		type: Array,
		default: () => ([]),
	},
	slidesNumber: {
		type: Number,
		default: 0,
	},
	heroSlides: {
		type: Array,
		default: () => ([]),
	},
	inLendingStats: {
		type: Boolean,
		default: false,
	},
	userGoal: {
		type: Object,
		default: () => ({}),
	},
	userGoalAchieved: {
		type: Boolean,
		default: false,
	},
	disableDrag: {
		type: Boolean,
		default: false,
	},
	goalProgress: {
		type: Number,
		default: 0,
	},
	goalProgressLoading: {
		type: Boolean,
		default: true,
	},
	controlsTopRight: {
		type: Boolean,
		default: false,
	},
	hideGoalCard: {
		type: Boolean,
		default: false
	},
	// Decided by LendingStats, which owns the goal card's recap state.
	showRecapCta: {
		type: Boolean,
		default: false,
	},
	goalInReviewInProgressStart: {
		type: Date,
		default: null,
	},
	goalInReviewEnable: {
		type: Boolean,
		default: false,
	},
	latestLoan: {
		type: Object,
		default: null
	},
	showPostLendingNextStepsCards: {
		type: Boolean,
		default: false
	},
	enableSlideLimit: {
		type: Boolean,
		default: true
	},
	showNonBadgesSlides: {
		type: Boolean,
		default: true
	},
	showSurveySlide: {
		type: Boolean,
		default: true
	},
	showLendingNextStepsCards: {
		type: Boolean,
		default: false
	},
	showCoRecoveryFundCard: {
		type: Boolean,
		default: false
	},
	showHolidayFundraiserCard: {
		type: Boolean,
		default: false,
	},
	parentsEntrypointEnabled: {
		type: Boolean,
		default: false,
	},
	preBuiltAchievementSlides: {
		type: Array,
		default: null,
	},
});

const { isMobile, isMedium, isLarge } = useBreakpoints();
const currentIndex = ref(0);
const isSharingModalVisible = ref(false);
const acceptedEmailMarketingUpdates = ref(false);

const userOptedIn = computed(() => props.userInfo?.communicationSettings?.lenderNews
	&& props.userInfo?.communicationSettings?.loanUpdates);

const shouldShowEmailMarketingCard = computed(
	() => props.inLendingStats && checkShouldShowEmailMarketing({
		showPostLendingNextStepsCards: props.showPostLendingNextStepsCards,
		latestLoan: props.latestLoan,
		hasMailUpdatesOptOut: !userOptedIn.value,
		loansCount: props.loans.length,
	})
);
const isEmailUpdatesSlide = slide => slide?.isEmailUpdates === true;

const showLatestLoan = computed(() => checkShowLatestLoan({
	showPostLendingNextStepsCards: props.showPostLendingNextStepsCards,
	latestLoan: props.latestLoan,
}));

const showSurveyCard = computed(() => props.showSurveySlide && checkShowSurveyCard({
	showPostLendingNextStepsCards: props.showPostLendingNextStepsCards,
	userInfo: props.userInfo,
}));

const nonBadgesSlides = computed(() => filterNonBadgesSlides(props.slides));

const { hideGoalSignup } = useHideGoalSignup(() => props.goalInReviewInProgressStart);
const { goalNow } = useGoalNow();
// Jan-Mar is the goal sign up season (its last-year copy months), so this card yields its slot to the achievements.
const almostFundedLast = computed(
	() => goalCopy.getGoalSignupCopyVariant(goalNow.value) === GOAL_SIGNUP_COPY_LAST_YEAR
);

const shouldShowGoalCard = computed(() => {
	if (!props.inLendingStats) return false;
	// With no goal, this card is only the sign up ask.
	if (!hasGoal(props.userGoal) && hideGoalSignup.value) return false;

	return (!props.userGoal || !props.userGoalAchieved || props.userGoalAchieved) && !props.hideGoalCard;
});

// Tracked here, not in NextYearGoalCard, because KvCarousel's key can change and remount
// the card, which would fire the impression again. Immediate since goal data may already
// be loaded from the cache.
const hasTrackedGoalCardImpression = ref(false);
watch(() => [shouldShowGoalCard.value, props.goalProgressLoading], () => {
	if (typeof window === 'undefined') return;
	if (hasTrackedGoalCardImpression.value) return;
	if (!shouldShowGoalCard.value || props.goalProgressLoading) return;
	if (!hasGoal(props.userGoal)) {
		$kvTrackEvent('portfolio', 'view', 'set-annual-goal');
		hasTrackedGoalCardImpression.value = true;
		return;
	}
	if (goalData?.goalProgressPercentage?.value !== COMPLETED_GOAL_THRESHOLD) {
		$kvTrackEvent('portfolio', 'show', 'goal-set', props.userGoal.category, props.userGoal.target);
		hasTrackedGoalCardImpression.value = true;
	}
}, { immediate: true });

const dynamicOrderedSlides = computed(() => {
	let sortedSlides;

	if (props.preBuiltAchievementSlides) {
		sortedSlides = [...props.preBuiltAchievementSlides];
	} else {
		sortedSlides = buildAchievementSlides({
			badgesData: props.heroBadgeData,
			slides: props.slides,
			getActiveTierData,
			isTieredAchievementComplete,
			includeMilestoneDiff: true,
			sortByMilestoneDiff: true,
		});
		sortAchievementSlidesByLatestLoan(sortedSlides, props.userInfo?.transactions?.values);
		// Goal step last, so the latest-loan sort cannot override it
		moveGoalCategoryAchievementLast(sortedSlides, props.userGoal?.category);
	}

	const achievementSlides = sortedSlides.filter(slide => !isNonBadgeSlide(slide));

	if (props.showNonBadgesSlides && nonBadgesSlides.value.length > 0) {
		sortedSlides = [
			...sortedSlides,
			...nonBadgesSlides.value,
		];
	}

	const campaignCards = [
		props.showHolidayFundraiserCard && { isHolidayFundraiser: true },
		props.parentsEntrypointEnabled && { isParentsEntrypoint: true },
	].filter(Boolean);

	// Build the priority card slots for post-lending experience
	const priorityCards = [];

	// Goal card (set or in-progress goal)
	if (shouldShowGoalCard.value) {
		priorityCards.push({}); // Empty object placeholder for goal card component
	}

	priorityCards.push(...campaignCards);

	// Colombia earthquake recovery fund next step: takes the slot right after the goal card,
	// but never jumps ahead of the post-lending next steps, which keep their existing order.
	const coRecoveryFundCard = props.showCoRecoveryFundCard ? { isCoRecoveryFund: true } : null;
	if (coRecoveryFundCard && !props.showPostLendingNextStepsCards) {
		priorityCards.push(coRecoveryFundCard);
	}

	// Almost funded next step card
	if (props.showLendingNextStepsCards && !almostFundedLast.value) {
		priorityCards.push({ isAlmostFunded: true });
	}

	// Email marketing card if user isn't opted in, otherwise Latest Loan card
	if (shouldShowEmailMarketingCard.value) {
		priorityCards.push({ isEmailUpdates: true });
	} else if (showLatestLoan.value) {
		priorityCards.push({ isLatestLoan: true });
	}

	// Latest Loan card (if email marketing card is also shown)
	if (shouldShowEmailMarketingCard.value && showLatestLoan.value) {
		priorityCards.push({ isLatestLoan: true });
	}

	// Survey card: shown if no goal card (goal completed) OR user is opted into email marketing
	if (showSurveyCard.value && (!shouldShowGoalCard.value || !shouldShowEmailMarketingCard.value)) {
		priorityCards.push({ isSurveyCard: true });
	}

	// Post-lending row: the recovery fund card trails the post-lending next steps.
	if (coRecoveryFundCard && props.showPostLendingNextStepsCards) {
		priorityCards.push(coRecoveryFundCard);
	}

	if (props.slidesNumber && props.showLendingNextStepsCards) {
		// Top row: priority cards, achievements, then any trailing card, up to slidesNumber
		const trailingCards = almostFundedLast.value ? [{ isAlmostFunded: true }] : [];
		sortedSlides = [...priorityCards, ...achievementSlides, ...trailingCards].slice(0, props.slidesNumber);
	} else if (props.slidesNumber) {
		sortedSlides = [...priorityCards, ...sortedSlides].slice(0, props.slidesNumber);
	} else {
		// Rows without a slide limit skip the priority cards, so the campaign cards lead
		sortedSlides = [...campaignCards, ...sortedSlides];
	}

	return sortedSlides;
});

const onPrimaryCtaClick = slide => {
	handlePrimaryCtaClick({
		slide,
		trackEvent: $kvTrackEvent,
		navigate: url => { if (url) window.location.href = url; },
		modalHandlers: {
			openSharingModal: () => { isSharingModalVisible.value = true; },
		},
	});
};

const onSecondaryCtaClick = slide => {
	handleSecondaryCtaClick({
		slide,
		trackEvent: $kvTrackEvent,
		navigate: url => { if (url) window.location.href = url; },
		modalHandlers: {
			updateJourney: achievementKey => emit('update-journey', achievementKey),
		},
	});
};

const allSlidesVisible = computed(() => {
	const count = dynamicOrderedSlides.value.length;
	if (isLarge.value) return count <= 3;
	if (isMedium.value) return count <= 1;
	return false;
});

const shouldDisableDrag = computed(() => props.disableDrag || allSlidesVisible.value);

const emblaOptions = computed(() => ({
	loop: false,
	align: 'start',
	...(shouldDisableDrag.value && { watchDrag: false }),
}));

// CSS var keeps the slide width correct during SSR/hydration before useBreakpoints resolves.
const singleSlideWidth = 'var(--journey-slide-max-width)';

const handleChange = interaction => {
	const direction = currentIndex.value > interaction.value ? 'prev' : 'next';
	currentIndex.value = interaction.value;

	$kvTrackEvent(
		'portfolio',
		'click',
		`${direction}-step-carousel`,
	);
};

const isCustomCard = slide => !!slide?.isCustomCard;

const showGoalCard = idx => {
	if (!props.inLendingStats) return false;

	return idx === 0 && shouldShowGoalCard.value;
};

// Version `b` defaults to Choose as I go
const chooseAsIGoDefault = computed(() => Boolean(goalDefaultCategoryExp?.chooseAsIGoDefault));
const prevYearLoans = computed(() => (chooseAsIGoDefault.value
	? goalDefaultCategoryExp.peopleLoansLastYear ?? 0
	: getCategoryLoansLastYear(props.heroTieredAchievements)));
</script>

<style lang="postcss" scoped>
.journey-card-carousel {
	--journey-slide-max-width: 90%;

	@screen md {
		--journey-slide-max-width: 336px;
	}

	@screen lg {
		--journey-slide-max-width: calc((100% - 64px) / 3);
	}
}

.kiva-card :deep(h2) {
	font-size: 22px !important;
}
</style>
