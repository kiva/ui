<template>
	<div class="impact-goal-card" data-testid="impact-goal">
		<ImpactSectionCard flush :error="error">
			<NextYearGoalCard
				:user-goal="userGoal"
				:goal-progress="goalProgress"
				:loading="loading"
				:prev-year-loans="prevYearLoans"
				:choose-as-i-go-default="chooseAsIGoDefault"
				:show-recap-cta="showRecapCta"
				hide-goal-card
				show-pill
				layout="responsive"
				@open-goal-modal="openGoalModal"
				@view-goal-recap="openGoalRecap"
			/>
		</ImpactSectionCard>
		<GoalSettingModal
			v-if="showGoalModal"
			:show="showGoalModal"
			:total-loans="totalLoans"
			:categories-loan-count="categoriesLoanCount"
			:is-goal-set="isGoalSet"
			show-goal-selector
			:tiered-achievements="lastYearAchievements"
			:is-updating-goal="isUpdatingGoal"
			@close-goal-modal="closeGoalModal"
			@set-goal="setGoal"
		/>
	</div>
</template>

<script setup>
import {
	computed,
	inject,
	provide,
	watch,
} from 'vue';
import { useRouter } from 'vue-router';
import GoalSettingModal from '#src/components/MyKiva/GoalSettingModal';
import NextYearGoalCard from '#src/components/MyKiva/NextYearGoalCard';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import useBadgeData from '#src/composables/useBadgeData';
import { COMPLETED_GOAL_THRESHOLD } from '#src/composables/useGoalData';
import { GOAL_RECAP_DEEP_LINK, useGoalRecapEntryPoint } from '#src/composables/useGoalInReview';
import useGoalSettingModal from '#src/composables/useGoalSettingModal';
import useImpactGoal from '#src/composables/useImpactGoal';
import { getGoalYear } from '#src/util/goalInReview';
import { GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';

defineOptions({ name: 'ImpactGoalCard' });

const $kvTrackEvent = inject('$kvTrackEvent');
const router = useRouter();
const {
	goalData,
	goalDefaultCategoryExp,
	lastYearAchievements,
	goalInReviewEnable,
	totalLoans,
	loading,
	error,
} = useImpactGoal();

provide('goalData', goalData);
provide(GOAL_DEFAULT_CATEGORY_EXP_STATE, goalDefaultCategoryExp);

const {
	userGoal,
	goalProgress,
	goalProgressPercentage,
	hideGoalCard,
	hasGoal,
	getCategoryLoansLastYear,
	hasViewedGoalRecapForYear,
} = goalData;

const {
	showGoalModal,
	isUpdatingGoal,
	isGoalSet,
	openGoalModal,
	setGoal,
	closeGoalModal,
} = useGoalSettingModal(goalData);

const { getAllCategoryLoanCounts } = useBadgeData();
const categoriesLoanCount = computed(() => getAllCategoryLoanCounts(lastYearAchievements.value));

const chooseAsIGoDefault = computed(() => Boolean(goalDefaultCategoryExp.chooseAsIGoDefault));
const prevYearLoans = computed(() => (chooseAsIGoDefault.value
	? goalDefaultCategoryExp.peopleLoansLastYear ?? 0
	: getCategoryLoansLastYear(lastYearAchievements.value)));

const { showRecapCta } = useGoalRecapEntryPoint({
	enabled: goalInReviewEnable,
	goalStatus: () => userGoal.value?.status,
	goalYear: () => getGoalYear(userGoal.value),
	announced: hideGoalCard,
	hasViewedRecap: hasViewedGoalRecapForYear,
	loansTowardGoal: goalProgress,
});

const openGoalRecap = recapYear => {
	$kvTrackEvent('portfolio', 'click', 'view-goal-recap');
	router.push({ path: '/mykiva', query: { goTo: GOAL_RECAP_DEEP_LINK, recapYear } });
};

let hasTrackedImpression = false;
watch([loading, error], () => {
	if (typeof window === 'undefined' || hasTrackedImpression || loading.value || error.value) return;
	if (!hasGoal(userGoal.value)) {
		$kvTrackEvent('portfolio', 'view', 'set-annual-goal');
		hasTrackedImpression = true;
		return;
	}
	if (goalProgressPercentage.value !== COMPLETED_GOAL_THRESHOLD) {
		$kvTrackEvent('portfolio', 'show', 'goal-set', userGoal.value.category, userGoal.value.target);
		hasTrackedImpression = true;
	}
}, { immediate: true });
</script>

<style lang="postcss" scoped>
.impact-goal-card :deep(.card-container) {
	box-shadow: none;

	@apply tw-p-2.5;
}

@screen md {
	.impact-goal-card :deep(.card-container) {
		@apply tw-p-3;
	}
}
</style>
