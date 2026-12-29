<template>
	<div>
		<span data-testid="loading">{{ String(loading) }}</span>
		<span data-testid="error">{{ String(error) }}</span>
		<span data-testid="recent-loans">{{ JSON.stringify(recentLoans.map(loan => loan.id)) }}</span>
	</div>
</template>

<script setup>
import useFreshProgressTransactions from '#src/composables/useFreshProgressTransactions';

defineOptions({ name: 'UsesFreshProgressTransactions' });

const { recentLoans, loading, error } = useFreshProgressTransactions();
</script>
