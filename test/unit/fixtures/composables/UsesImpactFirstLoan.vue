<template>
	<div>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
		<span data-testid="loan-id">{{ loan ? loan.id : 'null' }}</span>
		<span data-testid="loaned-on">{{ loanedOn ?? 'null' }}</span>
	</div>
</template>

<script setup>
import useImpactFirstLoan from '#src/composables/useImpactFirstLoan';

defineOptions({ name: 'UsesImpactFirstLoan' });

const {
	loan, loanedOn, loading, error
} = useImpactFirstLoan();
</script>
