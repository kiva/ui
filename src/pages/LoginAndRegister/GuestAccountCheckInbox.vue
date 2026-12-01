<template>
	<system-page>
		<div class="tw-text-left" style="max-width: 22.75rem;" data-testid="guest-claim-check-inbox">
			<kv-alert
				v-if="status === STATUS_SENT"
				:key="resendCount"
				variant="success"
				class="tw-mb-2"
				data-testid="guest-claim-resend-success"
			>
				<span class="tw-flex tw-items-center tw-gap-1">
					<kv-material-icon :icon="mdiCheck" class="tw-w-2.5 tw-h-2.5 tw-flex-shrink-0" />
					New email sent
				</span>
			</kv-alert>
			<kv-alert
				v-else-if="status === STATUS_ERROR"
				variant="danger"
				class="tw-mb-2"
				data-testid="guest-claim-resend-error"
			>
				<span class="tw-flex tw-items-center tw-gap-1">
					<kv-material-icon :icon="mdiAlertCircleOutline" class="tw-w-2.5 tw-h-2.5 tw-flex-shrink-0" />
					The verification email couldn't be sent. Please try again.
				</span>
			</kv-alert>
			<h1 class="tw-text-headline tw-text-center tw-mb-2">
				Check your inbox to verify your email
			</h1>
			<p>
				We sent a link to
				<template v-if="email">
					<span class="tw-text-action tw-underline data-hj-suppress">{{ email }}</span>.
				</template>
				<template v-else>
					your email address.
				</template>
				Please open the email and click the link to continue creating your Kiva account.
			</p>
			<hr class="tw-border-tertiary tw-my-4">
			<p class="tw-font-medium">
				Didn't receive the email?
			</p>
			<p>
				Check your spam folder or request a new link.
			</p>
			<kv-button
				class="tw-mt-1"
				variant="link"
				:state="sending ? 'loading' : ''"
				data-testid="guest-claim-resend"
				@click="resend"
			>
				Resend email
			</kv-button>
		</div>
	</system-page>
</template>

<script>
import * as Sentry from '@sentry/vue';
import { mdiAlertCircleOutline, mdiCheck } from '@mdi/js';
import { KvButton, KvMaterialIcon } from '@kiva/kv-components';
import KvAlert from '#src/components/Kv/KvAlert';
import SystemPage from '#src/components/SystemFrame/SystemPage';
import startGuestAccountClaim from '#src/graphql/mutation/startGuestAccountClaim.graphql';
import {
	GUEST_CLAIM_EMAIL_SENT,
	GUEST_CLAIM_STATE_KEY,
} from '#src/util/guestAccountClaim/guestAccountClaimConstants';

const STATUS_SENT = 'sent';
const STATUS_ERROR = 'error';

export default {
	name: 'GuestAccountCheckInbox',
	head() {
		return {
			title: 'Check your inbox',
		};
	},
	components: {
		KvAlert,
		KvButton,
		KvMaterialIcon,
		SystemPage,
	},
	inject: ['apollo', 'cookieStore'],
	data() {
		return {
			// Read from history state (set by GuestAccountCreation) to keep PII out of the URL.
			email: '',
			firstName: '',
			lastName: '',
			status: '',
			resendCount: 0,
			sending: false,
			homePagePath: '/',
			mdiAlertCircleOutline,
			mdiCheck,
			STATUS_SENT,
			STATUS_ERROR,
		};
	},
	mounted() {
		const state = window.history.state ?? {};
		this.email = state[GUEST_CLAIM_STATE_KEY.EMAIL] || '';
		this.firstName = state[GUEST_CLAIM_STATE_KEY.FIRST_NAME] || '';
		this.lastName = state[GUEST_CLAIM_STATE_KEY.LAST_NAME] || '';

		// Resending needs the names the claim was started with. A direct visit has none, so there is
		// nothing to resend and nothing to show.
		if (!this.firstName || !this.lastName) {
			this.$router.replace({ path: this.homePagePath });
		}
	},
	methods: {
		async resend() {
			if (this.sending) {
				return;
			}
			this.sending = true;
			this.status = '';
			this.$kvTrackEvent('post-checkout', 'click', 'resend-guest-account-claim-email');

			try {
				const result = await this.apollo.mutate({
					mutation: startGuestAccountClaim,
					variables: {
						firstName: this.firstName,
						lastName: this.lastName,
						visitorId: this.cookieStore.get('uiv') || '',
					},
				});
				if (result?.errors?.length > 0) {
					throw result.errors;
				}
				if (result?.data?.general?.startGuestAccountClaim !== GUEST_CLAIM_EMAIL_SENT) {
					throw new Error('Guest account claim email was not sent');
				}
				this.status = STATUS_SENT;
				this.resendCount += 1;
			} catch (err) {
				this.status = STATUS_ERROR;
				const errors = Array.isArray(err) ? err : [err];
				this.$kvTrackEvent('post-checkout', 'fail', 'guest-account-claim-resend', errors.toString());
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
			} finally {
				this.sending = false;
			}
		},
	},
};
</script>
