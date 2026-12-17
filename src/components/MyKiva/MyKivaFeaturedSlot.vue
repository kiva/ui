<template>
	<section
		v-if="shouldRender"
		class="!tw-mt-1"
	>
		<KvLoadingPlaceholder
			v-if="cardLoading"
			class="!tw-h-3 tw-mb-2"
			:style="{ width: '15rem'}"
		/>
		<h2 v-else class="tw-mb-2 !tw-text-title">
			{{ slotTitle }}
		</h2>
		<FeaturedGoalCard
			:state="slotState"
			:loading="cardLoading"
			:goal-target="goalTarget"
			:goal-progress="goalProgressValue"
			:goal-progress-percentage="goalProgressPercentageValue"
			:category-name="categoryName"
			:user-name="userFirstName"
			:prev-year-loans="prevYearLoans"
			:choose-as-i-go-default="chooseAsIGoDefault"
			:suppress-completion-confetti="suppressCompletionConfetti"
			:show-recap-cta="showRecapCta"
			@set-goal-click="handleSetGoalClick"
			@cta-click="handleCtaClick"
			@edit-click="handleEditClick"
			@view-goal-recap="handleViewGoalRecap"
		/>
	</section>
</template>

<script setup>
import {
	computed, inject, ref, watch,
} from 'vue';
import FeaturedGoalCard from '#src/components/MyKiva/FeaturedGoalCard';
import { GOAL_STATUS } from '#src/composables/useGoalData';
import useGoalCardState, { useGoalCardImpression } from '#src/composables/useGoalCardState';
import useGoalNow from '#src/composables/useGoalNow';
import logReadQueryError from '#src/util/logReadQueryError';
import { GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';
import { useHideGoalSignup } from '#src/composables/useGoalInReview';
import { KvLoadingPlaceholder } from '@kiva/kv-components';

const STATE_NO_GOAL = 'no-goal';
const STATE_ACTIVE_GOAL = 'active-goal';

const SLOT_TITLES = {
	[STATE_NO_GOAL]: 'Start by setting an impact goal',
	inProgress: 'Continue making progress on your impact goal',
	completed: 'Goal Achieved!',
};

const props = defineProps({
	userFirstName: {
		type: String,
		default: '',
	},
	heroTieredAchievements: {
		type: Array,
		default: () => [],
	},
	goalInReviewEnable: {
		type: Boolean,
		default: false,
	},
	goalInReviewInProgressStart: {
		type: Date,
		default: null,
	},
});

const emit = defineEmits(['set-goal-click', 'cta-click', 'edit-click', 'view-goal-recap']);

const goalData = inject('goalData');
const goalDefaultCategoryExp = inject(GOAL_DEFAULT_CATEGORY_EXP_STATE, null);
const { goalYear: currentGoalYear } = useGoalNow();

const isBrowser = typeof window !== 'undefined';

const state = useGoalCardState({
	goalData,
	goalDefaultCategoryExp,
	heroTieredAchievements: () => props.heroTieredAchievements,
	goalInReviewEnable: () => props.goalInReviewEnable,
});
const {
	loading: cardLoading,
	goalStatus,
	goalTarget,
	goalProgress: goalProgressValue,
	goalProgressPercentage: goalProgressPercentageValue,
	chooseAsIGoDefault,
	prevYearLoans,
	categoryName,
	goalYear,
	keepGoalCardForRecap,
	showRecapCta,
	goToGoalCta,
} = state;

// Snapshot of the viewedGoalComplete flag taken once when we first see a COMPLETED status.
// Sticky so the slot does not disappear mid-view after we persist the flag.
const alreadyViewedSnapshot = ref(null);

const { hideGoalSignup } = useHideGoalSignup(() => props.goalInReviewInProgressStart);

const slotState = computed(() => {
	if (cardLoading.value) return STATE_NO_GOAL;
	if (goalStatus.value === GOAL_STATUS.COMPLETED) {
		// Retiring the slot would take the recap's entry point with it.
		if (alreadyViewedSnapshot.value === true && !keepGoalCardForRecap.value) return null;
		return STATE_ACTIVE_GOAL;
	}
	if (goalStatus.value === GOAL_STATUS.IN_PROGRESS) return STATE_ACTIVE_GOAL;
	// null unrenders the section, heading included.
	if (hideGoalSignup.value) return null;
	return STATE_NO_GOAL;
});

const shouldRender = computed(() => slotState.value !== null);

const slotTitle = computed(() => {
	if (slotState.value === STATE_NO_GOAL) return SLOT_TITLES[STATE_NO_GOAL];
	if (goalStatus.value === GOAL_STATUS.COMPLETED) return SLOT_TITLES.completed;
	return SLOT_TITLES.inProgress;
});

const suppressCompletionConfetti = computed(() => alreadyViewedSnapshot.value === true);

// The snapshot decides whether a completed goal still renders, so it has to be taken on
// the server as well — reading it only in the browser would server-render the slot for a
// lender who had already seen it and then unrender it on hydration. Persisting the flag
// is a mutation and stays client-side.
watch(
	() => [cardLoading.value, goalStatus.value],
	() => {
		if (alreadyViewedSnapshot.value !== null) return;
		if (cardLoading.value) return;
		if (goalStatus.value !== GOAL_STATUS.COMPLETED) return;
		const viewed = Boolean(goalData?.hasViewedCompletedGoalForYear?.(currentGoalYear.value));
		alreadyViewedSnapshot.value = viewed;
		if (!viewed && isBrowser) {
			goalData.setViewedGoalCompletePreference(currentGoalYear.value).catch(error => {
				logReadQueryError(error, 'MyKivaFeaturedSlot setViewedGoalComplete');
			});
		}
	},
	{ immediate: true }
);

useGoalCardImpression(state, () => shouldRender.value);

const handleSetGoalClick = () => {
	emit('set-goal-click');
};

const handleCtaClick = () => {
	emit('cta-click');
	goToGoalCta();
};

const handleEditClick = () => {
	emit('edit-click');
};

const handleViewGoalRecap = () => {
	emit('view-goal-recap', goalYear.value);
};
</script>
