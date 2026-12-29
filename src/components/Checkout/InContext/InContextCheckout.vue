<template>
	<div
		class="in-context-checkout"
		id="inContextCheckout"
	>
		<div
			v-if="isCorporateCampaign && showLcaLoanMessage"
			class="tw-pb-4"
		>
			<div
				class="tw-bg-brand-50
						tw-rounded
						tw-p-2
						row
						align-center"
			>
				<kv-icon
					class="tw-w-4"
					name="piggy-bank"
				/>
				<span v-if="promoFund.displayName">
					{{ promoName }} has given you {{ $filters.numeral(promoFund.promoPrice, '$0,0[.]00') }} in credit.
				</span>
				<span v-else>
					You have been given {{ $filters.numeral(promoFund.promoPrice, '$0,0[.]00') }} in credit.
				</span>
				<span>
					&nbsp;&nbsp;We've suggested a borrower to lend your remaining ${{ lcaLoanPrice }} credit to.
				</span>
			</div>
		</div>
		<basket-items-list
			class="in-context-checkout__basket-items"
			:class="{ 'in-context-checkout__basket-items--hide-donation' : !showDonation}"
			:disable-redirects="disableRedirects"
			:loans="loans"
			:donations="donations"
			:kiva-cards="kivaCards"
			:loan-reservation-total="parseInt(totals.loanReservationTotal)"
			:teams="teams"
			@refreshtotals="$emit('refreshtotals')"
			@updating-totals="setUpdatingTotals"
			@jump-to-loans="$emit('jump-to-loans')"
		/>

		<hr>

		<order-totals
			class="in-context-checkout__order-totals"
			:totals="totals"
			:promo-fund="derivedPromoFund"
			@credit-removed="$emit('credit-removed')"
			@refreshtotals="$emit('refreshtotals')"
			@updating-totals="setUpdatingTotals"
		/>

		<div
			class="in-context-login"
			:class="{ 'tw-text-right' : !isCorporateCampaign }"
			v-if="!isLoggedIn && !promoGuestCheckoutEnabled"
		>
			<kv-button
				v-if="!isLoggedIn"
				class="smaller checkout-button"
				id="Continue-to-legacy-button"
				v-kv-track-event="['basket', 'Redirect Continue Button', 'exit to legacy']"
				:href="registerOrLoginHref"
			>
				{{ customCheckoutButtonText }}
			</kv-button>
		</div>
		<div class="in-context-payment-controls">
			<div
				v-if="totalsRefreshFailed"
				data-testid="totals-refresh-failed"
				class="tw-text-danger tw-text-small tw-mb-2"
			>
				We couldn't update your order total.
				<kv-text-link
					data-testid="totals-refresh-retry"
					v-kv-track-event="['basket', 'click', 'totals-refresh-retry']"
					@click.prevent="$emit('refreshtotals')"
				>
					Try again
				</kv-text-link>
			</div>
			<kv-grid
				v-if="!isLoggedIn
					&& promoGuestCheckoutEnabled
					&& !continueAsGuest"
				class="tw-grid-cols-6"
			>
				<div class="tw-col-start-4 tw-col-end-7 tw-text-right">
					<kv-button
						class="smaller checkout-button tw-mb-1"
						v-if="promoGuestCheckoutEnabled"
						@click="continueAsGuest = true"
					>
						Continue as a guest
					</kv-button>
					<kv-button
						class="smaller checkout-button tw-mb-1"
						v-if="promoGuestCheckoutEnabled"
						variant="secondary"
						:href="registerOrLoginHref"
					>
						Continue as an existing user
					</kv-button>
				</div>
				<div class="tw-col-start-4 tw-col-end-7">
					<p class="tw-grid-row">
						For existing users, we recommend you log in with your work email address.
					</p>
				</div>
			</kv-grid>

			<kiva-credit-payment
				:updating-totals="paymentBlocked"
				:basket-total="totals.itemTotal"
				v-if="showKivaCreditButton
					&& !promoGuestCheckoutEnabled
					&& isLoggedIn"
				@complete-transaction="completeTransaction"
				class="checkout-button"
				id="kiva-credit-payment-button"
				@refreshtotals="$emit('refreshtotals')"
				@updating-totals="setUpdatingTotals"
				@checkout-failure="handleCheckoutFailure"
			/>
			<kiva-credit-guest-payment
				:updating-totals="paymentBlocked"
				:basket-total="totals.itemTotal"
				v-if="showKivaCreditButton
					&& promoGuestCheckoutEnabled
					&& continueAsGuest"
				:is-guest-checkout="true"
				@complete-transaction="completeTransaction"
				class="checkout-button"
				id="kiva-credit-payment-button"
				:promo-fund-id="String(promoFundId)"
				:managed-account-id="managedAccountId"
				:promo-guest-checkout-enabled="promoGuestCheckoutEnabled"
				:promo-name="promoName"
				@refreshtotals="$emit('refreshtotals')"
				@updating-totals="setUpdatingTotals"
				@checkout-failure="handleCheckoutFailure"
			/>

			<checkout-drop-in-payment-wrapper
				:updating-totals="paymentBlocked"
				v-if="!showKivaCreditButton && (continueAsGuest || isLoggedIn)"
				:amount="creditNeeded"
				@refreshtotals="$emit('refreshtotals')"
				:is-guest-checkout="promoGuestCheckoutEnabled"
				:promo-fund-id="String(promoFundId)"
				:managed-account-id="managedAccountId"
				:promo-guest-checkout-enabled="promoGuestCheckoutEnabled"
				:promo-name="promoName"
				@updating-totals="setUpdatingTotals"
				@complete-transaction="completeTransaction"
			/>
		</div>

		<kv-loading-overlay
			v-if="updatingTotals"
			id="updating-overlay"
			class="updating-totals-overlay"
		/>
	</div>
