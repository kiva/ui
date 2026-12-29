<template>
	<div class="tw-flex tw-gap-1" role="group" aria-label="Donation to Kiva">
		<button
			v-for="option in options"
			:key="option.id"
			type="button"
			class="tw-flex-1 md:tw-flex-none md:tw-w-16 lg:tw-flex-1 lg:tw-w-auto tw-px-2 lg:tw-px-1.5 tw-py-1
				tw-rounded-sm tw-border tw-bg-white tw-font-medium tw-whitespace-nowrap disabled:tw-opacity-low"
			:class="option.id === selected
				? 'tw-border-action tw-ring-1 tw-ring-inset tw-ring-action tw-text-action'
				: 'tw-border-tertiary tw-text-secondary'"
			:aria-pressed="option.id === selected ? 'true' : 'false'"
			:disabled="disabled"
			:data-testid="`basket-donation-preset-${option.id}`"
			@click="choose(option)"
		>
			{{ option.label }}
		</button>
	</div>
</template>

<script setup>
import { computed, inject } from 'vue';
import { formatUsd } from '#src/util/numberUtils';

defineOptions({ name: 'DonationPresetButtons' });

const props = defineProps({
	// The lower and higher preset amounts
	presets: {
		type: Array,
		required: true,
	},
	// 1 or 2 for a preset, 'other' for any other amount
	selected: {
		type: [Number, String],
		default: null,
	},
	disabled: {
		type: Boolean,
		default: false,
	},
});

const emit = defineEmits(['select', 'other']);

const $kvTrackEvent = inject('$kvTrackEvent', () => {});

const options = computed(() => [
	...props.presets.map((amount, index) => ({
		id: index + 1,
		amount,
		label: formatUsd(amount),
	})),
	{ id: 'other', label: 'Other' },
]);

const choose = option => {
	if (option.id === 'other') {
		emit('other');
		return;
	}
	$kvTrackEvent('basket', 'Edit Donation-preset', option.id);
	if (option.id !== props.selected) {
		emit('select', option.amount);
	}
};
</script>
