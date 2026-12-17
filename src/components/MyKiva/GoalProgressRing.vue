<template>
	<div class="tw-h-full tw-flex tw-flex-col tw-justify-between" :class="containerClass">
		<div v-if="isFeaturedVariant" class="featured-label-row tw-flex tw-items-baseline tw-justify-between tw-gap-1">
			<p class="tw-text-label tw-text-primary tw-text-left" data-testid="goal-card-label">
				{{ goalLabel }}
			</p>
			<KvTextLink
				v-if="!goalCompleted"
				class="tw-shrink-0"
				:icon="mdiChevronRight"
				data-testid="goal-card-edit"
				@click="handleFeaturedEditClick"
			>
				Edit
			</KvTextLink>
		</div>
		<div v-else :class="titleContainerClass">
			<h2 v-if="isModalVariant" class="tw-text-headline tw-font-medium" :class="titleClass">
				{{ titleText }}
			</h2>
			<div v-else class="tw-flex tw-flex-col tw-gap-0.5">
				<p class="tw-text-base" :class="titleClass">
					{{ titleText }}
				</p>
				<p
					v-if="showDaysLeft"
					class="tw-flex tw-items-center tw-gap-0.5 tw-text-label tw-text-caution-highlight"
					data-testid="goal-days-left"
				>
					<KvMaterialIcon
						:icon="mdiTimerSand"
						class="tw-w-2.5 tw-h-2.5 tw-shrink-0"
						aria-hidden="true"
					/>
					{{ daysLeftText }}
				</p>
			</div>

			<button
				class="tw-flex tw-gap-0.5 tw-items-center tw-text-label hover:tw-underline tw-text-action tw-pt-0.5"
				v-if="!isModalVariant"
				@click="handleEditGoal"
			>
				Edit
				<KvMaterialIcon
					:icon="mdiPencilOutline"
					class="tw-text-action tw-w-1.5 tw-h-1.5"
				/>
			</button>
		</div>

		<div
			v-if="isModalVariant"
			class="tw-text-center tw-w-full tw-flex tw-justify-center tw-py-1"
		>
			<p
				v-html="modalVariantDescriptionText"
				class="modal-description-text tw-text-subheadline"
			></p>
		</div>

		<div class="tw-relative tw-z-docked tw-mx-auto tw-py-2.5" :class="{ 'featured-ring': isFeaturedVariant }">
			<KvProgressCircle
				class="tw-z-2 tw-py-0.5"
				:stroke-width="22"
				:value="goalProgressPercentage"
				:max="goalLoans"
				:rotate="180"
				style="height: 190px; width: 190px;"
			/>
			<div class="tw-absolute tw-flex tw-flex-col tw-items-center tw-justify-center tw-inset-0 tw--mt-1">
				<div
					class="tw-max-w-30 tw-flex tw-items-center tw-justify-center tw-gap-0"
					:class="useStackedProgressValue
						? 'tw-flex-col tw-pt-2'
						: 'tw-flex-row tw-items-baseline'"
				>
					<component :is="progressValueHeadingTag" data-testid="goal-card-progress">
						{{ visibleGoalLoans }}
					</component>
					<component :is="goalTargetHeadingTag" class="tw-text-secondary" data-testid="goal-card-target">
						/{{ goalLoans }}
					</component>
				</div>
				<p class="tw-text-secondary">
					{{ progressCircleDesc }}
				</p>
			</div>
		</div>

		<div v-if="isFeaturedVariant" class="featured-text tw-flex tw-flex-col tw-gap-1.5">
			<div>
				<h3 class="tw-text-title tw-text-primary" data-testid="goal-card-title">
					{{ featuredTitle }}
				</h3>
				<p class="tw-text-base tw-text-primary" data-testid="goal-card-subtitle">
					{{ featuredDescription }}
				</p>
			</div>
			<KvButton
				class="tw-w-full focus-visible:tw-outline focus-visible:tw-outline-2 focus-visible:tw-outline-offset-2
					focus-visible:tw-outline-eco-green-3"
				data-testid="goal-card-cta"
				@click="handleFeaturedCtaClick"
			>
				{{ featuredCtaLabel }}
			</KvButton>
		</div>

		<p
			v-if="!isModalVariant && !isFeaturedVariant"
			v-html="descriptionText"
			class="tw-text-base tw-py-1"
		>
		</p>

		<KvButton
			v-if="!isFeaturedVariant"
			class="tw-w-full goal-button
				focus-visible:tw-outline focus-visible:tw-outline-2 focus-visible:tw-outline-offset-2
				focus-visible:tw-outline-eco-green-3"
			:key="`goal-cta-${showRecapCta}`"
			v-kv-track-event="showRecapCta ? null : ['portfolio', 'click', 'continue-towards-goal']"
			@click="handleButtonClick"
		>
			{{ buttonText }}
		</KvButton>
		<KvButton
			v-if="showEditGoalButton && !isFeaturedVariant"
			variant="ghost"
			class="goal-button edit-goal-button tw-w-full"
			@click="handleEditGoalFromSettings"
		>
			Edit goal
			<KvMaterialIcon
				:icon="mdiPencilOutline"
				class="tw-ml-0.5 tw-w-2.5"
			/>
		</KvButton>
	</div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { mdiChevronRight, mdiPencilOutline, mdiTimerSand } from '@mdi/js';
