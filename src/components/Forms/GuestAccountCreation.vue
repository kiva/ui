<template>
	<form
		id="guestUpsellForm"
		@submit.prevent.stop="submit"
	>
		<p
			v-if="serverError"
			class="tw-text-danger tw-text-small tw-font-medium tw-mb-2"
		>
			There was a problem when trying to create your account, please try again later.
		</p>
		<kv-button class="tw-w-full" type="submit">
			Create my account
		</kv-button>
	</form>
</template>

<script>
import * as Sentry from '@sentry/vue';
import { KvButton } from '@kiva/kv-components';
import startGuestAccountClaim from '#src/graphql/mutation/startGuestAccountClaim.graphql';
import {
	GUEST_CLAIM_EMAIL_SENT,
	GUEST_CLAIM_ROUTE,
	GUEST_CLAIM_STATE_KEY,
} from '#src/util/guestAccountClaim/guestAccountClaimConstants';

export default {
	name: 'GuestAccountCreation',
	components: {
		KvButton,
	},
	inject: ['apollo', 'cookieStore'],
	props: {
		loans: {
			type: Array,
			default: () => [],
		},
		eventCategory: {
			type: String,
			default: 'post-checkout'
		},
		eventLabel: {
			type: String,
			default: 'create-guest-account'
		},
		eventProperty: {
			type: String,
			default: ''
		},
		eventValue: {
			type: Number,
			default: 0
		},
		guestUsername: {
			type: String,
			default: ''
		},
	},
	data() {
		return {
			serverError: false,
		};
	},
	methods: {
		submit() {
			this.serverError = false;
			this.$kvTrackEvent(
				this.eventCategory,
				'click',
				this.eventLabel,
				this.eventProperty,
				this.eventValue ? this.eventValue : null
			);

			// The API emails the guest a link, so the next stop is the "check your inbox" page.
			this.apollo.mutate({
				mutation: startGuestAccountClaim,
				variables: {
					visitorId: this.cookieStore.get('uiv') || ''
				},
			}).then(result => {
				if (result?.errors?.length > 0) {
					throw result.errors;
				}
				if (result?.data?.general?.startGuestAccountClaim !== GUEST_CLAIM_EMAIL_SENT) {
					throw new Error('Guest account claim email was not sent');
				}
				// Carried in history state, not the URL, to keep PII out of query strings/logs
				this.$router.push({
					path: GUEST_CLAIM_ROUTE.CHECK_INBOX,
					state: {
						[GUEST_CLAIM_STATE_KEY.STARTED]: true,
						[GUEST_CLAIM_STATE_KEY.EMAIL]: this.guestUsername,
					},
				});
			}).catch(err => {
				this.serverError = true;
				const errors = Array.isArray(err) ? err : [err];
				this.$kvTrackEvent('post-checkout', 'fail', 'guest-account-claim', errors.toString());
				errors.forEach(error => {
					try {
						Sentry.withScope(scope => {
							scope.setTag('guest_checkout', true);
							scope.setTag('visitor_id', this.cookieStore.get('uiv') || 'none');
							Sentry.captureException(error);
						});
					} catch (e) {
						// no-op
					}
				});
			});
		}
	},
};
</script>
