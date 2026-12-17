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

	const label = computed(() => `Your ${goalYear.value} goal to support ${toValue(categoryName)}`);

	const visibleProgress = computed(() => Math.min(toValue(goalProgress), toValue(goalTarget)));

	const clampedPercentage = computed(() => Math.min(
		Math.max(toValue(goalProgressPercentage), 0),
		COMPLETED_GOAL_THRESHOLD,
	));

	const goalCompleted = computed(() => (
		visibleProgress.value >= toValue(goalTarget) && toValue(goalTarget) > 0
	));

	const title = computed(() => {
		if (clampedPercentage.value === 0) return 'Start with your first loan';
		if (clampedPercentage.value < HALF_GOAL_THRESHOLD) return 'You\'ve started something powerful.';
		if (clampedPercentage.value === HALF_GOAL_THRESHOLD) return 'You\'re half way there!';
		if (clampedPercentage.value < COMPLETED_GOAL_THRESHOLD) return 'You\'re close to the impact you imagined';
		return `You did it, ${toValue(userName)}! You made it happen`;
	});

	const description = computed(() => {
		const pct = clampedPercentage.value;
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

	const ctaLabel = computed(() => {
		if (toValue(showRecapCta)) return RECAP_CTA_LABEL;
		if (goalCompleted.value) return 'View your achievements';
		return 'Work toward your goal';
	});

	const handleCtaClick = () => {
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

	const handleEditClick = () => {
		$kvTrackEvent?.('portfolio', 'click', 'edit-goal');
		onEditClick();
	};

	return {
		goalYear,
		label,
		visibleProgress,
		clampedPercentage,
		goalCompleted,
		title,
		description,
		ctaLabel,
		handleCtaClick,
		handleEditClick,
	};
}
