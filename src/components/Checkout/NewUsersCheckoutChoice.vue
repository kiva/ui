<template>
	<!-- DOM follows the desktop order so keyboard order matches; below desktop guest moves to the top -->
	<div class="tw-flex tw-flex-col tw-gap-1 lg:tw-gap-2">
		<div class="tw-flex tw-flex-col tw-gap-0.5 lg:tw-gap-1">
			<kv-button
				class="tw-w-full"
				:href="REGISTER_URL"
				data-testid="new-users-continue-email"
				@click="trackContinueWithEmail"
			>
				Continue with email
			</kv-button>
			<p class="tw-text-small tw-text-secondary tw-text-center">
				Receive repayments and track your impact.
			</p>
		</div>

		<template v-if="showGuest">
			<div class="tw-hidden lg:tw-flex tw-items-center tw-gap-1 tw-text-small tw-text-tertiary">
				<span class="tw-flex-1 tw-border-t tw-border-tertiary"></span>
				<span>OR</span>
				<span class="tw-flex-1 tw-border-t tw-border-tertiary"></span>
			</div>

			<div class="tw-flex tw-flex-col tw-gap-1 tw-order-first lg:tw-order-none">
				<kv-button
					variant="secondary"
					class="tw-w-full"
					data-testid="new-users-checkout-guest"
					@click="checkoutAsGuest"
				>
					Checkout as guest
				</kv-button>
				<p class="tw-hidden lg:tw-block tw-text-small tw-text-secondary tw-text-center">
					Create an account later.
				</p>
			</div>
		</template>
	</div>
</template>

<script setup>
import { inject } from 'vue';
import { KvButton } from '@kiva/kv-components';

const REGISTER_URL = '/ui-login?autoPage=true&force=true&doneUrl=/checkout&fromCheckout=1';

defineProps({
	// Guest checkout follows the page's eligibility rules
	showGuest: {
		type: Boolean,
		default: false,
	},
});

const emit = defineEmits(['guest-checkout']);

const $kvTrackEvent = inject('$kvTrackEvent');

const trackContinueWithEmail = () => {
	$kvTrackEvent('basket', 'click-register-cta', 'Continue');
};

const checkoutAsGuest = () => {
	$kvTrackEvent('basket', 'click-guest-checkout-cta', 'Checkout as guest');
	emit('guest-checkout');
};
</script>
