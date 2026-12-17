<template>
	<KvLightbox
		class="goal-setting-lightbox"
		:class="{
			'goal-recommend-loan-modal': showRecommendLoanArea,
			'goal-selector-modal-compact': showGoalSelector && !showRecommendLoanArea && !isThanksPage,
		}"
		title=""
		:visible="show"
		@lightbox-closed="closeLightbox"
	>
		<template
			v-if="showRecommendLoanArea"
			#header
		>
			<RecommendLoanForGoalHeader
				class="!tw-p-0 !tw-pb-2"
				:title="recommendLoanHeaderTitle"
				:details="recommendLoanHeaderDetails"
				:loaded-set-data="!isLoadingRecommendedLoan"
			/>
		</template>
		<template
			v-else
			#header
		>
			<h2
				v-if="!isMobile && (showCategories || isThanksPage)"
				class="tw-text-headline tw-mb-3 tw-text-left md:tw-text-center"
			>
				Choose an impact area
			</h2>
		</template>
		<template v-if="show">
			<!-- header mobile version -->
			<h2
				v-if="!showRecommendLoanArea && isMobile && (showCategories || isThanksPage)"
				class="tw-text-headline tw-mb-3 tw-text-left md:tw-text-center"
			>
				Choose an impact area
			</h2>
			<!-- loading state for recommend loan content -->
			<section
				v-if="isLoadingRecommendedLoan"
				class="tw-py-2"
			>
				<KvLoadingPlaceholder
					class="goal-recommended-loan-loading !tw-rounded tw-mx-auto"
				/>
			</section>
			<!-- recommend loan content -->
			<section
				v-else-if="showRecommendLoan"
			>
				<RecommendLoanForGoalContent
					ref="recommendLoanForGoalContentRef"
					v-bind="recommendLoanCardProps"
					:is-adding="isAdding"
				/>
			</section>
			<!-- normal flow with goal selector + progress ring -->
			<section
				v-else
			>
				<div>
					<GoalSelector
						v-if="showGoalSelector"
						v-show="!showCategories"
						style="max-width: 612px;"
						class="goal-selector-container"
						:is-goal-set="loadedSetData"
						:categories-loan-count="categoriesLoanCount"
						tracking-category="portfolio"
						:go-to-url="ctaHref"
						:tiered-achievements="tieredAchievements"
						:is-editing="isEditing"
						:selected-category-id="selectedCategory.badgeId"
						:selected-category-name="selectedCategory.name"
						:goal-loans="selectedGoalNumber"
						:goal-progress="goalProgress"
						:goal-progress-percentage="goalProgressPercentage"
						:is-updating-goal="isUpdatingGoal"
						:is-loading-data="isLoadingData || isLoadingRecommendedLoan"
						:compact-layout="isStandardSelectorLayout"
						:progress-subtitle-before-options="isStandardSelectorLayout"
						use-direct-question-title
						@set-goal-target="setGoalTarget"
						@set-goal="onGoalSelectorSetGoal"
						@update-goal="onGoalSelectorUpdateGoal"
						@edit-goal="editGoalCategory"
						@close-modal="closeLightbox"
					/>
					<component
						v-show="showCategories || isThanksPage"
						:is="contentComponent"
						:categories="categories"
						:pre-selected-category="selectedCategory.id"
						:selected-category="selectedCategory"
						:selected-goal-number="selectedGoalNumber"
						@category-selected="handleCategorySelected"
						@number-changed="handleNumberChanged"
					/>
				</div>
			</section>
		</template>
		<!-- recommended loan footer -->
		<template
			v-if="showRecommendLoan"
			#controls
		>
			<RecommendLoanForGoalFooter
				class="tw-mx-auto tw-w-full"
				:is-adding="isAdding"
				:is-in-basket="recommendLoanIsInBasket"
				@primary-cta-click="addToBasket"
				@checkout-click="handleCheckoutClick"
				@secondary-cta-click="handleExploreMoreLoans"
			/>
		</template>
		<template
			v-else-if="!isLoadingRecommendedLoan && (showCategories || isThanksPage)"
			#controls
		>
			<div class="tw-flex tw-justify-end tw-gap-2">
				<KvButton
					v-if="formStep === 2"
					variant="secondary"
					@click="clickBack"
				>
					Back
				</KvButton>
				<KvButton :disabled="isSubmitting" @click="handleClick">
					{{ ctaCopy }}
				</KvButton>
			</div>
		</template>
	</KvLightbox>
