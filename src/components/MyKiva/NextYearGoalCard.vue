<template>
	<div
		class="card-container"
		:class="{'tw-gap-3': !!userHasGoal, 'next-year-goal-card--responsive': layout === 'responsive'}"
	>
		<div v-if="loading" class="tw-flex tw-flex-col tw-justify-between tw-h-full">
			<kv-loading-placeholder class="!tw-h-4 tw-w-full tw-max-w-16 tw-my-1" />
			<kv-loading-placeholder class="tw-mb-2" />
			<kv-loading-placeholder class="!tw-h-3 tw-w-full tw-mb-1 tw-max-w-sm" />
			<kv-loading-placeholder class="!tw-h-6 tw-mb-1" />
		</div>
		<template v-else>
			<div v-if="!userHasGoal" class="next-year-goal-card__no-goal tw-h-full tw-flex tw-flex-col tw-gap-2">
				<p
					v-if="showPill"
					class="next-year-goal-card__pill tw-flex tw-items-center tw-gap-0.5 tw-w-fit tw-h-4 tw-px-1.5
						tw-rounded-md tw-bg-eco-green-1 tw-text-label"
					data-testid="goal-card-pill"
				>
					<span class="tw-flex tw-items-center tw-justify-center tw-w-2.5 tw-h-2.5">
						<AnnualGoalFlag class="next-year-goal-card__flag" aria-hidden="true" />
					</span>
					{{ goalCopy.CARD_PILL_LABEL }}
				</p>
				<div
					class="next-year-goal-card__panel tw-flex tw-justify-center tw-items-center tw-py-1 tw-rounded-md
						tw-bg-secondary tw-flex-1"
				>
					<GoalIllustration
						aria-hidden="true"
						class="next-year-goal-card__illustration tw-w-1/2 tw-h-auto"
					/>
				</div>
				<div class="next-year-goal-card__body tw-flex tw-flex-col tw-gap-2">
					<div class="next-year-goal-card__text tw-flex tw-flex-col tw-gap-1 tw-text-center">
						<h3 class="tw-text-title" v-html="title"></h3>
						<p v-html="subtitle"></p>
					</div>
					<KvButton
						class="tw-w-full"
						v-kv-track-event="['portfolio', 'click', 'set-a-goal']"
						@click="$emit('open-goal-modal')"
					>
						{{ goalCopy.buttonSetGoal(goalYear) }}
					</KvButton>
				</div>
			</div>
			<GoalProgressRing
				v-else
				variant="card"
				:goal-loans="goalLoans"
				:goal-progress="goalProgress"
				:goal-progress-percentage="goalProgressPercentage"
				:category-name="categoryName"
				:category-id="userGoal?.category"
				:show-recap-cta="showRecapCta"
				:goal-date-started="userGoal?.dateStarted"
				:layout="layout"
				@button-click="handleContinueClick"
				@edit-button-click="handleEditClick"
			/>
		</template>
	</div>
</template>

<script setup>

import {
	computed,
	inject,
	onMounted,
	watch,
	ref,
} from 'vue';
import {
	KvButton, KvLoadingPlaceholder
} from '@kiva/kv-components';
import { COMPLETED_GOAL_THRESHOLD } from '#src/composables/useGoalData';
import goalCopy, { GOAL_SIGNUP_COPY_NO_GOAL_YET } from '#src/util/goalCopy';
import useGoalNow from '#src/composables/useGoalNow';
import { useRouter } from 'vue-router';
import confetti from 'canvas-confetti';
import GoalProgressRing from '#src/components/MyKiva/GoalProgressRing';
import { getGoalYear } from '#src/util/goalInReview';
import GoalIllustration from '#src/assets/images/goals/goal-signup-illustration.svg';
import AnnualGoalFlag from '#src/assets/icons/inline/annual-goal-flag.svg';

const ACHIEVEMENTS_SECTION_ID = 'mykiva-achievements';

const props = defineProps({
	userGoal: {
		type: Object,
		default: () => ({}),
	},
	goalProgress: {
		type: Number,
		default: 0,
	},
	prevYearLoans: {
		type: Number,
		default: 0,
	},
	// Version `b` of the default category experiment
	chooseAsIGoDefault: {
		type: Boolean,
		default: false,
	},
	loading: {
		type: Boolean,
		default: true,
	},
	hideGoalCard: {
		type: Boolean,
		default: false,
	},
	// Swaps the completed-goal CTA for the goal recap entry point.
	showRecapCta: {
		type: Boolean,
		default: false,
	},
	showPill: {
		type: Boolean,
		default: false,
	},
	layout: {
		type: String,
		default: 'stacked',
		validator: value => ['stacked', 'responsive'].includes(value),
	},
});

const emit = defineEmits(['open-goal-modal', 'view-goal-recap']);

const $kvTrackEvent = inject('$kvTrackEvent');
const router = useRouter();
const goalData = inject('goalData');

const {
	getCtaHref,
	getGoalDisplayName,
	goalProgressPercentage,
} = goalData;

const { goalNow, goalYear } = useGoalNow();

