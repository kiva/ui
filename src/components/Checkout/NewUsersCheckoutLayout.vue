<template>
	<div
		class="tw-grid lg:tw-grid-cols-12 lg:tw-gap-x-4"
		data-testid="new-users-checkout-layout"
	>
		<div class="md:tw-w-3/4 md:tw-mx-auto lg:tw-w-auto lg:tw-mx-0 lg:tw-col-span-8">
			<slot></slot>
		</div>

		<!--
			Boxless below desktop so the footer pins across the whole layout; on desktop it is the right column.
			Negative margins cancel the page container's padding so the band and footer reach the screen edges.
		-->
		<div class="tw-contents lg:tw-block lg:tw-col-span-4 lg:tw-self-start">
			<section
				class="tw-flex tw-flex-col tw-gap-3
					tw-bg-gray-50 tw-border-y tw-border-gray-100 tw-mt-4 -tw-mx-2.5 tw-px-2.5 tw-py-4
					md:tw-mt-3 md:tw-mx-auto md:tw-w-3/4 md:tw-border md:tw-rounded md:tw-px-2 md:tw-py-3
					lg:tw-mt-0 lg:tw-w-auto lg:tw-px-3 lg:tw-pt-4"
				:class="$slots.footer ? 'lg:tw-border-b-0 lg:tw-rounded-b-none lg:tw-pb-3' : 'lg:tw-pb-4'"
				data-testid="new-users-checkout-summary"
			>
				<h2 class="tw-text-title">
					Your support summary
				</h2>
				<slot name="summary"></slot>
			</section>

			<!-- iOS Safari floats a pinned footer mid-screen above the keyboard, so it unpins while typing -->
			<div
				class="new-users-checkout-footer tw-bottom-0 tw-z-sticky tw-bg-primary
					tw-mt-3 -tw-mx-2.5 tw-px-2.5 tw-pt-2 tw-pb-3
					md:-tw-mx-4 md:tw-px-4
					lg:tw-static lg:tw-mt-0 lg:tw-mx-0 lg:tw-px-3 lg:tw-pt-0 lg:tw-pb-4
					lg:tw-bg-gray-50 lg:tw-border lg:tw-border-t-0 lg:tw-border-gray-100 lg:tw-rounded-b
					print:tw-hidden"
				:class="{
					'lg:tw-hidden': !$slots.footer,
					'tw-sticky': !typing,
					'tw-static': typing,
					'new-users-checkout-footer-shadow': pinned && !typing,
				}"
				ref="footer"
				data-testid="new-users-checkout-footer"
			>
				<div class="tw-flex tw-flex-col tw-gap-2 md:tw-w-3/4 md:tw-mx-auto lg:tw-w-auto">
					<div
						class="tw-flex tw-justify-between tw-px-1 tw-font-medium lg:tw-hidden"
						data-testid="new-users-checkout-footer-total"
					>
						<span>Total:</span>
						<span>{{ formattedTotal }}</span>
					</div>
					<slot name="footer"></slot>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { useTemplateRef } from 'vue';
import useNewUsersCheckout from '#src/composables/useNewUsersCheckout';
import useTouchTyping from '#src/composables/useTouchTyping';
import usePinnedToBottom from '#src/composables/usePinnedToBottom';

const props = defineProps({
	totals: {
		type: Object,
		default: () => ({}),
	},
});

const { formattedTotal } = useNewUsersCheckout(() => props.totals);
const { typing } = useTouchTyping();
const { pinned } = usePinnedToBottom(useTemplateRef('footer'));
</script>

<style lang="postcss" scoped>
/* No shadow token casts upward; only a pinned footer sits over content */
@media (width < 64rem) {
	.new-users-checkout-footer-shadow {
		box-shadow: 0 -4px 12px rgb(0 0 0 / 8%);
	}
}
</style>