import { useRouter } from 'vue-router';

import {
	KvButton,
	KvProgressCircle,
	KvMaterialIcon,
	KvTextLink,
} from '@kiva/kv-components';
import useActiveGoalCard from '#src/composables/useActiveGoalCard';
import { COMPLETED_GOAL_THRESHOLD, HALF_GOAL_THRESHOLD, getGoalYearDaysLeft } from '#src/composables/useGoalData';
import useGoalNow from '#src/composables/useGoalNow';
import goalCopy from '#src/util/goalCopy';
import { RECAP_CTA_LABEL } from '#src/util/goalInReview';
import {
	ID_SUPPORT_ALL,
	ID_US_ECONOMIC_EQUALITY,
} from '#src/composables/useBadgeData';

const STACKED_PROGRESS_DIGIT_THRESHOLD = 3;
const SMALL_HEADING_DIGIT_THRESHOLD = 5;

const props = defineProps({
	/**
	 * Target number of loans for the goal
	 */
	goalLoans: {
		type: Number,
		required: true,
	},
	/**
	 * Current progress (number of loans made)
	 */
	goalProgress: {
		type: Number,
		default: 0,
	},
	/**
	 * Progress percentage (0-100)
	 */
	goalProgressPercentage: {
		type: Number,
		default: 0,
	},
	/**
	 * Category display name (e.g., "women", "basic needs")
	 */
	categoryName: {
		type: String,
		default: '',
	},
	/**
	 * Category ID (e.g., 'womens-equality', 'climate-action')
	 */
	categoryId: {
		type: String,
		default: '',
	},
	/**
	 * Variant determines the text content and styling
	 * - 'card': Used in NextYearGoalCard (main page)
	 * - 'modal': Used in GoalSelector (success state after setting goal)
	 * - 'featured': Used in ImpactGoalCard
	 */
	variant: {
		type: String,
		default: 'card',
		validator: value => ['card', 'modal', 'featured'].includes(value),
	},
	/**
	 * URL to navigate to after button click
	 */
	goToUrl: {
		type: String,
		default: '',
	},
	/**
	 *  Loading state for goal data (used in GoalSelector after loading goal)
	 */
	loadingCurrentYear: {
		type: Boolean,
		default: false,
	},
	/**
	 * Flag to indicate if user is editing an existing goal
	 */
	isUpdatingGoal: {
		type: Boolean,
		default: false,
	},
	/**
	 * Flag to indicate if the goal has been completed
	 */
	isGoalCompleted: {
		type: Boolean,
		default: false,
	},
	/**
	 * Card variant: offer the goal recap instead of the continue-toward-goal CTA
	 */
	showRecapCta: {
		type: Boolean,
		default: false,
	},
	/**
	 * Card variant: the goal's ISO `dateStarted`; its calendar year is the goal year the
	 * countdown counts down to. The ring resolves the days left itself after mount.
	 */
	goalDateStarted: {
		type: String,
		default: null,
	},
	/**
	 * Featured variant: the user's name for the completed-goal title
	 */
	userName: {
		type: String,
		default: '',
	},
});