const isUpdatingGoal = ref(false);
const hasHandledGoalCompletion = ref(false);

// The card now stays on to carry the recap CTA, so it can no longer rely on being
// unrendered to keep the confetti to the visit that announces the win.
const completionAlreadyAnnounced = computed(() => Boolean(goalData?.hideGoalCard?.value));

const userHasGoal = computed(() => !!props.userGoal && Object.keys(props.userGoal).length > 0);

const goalLoans = computed(() => {
	return props.userGoal?.target || 0;
});

const title = computed(() => (
	goalCopy.titleGoalSignupLastYear(props.prevYearLoans, {
		chooseAsIGoDefault: props.chooseAsIGoDefault,
		cssClass: 'tw-text-action',
		date: goalNow.value,
	})
));
const subtitle = computed(() => {
	if (goalCopy.getGoalSignupCopyVariant(goalNow.value) === GOAL_SIGNUP_COPY_NO_GOAL_YET) {
		return goalCopy.CARD_HABIT_PROMPT_EXPERIMENT;
	}
	return goalCopy.TITLE_HOW_MANY_LOANS_GENERIC;
});

const categoryName = computed(() => {
	return getGoalDisplayName(props.userGoal?.target, props.userGoal?.category);
});

const ctaHref = computed(() => {
	return getCtaHref(props.userGoal?.target, props.userGoal?.category, router, props.goalProgress);
});

const showConfetti = () => {
	confetti({
		origin: {
			y: 0.2,
		},
		particleCount: 150,
		spread: 200,
		colors: ['#6AC395', '#223829', '#95D4B3'],
		disableForReducedMotion: true,
	});
};

const handleContinueClick = () => {
	// The recap owns the click and its own tracking, so the goal CTA events stay out of it.
	if (props.showRecapCta) {
		emit('view-goal-recap', getGoalYear(props.userGoal));
		return;
	}
	$kvTrackEvent('portfolio', 'click', 'continue-towards-goal');
	if (goalProgressPercentage.value === COMPLETED_GOAL_THRESHOLD) {
		$kvTrackEvent('portfolio', 'click', 'goal-completed-cta');
		const element = document.querySelector(`#${ACHIEVEMENTS_SECTION_ID}`);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth', block: 'start' });
		} else {
			router.push({ path: '/mykiva', query: { goTo: ACHIEVEMENTS_SECTION_ID } });
		}

		return;
	}
	window.location.href = ctaHref.value;
};

const handleEditClick = () => {
	$kvTrackEvent('portfolio', 'click', 'edit-goal');
	isUpdatingGoal.value = true;
	emit('open-goal-modal', { updating: true });
};

const showCompletedGoalConfetti = () => {
	if (
		hasHandledGoalCompletion.value
		|| props.loading
		|| props.hideGoalCard
		|| completionAlreadyAnnounced.value
		|| !userHasGoal.value
		|| goalProgressPercentage.value !== COMPLETED_GOAL_THRESHOLD
	) {
		return;
	}

	hasHandledGoalCompletion.value = true;
	showConfetti();
};

watch(
	() => [props.loading, props.hideGoalCard, goalProgressPercentage.value, userHasGoal.value],
	showCompletedGoalConfetti
);

// Confetti draws straight onto document.body, so the already-completed case is checked on
// mount rather than immediately: an immediate watch also runs during server-side setup,
// where there is no document.
onMounted(showCompletedGoalConfetti);
</script>

<style lang="postcss" scoped>
.next-year-goal-card__flag {
	width: auto;
	height: 0.9375rem;
}

/* The globe's top edge stays at the panel's vertical middle whatever the panel height (136.5px = half the globe). */
.next-year-goal-card__panel {
	background-image:
		url('/src/assets/images/goals/goal-signup-shapes-mobile.svg'),
		url('/src/assets/images/goals/goal-signup-texture.webp');
	background-repeat: no-repeat, repeat;
	background-position: center calc(50% + 136.5px), 0 0;
	background-size: 273px auto, 400px auto;
}

.card-container {
	min-height: 300px;

	@apply tw-w-full tw-h-full tw-relative tw-rounded tw-shadow tw-p-1 tw-py-2 md:tw-p-2 tw-flex tw-flex-col
		tw-overflow-hidden tw-bg-white tw-shrink-0;
}

.next-year-goal-card--responsive {
	@screen md {
		min-height: 0;

		.next-year-goal-card__no-goal {
			display: grid;
			grid-template-columns: 1fr 19rem minmax(0, 24rem) 1fr;
			align-items: center;
			column-gap: theme('spacing.4');
		}

		.next-year-goal-card__pill {
			grid-column: 1 / -1;
		}

		.next-year-goal-card__panel {
			grid-column: 2;
		}

		.next-year-goal-card__body {
			grid-column: 3;
		}

		.next-year-goal-card__text {
			text-align: left;
		}
	}

	@screen lg {
		min-height: 300px;

		.next-year-goal-card__no-goal {
			display: flex;
			align-items: stretch;
		}

		.next-year-goal-card__text {
			text-align: center;
		}
	}
}
</style>
