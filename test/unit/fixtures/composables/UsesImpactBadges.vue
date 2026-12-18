<template>
	<div>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
		<span data-testid="counts">{{ JSON.stringify(counts) }}</span>
		<span data-testid="lifetime">
			{{ JSON.stringify((lifetimeBadges ?? []).map(badge => [badge.id, badge.level])) }}
		</span>
		<span data-testid="events">{{ JSON.stringify((eventBadges ?? []).map(badge => badge.id)) }}</span>
		<span data-testid="levels">{{ JSON.stringify(levels) }}</span>
	</div>
</template>

<script setup>
import useImpactBadges from '#src/composables/useImpactBadges';

defineOptions({ name: 'UsesImpactBadges' });

const {
	lifetimeBadges, eventBadges, counts, levels, loading, error,
} = useImpactBadges();
</script>