const emit = defineEmits(['button-click', 'edit-button-click', 'edit-goal-from-settings', 'view-goal-recap']);
const router = useRouter();

const getDigitCount = value => String(value ?? 0).length;

const visibleGoalLoans = computed(() => {
	return Math.min(props.goalProgress, props.goalLoans);
});

const visibleGoalLoanDigits = computed(() => getDigitCount(visibleGoalLoans.value));
const goalTargetDigits = computed(() => getDigitCount(props.goalLoans));

const useStackedProgressValue = computed(() => {
	return visibleGoalLoanDigits.value >= STACKED_PROGRESS_DIGIT_THRESHOLD;
});

const progressValueHeadingTag = computed(() => (
	visibleGoalLoanDigits.value < SMALL_HEADING_DIGIT_THRESHOLD ? 'h1' : 'h2'
));

const goalTargetHeadingTag = computed(() => (
	goalTargetDigits.value < SMALL_HEADING_DIGIT_THRESHOLD ? 'h2' : 'h3'
));

const progressCircleDesc = computed(() => {
	if (props.goalLoans === 1) {
		return 'Loan';
	}
	return 'Loans';
});

// --- Variant-specific computed properties ---

const isModalVariant = computed(() => props.variant === 'modal');
const isFeaturedVariant = computed(() => props.variant === 'featured');

const {
	label: goalLabel,
	goalCompleted,
	title: featuredTitle,
	description: featuredDescription,
	ctaLabel: featuredCtaLabel,
	handleCtaClick: handleFeaturedCtaClick,
	handleEditClick: handleFeaturedEditClick,
} = useActiveGoalCard({
	goalProgress: () => props.goalProgress,
	goalTarget: () => props.goalLoans,
	goalProgressPercentage: () => props.goalProgressPercentage,
	categoryName: () => props.categoryName,
	userName: () => props.userName,
	showRecapCta: () => props.showRecapCta,
	onCtaClick: () => emit('button-click'),
	onEditClick: () => emit('edit-button-click'),
	onRecapClick: () => emit('view-goal-recap'),
});

// Days left in the goal year, resolved once in the browser. A single read after mount is
// enough: the card renders this ring only while a goal exists (so mounting coincides with the
// goal appearing), the goal year never changes while mounted, and completion is gated
// reactively in showDaysLeft. It is never computed during SSR, which does not know the
// user's timezone.
const { getGoalNow, goalYear } = useGoalNow();
const daysLeft = ref(null);
onMounted(() => {
	daysLeft.value = getGoalYearDaysLeft({ dateStarted: props.goalDateStarted }, getGoalNow());
});

const showDaysLeft = computed(() => (
	!isModalVariant.value
	&& props.goalProgressPercentage !== COMPLETED_GOAL_THRESHOLD
	&& Number.isInteger(daysLeft.value)
	&& daysLeft.value > 0
));

const daysLeftText = computed(() => goalCopy.daysLeftInGoalYear(daysLeft.value));

const containerClass = computed(() => {
	if (isFeaturedVariant.value) return 'tw-text-center featured';
	return isModalVariant.value ? 'tw-text-center goal-modal-container' : 'tw-text-center';
});

const titleContainerClass = computed(() => {
	return isModalVariant.value ? 'tw-text-center' : 'tw-text-left tw-flex tw-justify-between tw-items-start tw-gap-1';
});

const titleClass = computed(() => {
	return isModalVariant.value ? 'tw-text-center' : '';
});

const modalVariantDescriptionText = computed(() => {
	const cssClass = 'tw-text-brand';
	const loans = props.goalLoans;
	if (props.isGoalCompleted) return goalCopy.modalDescriptionCompleted(loans, props.categoryId, cssClass);
	if (props.goalProgress > 0) return goalCopy.modalDescriptionInProgress(loans, props.categoryId, cssClass);
	return goalCopy.modalDescriptionJustSet(loans, props.categoryId, props.categoryName, cssClass);
});

