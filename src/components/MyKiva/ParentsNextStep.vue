<template>
	<div
		ref="cardElement"
		class="next-step-card tw-w-full tw-h-full tw-rounded tw-shadow tw-p-2 tw-flex tw-flex-col tw-gap-1.5
			tw-bg-white tw-shrink-0 tw-select-none"
	>
		<div class="tw-relative tw-flex-1 tw-rounded-md tw-overflow-hidden tw-bg-marigold-1" style="min-height: 213px;">
			<img
				:src="parentsIllustration"
				alt="Spark curiosity, grow kindness, make an impact"
				width="614"
				height="426"
				loading="lazy"
				class="tw-absolute tw-inset-0 tw-w-full tw-h-full tw-object-contain"
			>
		</div>
		<div class="tw-flex tw-flex-col tw-gap-2">
			<h3 class="tw-text-title tw-text-primary tw-text-center tw-pb-0.5 tw-px-1">
				Make giving a learning experience for kids
			</h3>
			<KvButton
				v-kv-track-event="['portfolio', 'click', 'next-step-parents']"
				variant="secondary"
				class="tw-w-full"
				href="/parents"
			>
				Explore Kiva for families
			</KvButton>
		</div>
	</div>
</template>

<script setup>
import {
	ref,
	onMounted,
	onBeforeUnmount,
	inject,
} from 'vue';
import { KvButton } from '@kiva/kv-components';
import useDelayUntilVisible from '#src/composables/useDelayUntilVisible';
import { MY_KIVA_CARD_HEIGHT } from '#src/util/myKivaUtils';
import parentsIllustration from '#src/assets/images/my-kiva/parents/parents-next-step.png';

defineOptions({ name: 'ParentsNextStep' });

const $kvTrackEvent = inject('$kvTrackEvent');
const cardElement = ref(null);
let disconnectObserver = null;
let hasTrackedView = false;

onMounted(() => {
	const { delayUntilVisible, disconnect } = useDelayUntilVisible();
	disconnectObserver = disconnect;
	// The flag catches entries queued before the disconnect, so the view tracks once
	delayUntilVisible(() => {
		if (hasTrackedView) return;
		hasTrackedView = true;
		disconnect();
		$kvTrackEvent('portfolio', 'view', 'next-step-parents');
	}, [cardElement.value]);
});

onBeforeUnmount(() => {
	if (disconnectObserver) disconnectObserver();
});
</script>

<style lang="postcss" scoped>
.next-step-card {
	@screen md {
		min-height: v-bind('`${MY_KIVA_CARD_HEIGHT}px`');
	}
}
</style>
