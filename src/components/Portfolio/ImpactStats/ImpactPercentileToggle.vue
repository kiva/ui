<template>
	<div
		role="group"
		aria-label="Percentile period"
		class="tw-inline-flex tw-gap-0.5 tw-p-0.5 tw-rounded-full tw-bg-white/10"
		data-testid="impact-percentile-toggle"
	>
		<button
			v-for="period in PERIODS"
			:key="period.key"
			v-kv-track-event="['portfolio', 'click', 'percentile-toggle', period.key]"
			type="button"
			class="tw-px-1.5 tw-py-0.5 tw-rounded-full tw-text-label"
			:class="period.key === modelValue ? 'tw-bg-white tw-text-action' : 'tw-text-white'"
			:aria-pressed="period.key === modelValue ? 'true' : 'false'"
			@click="emit('update:modelValue', period.key)"
		>
			{{ period.label }}
		</button>
	</div>
</template>

<script setup>
defineOptions({ name: 'ImpactPercentileToggle' });

defineProps({
	modelValue: {
		type: String,
		required: true,
		validator: value => ['year', 'lifetime'].includes(value),
	},
});

const emit = defineEmits(['update:modelValue']);

const PERIODS = [
	{ key: 'year', label: 'This year' },
	{ key: 'lifetime', label: 'Lifetime' },
];
</script>
