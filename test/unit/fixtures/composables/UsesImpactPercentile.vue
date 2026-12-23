<template>
	<div>
		<span data-testid="year-amount">{{ yearAmount ?? 'null' }}</span>
		<span data-testid="year-percentile">{{ yearPercentile ?? 'null' }}</span>
		<span data-testid="next-step">{{ JSON.stringify(nextStep) }}</span>
		<span data-testid="lifetime-percentile">{{ lifetimePercentile ?? 'null' }}</span>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
	</div>
</template>

<script setup>
import useImpactPercentile from '#src/composables/useImpactPercentile';

defineOptions({ name: 'UsesImpactPercentile' });

const {
	yearAmount, yearPercentile, nextStep, lifetimePercentile, loading, error
} = useImpactPercentile();
</script>
