<template>
	<div>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
		<span data-testid="goal-category">{{ userGoal?.category ?? '' }}</span>
		<span data-testid="goal-progress">{{ goalProgress }}</span>
		<span data-testid="goal-in-review-enable">{{ String(goalInReviewEnable) }}</span>
		<span data-testid="choose-as-i-go-default">{{ String(goalDefaultCategoryExp.chooseAsIGoDefault) }}</span>
		<span data-testid="people-loans-last-year">{{ String(goalDefaultCategoryExp.peopleLoansLastYear) }}</span>
		<span data-testid="last-year-achievements">{{ JSON.stringify(lastYearAchievements) }}</span>
		<span data-testid="total-loans">{{ String(totalLoans) }}</span>
	</div>
</template>

<script setup>
import useImpactGoal from '#src/composables/useImpactGoal';

defineOptions({ name: 'UsesImpactGoal' });

const {
	goalData,
	goalDefaultCategoryExp,
	lastYearAchievements,
	goalInReviewEnable,
	totalLoans,
	loading,
	error,
} = useImpactGoal();
const { userGoal, goalProgress } = goalData;
</script>
