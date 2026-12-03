<template>
	<KvToast
		ref="toast"
		class="tw-fixed tw-top-9 md:tw-top-11 tw-left-0 tw-right-0 tw-z-modal"
	>
		<template #toastIcon>
			<span
				class="tw-flex tw-items-center tw-justify-center tw-mx-2 tw-w-4 tw-h-4 tw-rounded-full tw-bg-white"
				data-testid="annual-goal-flag"
			>
				<AnnualGoalFlag class="tw-w-2 tw-h-2 tw-text-action" />
			</span>
		</template>
	</KvToast>
</template>

<script setup>
import { ref } from 'vue';
import { KvToast } from '@kiva/kv-components';
import AnnualGoalFlag from '#src/assets/icons/inline/annual-goal-flag.svg';

const toast = ref(null);

const show = message => {
	toast.value?.show(message, 'confirmation');
};

defineExpose({ show });
</script>
