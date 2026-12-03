<template>
	<div>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
		<span data-testid="breakdown">{{ JSON.stringify(breakdown) }}</span>
	</div>
</template>

<script setup>
import { computed } from 'vue';
import usePartnerBreakdown from '#src/composables/usePartnerBreakdown';

defineOptions({ name: 'UsesPartnerBreakdown' });

const {
	lentTo, notLentTo, chartValues, lentCount, totalCount, loading, error,
} = usePartnerBreakdown();

const breakdown = computed(() => ({
	lentTo: lentTo.value,
	notLentTo: notLentTo.value,
	chartValues: chartValues.value,
	lentCount: lentCount.value,
	totalCount: totalCount.value,
}));
</script>