</template>

<script setup>
import {
	KvLightbox, KvButton, KvLoadingPlaceholder
} from '@kiva/kv-components';
import {
	ref,
	defineProps,
	defineAsyncComponent,
	computed,
	inject,
	watch,
	toRefs,
} from 'vue';
import { useRouter } from 'vue-router';

import useBreakpoints from '#src/composables/useBreakpoints';
import useGoalData, { buildNewGoal } from '#src/composables/useGoalData';
import goalCopy from '#src/util/goalCopy';
import useGoalNow from '#src/composables/useGoalNow';
import {
	GOAL_DEFAULT_CATEGORY_EXP_STATE,
	getDefaultGoalCategory,
} from '#src/util/goalSignupCopyVariant';
import useGoalSettingRecommendedLoan, {
	GOAL_RECOMMENDED_LOAN_ENTRYPOINT_PORTFOLIO,
} from '#src/composables/useGoalSettingRecommendedLoan';
import GoalSelector from '#src/components/MyKiva/GoalSetting/GoalSelector';
import RecommendLoanForGoalContent from '#src/components/LoanCards/RecommendLoanForGoal/RecommendLoanForGoalContent';
import RecommendLoanForGoalFooter from '#src/components/LoanCards/RecommendLoanForGoal/RecommendLoanForGoalFooter';
import RecommendLoanForGoalHeader from '#src/components/LoanCards/RecommendLoanForGoal/RecommendLoanForGoalHeader';

const CategoryForm = defineAsyncComponent(() => import('#src/components/MyKiva/GoalSetting/CategoryForm'));
const NumberChoice = defineAsyncComponent(() => import('#src/components/MyKiva/GoalSetting/NumberChoice'));

const emit = defineEmits([
	'close-goal-modal',
	'set-goal',
	'update-goal-choices',
	'add-to-basket',
]);

const { isMobile } = useBreakpoints();
const $kvTrackEvent = inject('$kvTrackEvent');
const appConfig = inject('$appConfig', {});
const apollo = inject('apollo');
const goalDefaultCategoryExp = inject(GOAL_DEFAULT_CATEGORY_EXP_STATE, null);
const router = useRouter();

const {
	getCtaHref,
	getCategories,
	goalProgress,
	goalProgressPercentage,
	userGoal,
	loadGoalData,
	getRecommendedLoans,
} = useGoalData();
const { getGoalNow, goalYear } = useGoalNow();

const props = defineProps({
	show: {
		type: Boolean,
		default: false,
	},
	totalLoans: {
		type: Number,
		default: 0,
	},
	categoriesLoanCount: {
		type: Object,
		default: () => ({}),
	},
	numberOfLoans: {
		type: Number,
		default: 0,
	},
	isThanksPage: {
		type: Boolean,
		default: false,
	},
	showGoalSelector: {
		type: Boolean,
		default: false,
	},
	isGoalSet: {
		type: Boolean,
		default: false,
	},
	tieredAchievements: {
		type: Array,
		default: () => ([]),
	},
	/**
	 * Controlled is editing flag from parent
	 */
	controlledIsEditing: {
		type: Boolean,
		default: false,
	},
	/**
	 * Controlled selected category from parent
	 */
	controlledSelectedCategory: {
		type: Object,
		default: () => ({}),
	},
	/**
	 * Flag to enable goal editing features
	 */
	isUpdatingGoal: {
		type: Boolean,
		default: false,
	},
	/**
	 * When true, after setting a goal (handleClick save path), swap modal content for recommended loan UI.
	 */
	goalRecommendedLoanEnable: {
		type: Boolean,
		default: false,
	},
	/**
	 * Title for the recommended loan header
	 */
	recommendLoanHeaderTitle: {
		type: String,
		default: 'Goal set!',
	},
	/**
	 * Flag to indicate if the recommended loan is being added to the basket
	 */
	isAdding: {
		type: Boolean,
		default: false,
	},
	/**
	 * Array of basket items to check if the recommended loan is already in the basket
	 */
	basketItems: {
		type: Array,
		default: () => ([]),
	},
	/**
	 * Loan ids to exclude from the recommended-loan fetch (e.g. the user's most
	 * recent loans). Forwarded to the composable as `additionalExcludedLoanIds`.
	 */
	excludedLoanIds: {
		type: Array,
		default: () => ([]),
	},
});

