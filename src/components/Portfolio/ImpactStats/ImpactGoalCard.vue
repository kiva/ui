<template>
	<div data-testid="impact-goal">
		<ImpactSectionCard flush :loading="loading" :error="error">
			<template #loading>
				<KvLoadingPlaceholder class="impact-goal-card__loading" />
			</template>

			<GoalProgressRing
				v-if="hasActiveGoal"
				class="tw-p-2.5"
				variant="featured"
				:goal-loans="goalTarget"
				:goal-progress="goalProgress"
				:goal-progress-percentage="goalProgressPercentage"
				:category-name="categoryName"
				:category-id="categoryId"
				:user-name="firstName"
				:show-recap-cta="showRecapCta"
				@button-click="goToGoalCta"
				@edit-button-click="goToGoalSetting"
				@view-goal-recap="openGoalRecap"
			/>
			<div v-else class="impact-goal-card__no-goal tw-flex tw-flex-col tw-gap-3 tw-p-2">
				<p
					class="impact-goal-card__pill tw-flex tw-items-center tw-gap-0.5 tw-w-fit tw-h-4 tw-px-1.5 tw-ml-0.5
						tw-rounded-md tw-bg-eco-green-1 tw-text-label"
					data-testid="goal-card-pill"
				>
					<span class="tw-flex tw-items-center tw-justify-center tw-w-2.5 tw-h-2.5">
						<AnnualGoalFlag class="impact-goal-card__flag" aria-hidden="true" />
					</span>
					My impact goal
				</p>
				<div class="impact-goal-card__text tw-flex tw-flex-col tw-gap-1.5 tw-text-center">
					<h3 class="tw-text-title" data-testid="goal-card-title" v-html="noGoalTitle"></h3>
					<p class="tw-text-base" data-testid="goal-card-subtitle" v-html="noGoalSubtitle"></p>
				</div>
				<img
					class="impact-goal-card__art tw-self-center"
					:src="goalSeedlingUrl"
					alt=""
					aria-hidden="true"
					width="101"
					height="70"
				>
				<KvButton
					class="impact-goal-card__cta tw-w-full"
					data-testid="goal-card-cta"
					v-kv-track-event="['portfolio', 'click', 'set-a-goal']"
					@click="goToGoalSetting"
				>
					{{ setGoalLabel }}
				</KvButton>
			</div>
		</ImpactSectionCard>
	</div>
</template>

<script setup>
import { computed, inject } from 'vue';
import { useRouter } from 'vue-router';
import { KvButton, KvLoadingPlaceholder } from '@kiva/kv-components';
import AnnualGoalFlag from '#src/assets/icons/inline/annual-goal-flag.svg';
import GoalProgressRing from '#src/components/MyKiva/GoalProgressRing';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import useGoalCardState, { useGoalCardImpression } from '#src/composables/useGoalCardState';
import { GOAL_RECAP_DEEP_LINK } from '#src/composables/useGoalInReview';
import useGoalNow from '#src/composables/useGoalNow';
import useImpactGoal from '#src/composables/useImpactGoal';
import useImpactStats from '#src/composables/useImpactStats';
import goalCopy from '#src/util/goalCopy';
import goalSeedlingUrl from '#src/assets/images/portfolio/impact-stats/goal-seedling.svg?url';

defineOptions({ name: 'ImpactGoalCard' });

const GOAL_SETTING_PATH = '/goal-setting';
const MYKIVA_PATH = '/mykiva';

const $kvTrackEvent = inject('$kvTrackEvent');
const router = useRouter();
const { firstName } = useImpactStats();
const { goalNow, goalYear: currentGoalYear } = useGoalNow();
const {
	goalData,
	goalDefaultCategoryExp,
	lastYearAchievements,
	goalInReviewEnable,
	loading,
	error,
} = useImpactGoal();

const state = useGoalCardState({
	goalData,
	goalDefaultCategoryExp,
	heroTieredAchievements: () => lastYearAchievements.value,
	goalInReviewEnable: () => goalInReviewEnable.value,
});
const {
	hasActiveGoal,
	goalTarget,
	goalProgress,
	goalProgressPercentage,
	chooseAsIGoDefault,
	prevYearLoans,
	categoryName,
	goalYear,
	showRecapCta,
	goToGoalCta,
} = state;

useGoalCardImpression(state, () => !loading.value && !error.value);

const categoryId = computed(() => goalData.userGoal.value?.category ?? '');

const noGoalTitle = computed(() => goalCopy.titleGoalSignupLastYear(prevYearLoans.value, {
	chooseAsIGoDefault: chooseAsIGoDefault.value,
	date: goalNow.value,
}));
const noGoalSubtitle = computed(() => goalCopy.subtitleNoGoalYetEntrypoint(goalNow.value));
const setGoalLabel = computed(() => goalCopy.buttonSetGoal(currentGoalYear.value));

const goToGoalSetting = () => {
	router.push(GOAL_SETTING_PATH);
};

const openGoalRecap = () => {
	$kvTrackEvent('portfolio', 'click', 'view-goal-recap');
	router.push({ path: MYKIVA_PATH, query: { goTo: GOAL_RECAP_DEEP_LINK, recapYear: goalYear.value } });
};
</script>

<style lang="postcss" scoped>
.impact-goal-card__loading {
	height: 22.5rem;

	@screen md {
		height: 15rem;
	}

	@screen lg {
		height: 22.5rem;
	}
}

.impact-goal-card__flag {
	width: auto;
	height: 0.9375rem;
}

.impact-goal-card__no-goal {
	.impact-goal-card__text {
		margin-top: theme('spacing[1.5]');
	}

	.impact-goal-card__art {
		margin-bottom: theme('spacing[1.5]');
	}

	@screen md {
		display: grid;
		grid-template-columns: 1fr auto minmax(0, 24rem) 1fr;
		grid-template-areas:
			"pill pill pill pill"
			". art text ."
			". art cta .";
		column-gap: theme('spacing.4');

		.impact-goal-card__pill {
			grid-area: pill;
		}

		.impact-goal-card__art {
			grid-area: art;
			margin-bottom: 0;
		}

		.impact-goal-card__text {
			grid-area: text;
			margin-top: 0;
			text-align: left;
		}

		.impact-goal-card__cta {
			grid-area: cta;
		}
	}

	@screen lg {
		display: flex;

		.impact-goal-card__art {
			margin-bottom: theme('spacing[1.5]');
		}

		.impact-goal-card__text {
			margin-top: theme('spacing[1.5]');
			text-align: center;
		}
	}
}
</style>