const titleText = computed(() => {
	if (props.isGoalCompleted && isModalVariant.value) {
		return goalCopy.RING_TITLE_GOAL_COMPLETED;
	}
	if (props.isUpdatingGoal) {
		return goalCopy.RING_TITLE_GOAL_UPDATED;
	}
	if (isModalVariant.value) {
		return goalCopy.RING_TITLE_GOAL_SET;
	}
	if (props.categoryId === ID_SUPPORT_ALL) {
		return goalCopy.ringTitleSupportAllCard(goalYear.value);
	}
	if (props.categoryId === ID_US_ECONOMIC_EQUALITY) {
		return goalCopy.ringTitleUsEntrepreneursCard(goalYear.value);
	}
	return goalCopy.ringTitleCategoryCard(props.categoryName?.toLowerCase() || '', goalYear.value);
});

// Card variant only
const descriptionText = computed(() => {
	if (props.goalProgressPercentage === 0) {
		return goalCopy.RING_DESC_NOT_STARTED;
	}
	if (props.goalProgressPercentage > 0 && props.goalProgressPercentage < HALF_GOAL_THRESHOLD) {
		return goalCopy.RING_DESC_PROGRESS_BEGUN;
	}
	if (props.goalProgressPercentage === HALF_GOAL_THRESHOLD) {
		return goalCopy.RING_DESC_PROGRESS_HALFWAY;
	}
	if (props.goalProgressPercentage < COMPLETED_GOAL_THRESHOLD) {
		return goalCopy.RING_DESC_PROGRESS_ALMOST_DONE;
	}
	return goalCopy.ringDescProgressCompleted(props.goalLoans, goalYear.value);
});

const buttonText = computed(() => {
	if (isModalVariant.value) {
		if (props.isGoalCompleted) {
			return goalCopy.RING_BUTTON_GOAL_COMPLETED;
		}
		// MyKiva modal: user already has progress, show tracking CTA
		if (props.goToUrl === '/mykiva' && props.goalProgress > 0) {
			return goalCopy.RING_BUTTON_HAS_PROGRESS_ON_MYKIVA;
		}
		return goalCopy.RING_BUTTON_NEW_GOAL;
	}

	// Card variant
	if (props.showRecapCta) {
		return RECAP_CTA_LABEL;
	}
	if (props.goalProgressPercentage === COMPLETED_GOAL_THRESHOLD) {
		return goalCopy.RING_BUTTON_CARD_GOAL_COMPLETED;
	}
	return goalCopy.RING_BUTTON_CARD_IN_PROGRESS;
});

const handleButtonClick = () => {
	emit('button-click');
};

const handleEditGoalFromSettings = () => {
	emit('edit-goal-from-settings');
};

const handleEditGoal = () => {
	emit('edit-button-click');
};

const showEditGoalButton = computed(() => {
	return !props.isGoalCompleted
		&& router?.currentRoute.value?.path?.includes('/goal-setting');
});

</script>

<style lang="postcss" scoped>
.goal-modal-container {
	.modal-description-text {
		line-height: 125%;

		@screen md {
			width: 80%;
		}
	}

	.goal-button {

		@apply tw-self-center tw-mt-2.5;

		@screen md {
			width: 78%;
		}
	}
}

.featured {
	/* Spaced with margin because the ring's padding also centres its numbers */
	.featured-ring {
		margin-bottom: calc(theme('spacing[0.5]') * -1);
	}

	@screen md {
		display: grid;
		grid-template-columns: 1fr auto minmax(0, 24rem) 1fr;
		grid-template-rows: auto auto;
		align-content: start;
		align-items: center;
		column-gap: theme('spacing.4');

		.featured-label-row {
			grid-column: 1 / -1;
		}

		.featured-ring {
			grid-column: 2;
			margin-bottom: 0;
		}

		.featured-text {
			grid-column: 3;
			text-align: left;
		}
	}

	@screen lg {
		display: flex;
		place-content: normal space-between;
		align-items: stretch;
		column-gap: 0;

		.featured-ring {
			margin-bottom: theme('spacing.1');
		}

		.featured-text {
			text-align: center;
		}
	}
}

.edit-goal-button :deep(span) {
	@apply tw-flex tw-items-center tw-justify-center;
}
</style>