const {
	numberOfLoans, isGoalSet, show, goalRecommendedLoanEnable, basketItems, excludedLoanIds,
} = toRefs(props);

const formStep = ref(1);
const showCategories = ref(false);
const isSubmitting = ref(false);
const selectedLoanNumber = ref(0);
const isEditing = ref(props.controlledIsEditing);
// eslint-disable-next-line max-len
const selectedGoalNumber = ref(numberOfLoans.value ? numberOfLoans.value : 5); // Default goals to 5 loans for initial MVP
const isLoadingData = ref(true);
const loadedSetData = ref(false);

const categories = getCategories(props.categoriesLoanCount, props.totalLoans);

// Check if controlledSelectedCategory has actual data (not just empty object)
const hasControlledCategory = props.controlledSelectedCategory
	&& Object.keys(props.controlledSelectedCategory).length > 0;
const getDefaultCategory = () => getDefaultGoalCategory(categories, goalDefaultCategoryExp?.chooseAsIGoDefault);
const selectedCategory = ref(hasControlledCategory ? props.controlledSelectedCategory : getDefaultCategory());

const {
	showRecommendLoanAfterGoalView,
	hasRecommendedLoans,
	isLoadingRecommendedLoan,
	recommendLoanHeaderDetails,
	recommendedLoan,
	recommendLoanCardProps,
	recommendLoanIsInBasket,
	resetRecommendedLoanState,
	enterRecommendedLoanStepAfterGoalSave,
	onGoalSelectorSetGoal,
	onGoalSelectorUpdateGoal,
	handleExploreMoreLoans,
	onAddToBasketError,
	trackAddToBasketClick,
	trackCheckoutClick,
} = useGoalSettingRecommendedLoan({
	emit,
	goalRecommendedLoanEnable,
	basketItems,
	selectedGoalNumber,
	selectedCategory,
	show,
	goalProgress,
	getRecommendedLoans,
	getCtaHref,
	userGoal,
	kvTrackEvent: $kvTrackEvent,
	entrypoint: GOAL_RECOMMENDED_LOAN_ENTRYPOINT_PORTFOLIO,
	additionalExcludedLoanIds: excludedLoanIds,
	appConfig,
	apollo,
});

// Render the recommend-loan sections only when the trigger fired AND the fetch
// returned at least one loan; otherwise fall back to the goal-selector flow.
const showRecommendLoan = computed(() => (
	showRecommendLoanAfterGoalView.value && hasRecommendedLoans.value
));

// True while the recommend-loan area occupies the modal — either fetching
// the recommendation or already showing it. Used to gate header/controls/
// layout classes so the pre-recommend UI doesn't flash mid-transition.
const showRecommendLoanArea = computed(() => (
	showRecommendLoan.value || isLoadingRecommendedLoan.value
));

const contentComponent = computed(() => {
	switch (formStep.value) {
		case 2: return NumberChoice;
		case 1: default: return CategoryForm;
	}
});

const ctaCopy = computed(() => {
	if (isEditing.value) {
		return 'Continue';
	}

	return goalCopy.buttonSetGoal(goalYear.value);
});

