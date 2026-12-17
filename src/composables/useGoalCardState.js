import {
	computed, inject, ref, watch
} from 'vue';
import { useRouter } from 'vue-router';
import useGoalData, {
	GOAL_STATUS,
	COMPLETED_GOAL_THRESHOLD,
} from '#src/composables/useGoalData';
import { getGoalYear } from '#src/util/goalInReview';
import { useGoalRecapEntryPoint } from '#src/composables/useGoalInReview';

const ACHIEVEMENTS_ANCHOR = '#mykiva-achievements';
const MYKIVA_PATH = '/mykiva';

// Goal state is hydrated from the Apollo cache during server render, so `loading`
// is already false while SSR runs and the watchers below fire on the server too. Reads
// that decide what renders must run in both passes or the two disagree; the writes they
// guard — persisting a preference, sending analytics — are browser-only.
const isBrowser = typeof window !== 'undefined';

export default function useGoalCardState({
	goalData,
	goalDefaultCategoryExp,
	heroTieredAchievements,
	goalInReviewEnable,
}) {
	const router = useRouter();
	const { getCategoryLoansLastYear } = useGoalData();

	const loading = computed(() => Boolean(goalData?.loading?.value));
	const goalStatus = computed(() => goalData?.userGoal?.value?.status || null);
	const hasActiveGoal = computed(() => goalStatus.value === GOAL_STATUS.IN_PROGRESS
		|| goalStatus.value === GOAL_STATUS.COMPLETED);
	const goalTarget = computed(() => goalData?.userGoal?.value?.target || 0);
	const goalProgress = computed(() => goalData?.goalProgress?.value || 0);
	const goalProgressPercentage = computed(() => goalData?.goalProgressPercentage?.value || 0);
	// Version `b` defaults to Choose as I go
	const chooseAsIGoDefault = computed(() => Boolean(goalDefaultCategoryExp?.chooseAsIGoDefault));
	const prevYearLoans = computed(() => (chooseAsIGoDefault.value
		? goalDefaultCategoryExp.peopleLoansLastYear ?? 0
		: getCategoryLoansLastYear(heroTieredAchievements())));

	const categoryName = computed(() => {
		const target = goalData?.userGoal?.value?.target;
		const category = goalData?.userGoal?.value?.category;
		if (!target || !category || !goalData?.getGoalDisplayName) return '';
		return goalData.getGoalDisplayName(target, category);
	});

	const goalYear = computed(() => getGoalYear(goalData?.userGoal?.value));

	const { keepGoalCardForRecap, showRecapCta } = useGoalRecapEntryPoint({
		enabled: goalInReviewEnable,
		goalStatus,
		goalYear,
		announced: () => Boolean(goalData?.hideGoalCard?.value),
		hasViewedRecap: year => Boolean(goalData?.hasViewedGoalRecapForYear?.(year)),
		loansTowardGoal: goalProgress,
	});

	const goToGoalCta = () => {
		if (goalProgressPercentage.value >= COMPLETED_GOAL_THRESHOLD) {
			const onMyKivaHome = router?.currentRoute?.value?.path === MYKIVA_PATH;
			const el = onMyKivaHome && typeof document !== 'undefined'
				? document.querySelector(ACHIEVEMENTS_ANCHOR)
				: null;
			if (el) {
				el.scrollIntoView({ behavior: 'smooth', block: 'start' });
			} else if (typeof window !== 'undefined') {
				window.location.href = `${MYKIVA_PATH}${ACHIEVEMENTS_ANCHOR}`;
			}
			return;
		}
		const href = goalData?.getCtaHref?.(
			goalData?.userGoal?.value?.target,
			goalData?.userGoal?.value?.category,
			router,
			goalProgress.value,
		);
		if (href && typeof window !== 'undefined') {
			window.location.href = href;
		}
	};

	return {
		goalData,
		loading,
		goalStatus,
		hasActiveGoal,
		goalTarget,
		goalProgress,
		goalProgressPercentage,
		chooseAsIGoDefault,
		prevYearLoans,
		categoryName,
		goalYear,
		keepGoalCardForRecap,
		showRecapCta,
		goToGoalCta,
	};
}

export function useGoalCardImpression(state, isRendered) {
	const $kvTrackEvent = inject('$kvTrackEvent');
	const {
		goalData, loading, goalStatus, goalProgressPercentage
	} = state;

	// Mirror the carousel goal-tile's view / show tracking events (see
	// JourneyCardCarousel) so analytics from the control surface carry
	// over to the featured slot. Fires once, as soon as the slot has
	// loaded data and is actually rendering. Immediate because a cache
	// hydration resolves `loading` before this watcher is created,
	// leaving no loading->loaded transition to ride on.
	const hasFiredImpressionEvent = ref(false);
	watch(
		() => [loading.value, isRendered()],
		([nowLoading]) => {
			if (!isBrowser) return;
			if (hasFiredImpressionEvent.value) return;
			if (nowLoading) return;
			if (!isRendered()) return;
			if (!goalStatus.value) {
				$kvTrackEvent?.('portfolio', 'view', 'set-annual-goal');
				hasFiredImpressionEvent.value = true;
				return;
			}
			if (
				goalStatus.value === GOAL_STATUS.IN_PROGRESS
				&& goalProgressPercentage.value !== COMPLETED_GOAL_THRESHOLD
			) {
				const goal = goalData?.userGoal?.value;
				$kvTrackEvent?.(
					'portfolio',
					'show',
					'goal-set',
					goal?.category,
					goal?.target,
				);
				hasFiredImpressionEvent.value = true;
			}
		},
		{ immediate: true }
	);
}
