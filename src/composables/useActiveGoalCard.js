import { computed, inject, toValue } from 'vue';
import { COMPLETED_GOAL_THRESHOLD, HALF_GOAL_THRESHOLD } from '#src/composables/useGoalData';
import useGoalNow from '#src/composables/useGoalNow';
import { RECAP_CTA_LABEL } from '#src/util/goalInReview';

export default function useActiveGoalCard({
	goalProgress,
	goalTarget,
	goalProgressPercentage,
	categoryName,
	userName,
	showRecapCta,
	onCtaClick,
	onEditClick,
	onRecapClick,
}) {
	const $kvTrackEvent = inject('$kvTrackEvent', () => {});
	const { goalYear } = useGoalNow();

	const activeGoalLabel = computed(() => `Your ${goalYear.value} goal to support ${toValue(categoryName)}`);

	const visibleGoalProgress = computed(() => Math.min(toValue(goalProgress), toValue(goalTarget)));

	const clampedGoalProgressPercentage = computed(() => Math.min(
		Math.max(toValue(goalProgressPercentage), 0),
		COMPLETED_GOAL_THRESHOLD,
	));

	const goalCompleted = computed(() => (
		visibleGoalProgress.value >= toValue(goalTarget) && toValue(goalTarget) > 0
	));

	const activeGoalTitle = computed(() => {
		const pct = clampedGoalProgressPercentage.value;
		if (pct === 0) return 'Start with your first loan';
		if (pct < HALF_GOAL_THRESHOLD) return 'You\'ve started something powerful.';
		if (pct === HALF_GOAL_THRESHOLD) return 'You\'re half way there!';
		if (pct < COMPLETED_GOAL_THRESHOLD) return 'You\'re close to the impact you imagined';
		return `You did it, ${toValue(userName)}! You made it happen`;
	});

	const activeGoalDescription = computed(() => {
		const pct = clampedGoalProgressPercentage.value;
		if (pct === 0) return 'Turn your intention into consistent impact.';
		if (pct < HALF_GOAL_THRESHOLD) return 'Let\'s keep it growing together.';
		if (pct === HALF_GOAL_THRESHOLD) {
			return 'You\'ve made real progress and real impact. Keep it going.';
		}
		if (pct < COMPLETED_GOAL_THRESHOLD) {
			return 'Continue creating opportunity for others. Finish strong!';
		}
		return `Achieving your goal means you've changed ${toValue(goalTarget)} lives this year.`;
	});

	const activeGoalCta = computed(() => {
		if (toValue(showRecapCta)) return RECAP_CTA_LABEL;
		if (goalCompleted.value) return 'View your achievements';
		return 'Work toward your goal';
	});

	const handleActiveGoalCtaClick = () => {
		if (toValue(showRecapCta)) {
			onRecapClick();
			return;
		}
		// Fire a distinct label when the user reaches the completed celebration so
		// analytics can separate "still working on it" from "viewing achievements."
		$kvTrackEvent?.(
			'portfolio',
			'click',
			goalCompleted.value ? 'goal-complete-view-achievements' : 'continue-towards-goal',
		);
		onCtaClick();
	};

	const handleActiveGoalEditClick = () => {
		$kvTrackEvent?.('portfolio', 'click', 'edit-goal');
		onEditClick();
	};

	return {
		goalYear,
		activeGoalLabel,
		visibleGoalProgress,
		clampedGoalProgressPercentage,
		goalCompleted,
		activeGoalTitle,
		activeGoalDescription,
		activeGoalCta,
		handleActiveGoalCtaClick,
		handleActiveGoalEditClick,
	};
}