const ctaHref = computed(() => {
	// Use goalProgress which tracks current year progress
	return getCtaHref(
		selectedGoalNumber.value,
		selectedCategory.value?.badgeId,
		router,
		goalProgress.value
	);
});

const isStandardSelectorLayout = computed(
	() => !showRecommendLoanArea.value && !props.isThanksPage
);

const recommendLoanForGoalContentRef = ref(null);

const addToBasket = () => {
	const lendAmount = recommendLoanForGoalContentRef.value?.getSelectedAmount();
	const { loanId } = recommendLoanCardProps.value;
	trackAddToBasketClick(loanId, lendAmount);
	emit('add-to-basket', {
		loanId,
		lendAmount,
		// Raw recommended loan, not the card's blanked copy.
		loan: recommendedLoan.value,
		onError: onAddToBasketError,
	});
};

const handleCheckoutClick = () => {
	trackCheckoutClick();
};

const handleCategorySelected = categoryId => {
	const categoryIdx = categoryId - 1;
	selectedCategory.value = categories[categoryIdx];

	// Only track when modal is open and user wants to choose a different category, not on pageload
	if ((props.show && showCategories.value) || props.isThanksPage) {
		$kvTrackEvent(
			props.isThanksPage ? 'post-checkout' : 'portfolio',
			'click',
			'choose-goal-category',
			categories[categoryIdx]?.eventProp
		);
	}
};

const handleNumberChanged = number => {
	selectedGoalNumber.value = number;
};

const clickBack = () => {
	// eslint-disable-next-line no-nested-ternary
	selectedGoalNumber.value = numberOfLoans.value ? numberOfLoans.value
		: selectedLoanNumber.value ? selectedLoanNumber.value : 5;

	if (formStep.value === 1 && props.showGoalSelector) {
		showCategories.value = false;
	} else {
		formStep.value -= 1;
	}
	$kvTrackEvent(
		props.isThanksPage ? 'post-checkout' : 'portfolio',
		'click',
		'goals-back'
	);
	$kvTrackEvent(
		props.isThanksPage ? 'post-checkout' : 'portfolio',
		'show',
		'view-goal-categories'
	);
};

const handleClick = () => {
	if (isEditing.value) {
		isEditing.value = false;
		showCategories.value = false;
		formStep.value = 1;
		emit('update-goal-choices', selectedCategory.value);
	} else {
		// Guard against the same click emitting twice
		// since each emit triggers a goal write.
		if (isSubmitting.value) return;
		isSubmitting.value = true;

		const categorySelected = selectedCategory.value?.badgeId;
		$kvTrackEvent(
			props.isThanksPage ? 'post-checkout' : 'portfolio',
			'click',
			props.isThanksPage ? 'set-annual-goal' : 'set-goal-amount',
			categorySelected,
			selectedGoalNumber.value
		);

		emit('set-goal', buildNewGoal({
			category: categorySelected,
			target: selectedGoalNumber.value,
			now: getGoalNow(),
		}));
		enterRecommendedLoanStepAfterGoalSave();
	}
};

const resetForm = () => {
	formStep.value = 1;
	// Reset selected category to default (either women or choose as I go)
	selectedCategory.value = { ...getDefaultCategory() };
	showCategories.value = false;
	isSubmitting.value = false;
	resetRecommendedLoanState();
};

const closeLightbox = () => {
	emit('close-goal-modal');
};

const editGoalCategory = () => {
	showCategories.value = true;
	isEditing.value = true;
	$kvTrackEvent(
		props.isThanksPage ? 'post-checkout' : 'portfolio',
		'show',
		'view-goal-categories'
	);
};

const setGoalTarget = target => {
	selectedLoanNumber.value = target;
	selectedGoalNumber.value = target;
};

watch(numberOfLoans, newVal => {
	if (newVal) {
		selectedGoalNumber.value = newVal;
	}
});

