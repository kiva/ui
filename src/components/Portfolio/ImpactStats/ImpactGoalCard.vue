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
			<div v-else class="impact-goal-card__no-goal tw-flex tw-flex-col tw-gap-2 tw-p-2">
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
				<div
					class="impact-goal-card__art tw-flex tw-items-center tw-justify-center
						tw-rounded-md tw-bg-secondary"
					data-testid="goal-card-art"
				>
					<GoalIllustration class="impact-goal-card__illustration" aria-hidden="true" />
				</div>
				<div class="impact-goal-card__body tw-flex tw-flex-col tw-gap-2">
					<div class="impact-goal-card__text tw-flex tw-flex-col tw-gap-1 tw-text-center">
						<h3 class="tw-text-title" data-testid="goal-card-title" v-html="noGoalTitle"></h3>
						<p class="tw-text-base" data-testid="goal-card-subtitle" v-html="noGoalSubtitle"></p>
					</div>
					<KvButton
						class="tw-w-full"
						data-testid="goal-card-cta"
						v-kv-track-event="['portfolio', 'click', 'set-a-goal']"
						@click="goToGoalSetting"
					>
						{{ setGoalLabel }}
					</KvButton>
				</div>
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
import goalCopy, { GOAL_SIGNUP_COPY_NO_GOAL_YET } from '#src/util/goalCopy';
import GoalIllustration from '#src/assets/images/goals/goal-signup-illustration.svg';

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
const noGoalSubtitle = computed(() => (
	goalCopy.getGoalSignupCopyVariant(goalNow.value) === GOAL_SIGNUP_COPY_NO_GOAL_YET
		? goalCopy.CARD_HABIT_PROMPT_EXPERIMENT
		: goalCopy.TITLE_HOW_MANY_LOANS_GENERIC
));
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

.impact-goal-card__art {
	height: 10.3125rem;
	background-image:
		url('/src/assets/images/goals/goal-signup-shapes-mobile.svg'),
		url('/src/assets/images/goals/goal-signup-texture.webp');
	background-repeat: no-repeat, repeat;
	background-position: center 4.25rem, 0 0;
	background-size: 22.625rem auto, 25rem auto;
}

.impact-goal-card__illustration {
	width: auto;
	height: 9.5rem;
}

.impact-goal-card__no-goal {
	@screen md {
		display: grid;
		grid-template-columns: 1fr 19rem minmax(0, 24rem) 1fr;
		grid-template-areas:
			"pill pill pill pill"
			". art body .";
		align-items: center;
		column-gap: theme('spacing.4');

		.impact-goal-card__pill {
			grid-area: pill;
		}

		.impact-goal-card__art {
			grid-area: art;
		}

		.impact-goal-card__body {
			grid-area: body;
		}

		.impact-goal-card__text {
			text-align: left;
		}
	}

	@screen lg {
		display: flex;
		align-items: stretch;

		.impact-goal-card__text {
			text-align: center;
		}
	}
}
</style>