</template>

<script>
import numeral from 'numeral';
import { formatTransactionData, getTransactionAnalyticsData } from '#src/util/checkoutUtils';
import { isCCPage } from '#src/util/urlUtils';
import checkoutUtils from '#src/plugins/checkout-utils-mixin';
import CheckoutDropInPaymentWrapper from '#src/components/Checkout/CheckoutDropInPaymentWrapper';
import KivaCreditPayment from '#src/components/Checkout/KivaCreditPayment';
import KivaCreditGuestPayment from '#src/components/Checkout/KivaCreditGuestPayment';
import KvLoadingOverlay from '#src/components/Kv/KvLoadingOverlay';
import BasketItemsList from '#src/components/Checkout/BasketItemsList';
import OrderTotals from '#src/components/Checkout/OrderTotals';
import KvIcon from '#src/components/Kv/KvIcon';
import { KvButton, KvGrid, KvTextLink } from '@kiva/kv-components';

export default {
	name: 'InContextCheckout',
	inject: ['apollo', 'cookieStore'],
	components: {
		BasketItemsList,
		CheckoutDropInPaymentWrapper,
		KvButton,
		KivaCreditPayment,
		KivaCreditGuestPayment,
		KvLoadingOverlay,
		OrderTotals,
		KvIcon,
		KvGrid,
		KvTextLink,
	},
	mixins: [
		checkoutUtils
	],
	emits: [
		'complete-transaction',
		'checkout-failure',
		'refreshtotals',
		'updating-totals',
		'jump-to-loans',
		'credit-removed',
		'transaction-complete',
	],
	props: {
		isLoggedIn: {
			type: Boolean,
			default: false
		},
		totals: {
			type: Object,
			default: () => {},
		},
		loans: {
			type: Array,
			default: () => [],
		},
		disableRedirects: {
			type: Boolean,
			default: false
		},
		donations: {
			type: Array,
			default: () => [],
		},
		kivaCards: {
			type: Array,
			default: () => [],
		},
		showDonation: {
			type: Boolean,
			default: true,
		},
		teams: {
			type: Array,
			default: () => []
		},
		autoRedirectToThanks: {
			type: Boolean,
			default: true,
		},
		promoFund: {
			type: Object,
			default: () => {},
		},
		promoName: {
			type: String,
			default: () => {},
		},
		lcaLoanPrice: {
			type: Number,
			default: 0,
		},
		customCheckoutButtonText: {
			type: String,
			default: 'Continue'
		},
		promoFundId: {
			type: String,
			default: ''
		},
		managedAccountId: {
			type: String,
			default: ''
		},
		promoGuestCheckoutEnabled:	{
			type: Boolean,
			default: false
		},
		totalsRefreshFailed: {
			type: Boolean,
			default: false
		},
	},
	data() {
		return {
			updatingTotals: false,
			continueAsGuest: false,
			continueAsExistingUser: false
		};
	},
	computed: {
		paymentBlocked() {
			return this.updatingTotals || this.totalsRefreshFailed;
		},
		creditNeeded() {
			return this.totals?.creditAmountNeeded ?? '0';
		},
		derivedPromoFund() {
			// return prop passed promoFund if present
			if (this.promoFund !== null && Object.keys(this.promoFund).length) {
				return this.promoFund;
			}
			// Filter Loans with applied Credits with an associated Promo Fund
			const appliedCreditsPromoFunds = this.loans?.filter(loan => {
				const hasCredits = loan.creditsUsed.length > 0;
				let hasPromoFund = false;
				if (hasCredits) {
					hasPromoFund = loan.creditsUsed.filter(credit => credit.promoFund !== null).length > 0;
				}
				return hasPromoFund;
			}).map(loan => {
				// return first credit's promoFund
				return loan.creditsUsed[0]?.promoFund;
			});
			// Using the first promoFund available
			return appliedCreditsPromoFunds[0] || null;
		},
		registerOrLoginHref() {
			return `/ui-login?autoPage=true&force=true&doneUrl=${encodeURIComponent(this.$route.fullPath)}`;
		},
		showKivaCreditButton() {
			return parseFloat(this.creditNeeded) === 0;
		},
		isCorporateCampaign() {
			return isCCPage(this.$route);
		},
		showLcaLoanMessage() {
			return this.isCorporateCampaignPage
				&& this.cookieStore.get('lcaid')
				&& this.promoFund?.promoPrice
				&& this.lcaLoanPrice > 0;
		}
	},
	methods: {
		completeTransaction(transactionId) {
			// Compile transaction data
			const transactionData = formatTransactionData(
				numeral(transactionId).value(),
				this.loans,
				this.kivaCards,
				this.donations,
				this.totals
			);
			// Send analytics event + redirect. Wrapped so a failed FTD lookup can't swallow the
			// Purchase event or the redirect.
			const finalizeTransaction = () => {
				this.$kvTrackTransaction(transactionData);

				// Redirect to thanks
				if (this.autoRedirectToThanks) {
					window.setTimeout(
						() => {
							this.redirectToThanks(transactionId);
						},
						800
					);
				}
			};

			// Check ftd status, then track + redirect whether or not the lookup succeeds
			const trackingComplete = getTransactionAnalyticsData(this.apollo, null, {
				cookieStore: this.cookieStore,
				depositTotal: transactionData.depositTotal,
			})
				.then(({ isFTD }) => {
					transactionData.isFTD = isFTD;
				})
				.catch(() => {})
				.then(finalizeTransaction);

			this.$emit('transaction-complete', transactionData);

			return trackingComplete;
		},
		handleCheckoutFailure(payload) {
			this.$emit('checkout-failure', payload);
		},
		setUpdatingTotals(payload) {
			this.updatingTotals = payload;
		}
	}
};
</script>

<style lang="scss" scoped>
@use '#src/assets/scss/settings' as *;

.in-context-checkout {
	position: relative;

	#updating-overlay {
		z-index: 1000;
		width: auto;
		height: auto;
		inset: 0;
		background-color: rgba($kiva-bg-lightgray, 0.7);

		.spinner-wrapper {
			display: flex;
			align-items: center;
			justify-content: center;
			position: relative;
			height: 100%;
			top: auto;
			left: auto;
			transform: none;
		}
	}

	// DO NOT REMOVE
	&__basket-items {
		&--hide-donation {
			:deep(.basket-donation-item) {
				display: none;
			}
		}
	}

	&__order-totals {
		margin-bottom: 1.5rem;

		:deep(.order-total),
		:deep(.kiva-credit) {
			font-size: 1.125rem;
			margin-bottom: 0.25rem;
		}

		:deep(.order-total) strong,
		:deep(.kiva-credit) strong {
			// margin-right: 1.725rem;
			margin-right: 2rem;
		}
	}
}

</style>