watch(isGoalSet, async newVal => {
	loadedSetData.value = false;
	if (newVal) {
		// Load goal data for ctaHref
		await loadGoalData({ fetchPolicy: 'network-only' });
		if (showCategories.value) {
			showCategories.value = false;
		}
		loadedSetData.value = true;
	}
});

// Immediate so the open-time setup still runs when the parent gates this component with
// `v-if` as well as `:show` — it then mounts with `show` already true and there is no
// false->true transition for a plain watcher to observe.
watch(show, async newVal => {
	if (!newVal) {
		return;
	}
	resetForm();
	isLoadingData.value = true;
	await loadGoalData();
	// userGoal stays null for a lender with no stored goal, which is exactly the case
	// that opens this modal, so destructure defensively rather than throwing.
	const { target, category: goalCategory } = userGoal.value ?? {};
	const storedCategory = categories.find(c => c.badgeId === goalCategory);
	if (storedCategory && target) {
		selectedCategory.value = storedCategory;
		selectedGoalNumber.value = target;
	}
	isLoadingData.value = false;
}, { immediate: true });
</script>

<style lang="postcss" scoped>
.goal-setting-lightbox :deep(h2) {
	@apply tw-text-headline;
}

.goal-selector-modal-compact :deep {
	[data-test=kv-lightbox],
	[data-testid=kv-lightbox] {
		@screen lg {
			width: 44rem !important;
			max-width: 44rem !important;
		}
	}

	[data-test=kv-lightbox] > div:first-child > button,
	[data-testid=kv-lightbox] > div:first-child > button {
		@apply tw-relative tw-z-1;
	}

	#kvLightboxBody {
		@apply lg:!tw-px-4 lg:!tw-pt-0 lg:!tw-pb-2;

		overflow: visible !important;
	}

	.goal-selector-container {
		@apply lg:tw-mx-auto;

		max-width: 40rem !important;

		@screen lg {
			transform: translateY(-1.75rem);
		}
	}

	/* compact-layout prop handles image width; only modal-specific margins remain */
	.goal-selector__image {
		@screen lg {
			margin-top: 0;
			margin-bottom: 0.25rem;
		}
	}

	.goal-selector__title + .goal-selector__options {
		@apply tw-mt-3 lg:tw-mt-4.5;
	}

	.goal-selector__options > div {
		@apply lg:tw-min-h-8;

		@screen lg {
			padding-right: 1rem;
			padding-left: 1rem;
		}
	}

	.goal-selector__options :deep(.loan-number-selector__number) {
		@screen lg {
			font-size: 2.375rem;
		}
	}

	/* compact-layout handles gap and mt; only modal-specific sizing remains */
	.buttons {
		@apply lg:tw-mx-auto;

		max-width: 31rem;
	}
}

.goal-setting-lightbox.goal-recommend-loan-modal :deep {
	[data-test=kv-lightbox] > div:first-child,
	[data-testid=kv-lightbox] > div:first-child {
		@apply tw-bg-gray-50 !tw-rounded-t tw-relative tw-p-3 tw-pb-0.5;

		@screen md {
			width: 684px;
		}

		button {
			right: 2rem;

			@apply tw-absolute;
		}
	}

	/* Lightbox footer */
	[data-test=kv-lightbox] > div:nth-child(3),
	[data-testid=kv-lightbox] > div:nth-child(3) {
		@apply tw-px-2 tw-pt-1 tw-pb-2;

		/* The lightbox shrinks this slot wrapper to its content from md up, which stops the footer centering. */
		& > div {
			@apply tw-w-full;
		}
	}

	#kvLightboxBody {
		@apply !tw-pb-0;

		.recommended-goal-card-content {
			@apply !tw-pt-4 !tw-pb-7 md:!tw-pt-2 md:!tw-pb-3;

			h3 {
				@apply tw-mb-3 md:tw-mb-1.5;
			}
		}

		.recommended-goal-card-container {
			@apply !tw-px-0;
		}
	}
}

.goal-recommended-loan-loading {
	min-height: 230px;

	@screen md {
		min-height: 275px;
	}
}
</style>
