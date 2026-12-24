<template>
	<www-page>
		<kv-page-container
			id="checkout-slim"
			data-testid="checkout"
			class="tw-py-3.5"
			:class="{
				'not-logged-in': !isLoggedIn,
				'login-active': isLoggedIn,
				'login-guest': checkingOutAsGuest
			}"
		>
			<matched-loans-lightbox
				:show-lightbox="showMatchedLoansLightbox"
				:close-lightbox="closeMatchedLoansLightbox"
			/>
			<div
				v-if="!emptyBasket"
				class="basket-wrap tw-relative tw-mb-1"
				:class="{'pre-login': !preCheckoutStep}"
			>
				<div
					class="checkout-header hide-for-print"
					:class="isNewUsersCheckoutVariant ? 'md:tw-w-3/4 md:tw-mx-auto lg:tw-w-auto lg:tw-mx-0' : 'tw-pb-3'"
				>
					<h1 class="tw-mb-3">
						Your basket
					</h1>
					<hr v-if="!isNewUsersCheckoutVariant" class="tw-border-tertiary tw-my-3">

					<div
						v-if="showPromoCreditPill"
						class="tw-flex tw-gap-1 tw-items-center tw-w-fit
						tw-bg-brand tw-text-white tw-rounded-md tw-px-2 tw-py-1"
					>
						<kv-material-icon
							class="tw-w-2 tw-h-2"
							:icon="mdiGiftOutline"
						/>
						<p
							class="tw-text-label"
							data-testid="bonus-available-banner"
						>
							Use your {{ bonusAvailableTotal }} gift - while funds last!
						</p>
					</div>

					<ftds-message
						class="tw-mb-2"
						v-if="showFtdMessage"
						:ftd-credit-amount="ftdCreditAmount"
					/>
				</div>

				<div class="tw-relative">
					<component
						:is="isNewUsersCheckoutVariant ? 'NewUsersCheckoutLayout' : 'div'"
						v-bind="isNewUsersCheckoutVariant ? { totals } : {}"
					>
						<div class="basket-container tw-mx-auto tw-my-0">
							<basket-items-list
								:loans="loans"
								:lender-loans-ids="lenderLoansIds"
								:donations="donations"
								:kiva-cards="kivaCards"
								:teams="teams"
								:loan-reservation-total="parseInt(totals.loanReservationTotal)"
								:enable-five-dollars-notes="enableFiveDollarsNotes"
								:is-logged-in="isLoggedIn"
								:show-incentive-upsell="showIncentiveUpsell"
								:incentive-goal="depositIncentiveAmountToLend"
								:possible-achievement-progress="possibleAchievementProgress"
								:lender-total-loans="lenderTotalLoans"
								:has-ever-logged-in="hasEverLoggedIn"
								@validateprecheckout="validatePreCheckout"
								@refreshtotals="refreshTotals($event)"
								@removed-loan="calculateProgressAchievement($event)"
								@updating-totals="setUpdatingTotals"
							/>
							<div
								v-if="showUpsell && showUpsellModule"
								class="upsell-container md:tw-mb-2"
							>
								<kv-loading-placeholder v-if="!upsellLoan.name" class="tw-rounded" />
								<upsell-module
									v-if="upsellLoan.name"
									:loan="upsellLoan"
									:close-upsell-module="closeUpsellModule"
									:add-to-basket="addToBasket"
								/>
							</div>
						</div>
						<template v-if="isNewUsersCheckoutVariant" #summary>
							<new-users-support-summary
								:totals="totals"
								:credits="redemption_credits"
								:show-kiva-card-form="showKivaCardForm"
								:apply-kiva-credit-to-donation="applyKivaCreditToDonation"
								:kiva-credit-label="isKivaCreditText"
								:promo-fund="derivedPromoFund"
								:giving-fund-donation="hasGivingFundDonation"
								@refreshtotals="refreshTotals"
								@updating-totals="setUpdatingTotals"
							/>
							<checkout-drop-in-payment-wrapper
								v-if="showNewUsersDropIn"
								ref="newUsersDropIn"
								in-summary
								:updating-totals="paymentBlocked"
								:amount="creditNeeded"
								:loans-in-basket="loanIdsInBasket.length"
								:is-guest-checkout="checkingOutAsGuest"
								@refreshtotals="refreshTotals"
								@updating-totals="setUpdatingTotals"
								@complete-transaction="completeTransaction"
								:use-async-checkout="asyncCheckoutActive"
								@opt-in="($event) => userOptedIn = $event"
								@ready-to-pay="dropInPaymentReady = $event"
							/>
						</template>
						<template v-if="isNewUsersCheckoutVariant && showNewUsersFooter" #footer>
							<div
								v-if="totalsRefreshFailed"
								data-testid="totals-refresh-failed"
								class="tw-text-danger tw-text-small"
							>
								We couldn't update your order total.
								<kv-text-link
									data-testid="totals-refresh-retry"
									v-kv-track-event="['basket', 'click', 'totals-refresh-retry']"
									@click.prevent="refreshTotals()"
								>
									Try again
								</kv-text-link>
							</div>
							<new-users-checkout-choice
								v-if="!isLoggedIn"
								:show-guest="eligibleForGuestCheckout"
								@guest-checkout="guestCheckout"
							/>
							<div
								v-else-if="showNewUsersPayment"
								class="tw-flex tw-flex-col tw-gap-0.5 lg:tw-gap-1"
							>
								<form v-if="showKivaCreditButton" action="/checkout" method="GET">
									<input type="hidden" name="js_loaded" value="false">
									<!-- Its built-in bottom margin would push the PayPal note away from the button -->
									<kiva-credit-payment
										:updating-totals="paymentBlocked"
										:basket-total="totals.itemTotal"
										@refreshtotals="refreshTotals"
										@updating-totals="setUpdatingTotals"
										@complete-transaction="completeTransaction"
										class="tw-w-full !tw-mb-0"
										data-testid="kiva-credit-payment-button"
										:use-async-checkout="asyncCheckoutActive"
									>
										Confirm order
									</kiva-credit-payment>
								</form>
								<kv-button
									v-else
									class="tw-w-full"
									data-testid="new-users-confirm-order"
									:state="!dropInPaymentReady || paymentBlocked ? 'disabled' : ''"
									@click="$refs.newUsersDropIn?.submit()"
								>
									Confirm order
								</kv-button>
								<p class="tw-text-center tw-text-small tw-text-tertiary">
									Thanks to PayPal, Kiva receives free payment processing for all loans.
								</p>
							</div>
						</template>
					</component>
					<basket-verification
						v-if="isNewUsersCheckoutVariant"
						:is-kiva-credit-replacement-exp-enabled="isKivaCreditReplacementExpEnabled"
					/>
					<template v-if="!isNewUsersCheckoutVariant">
						<div v-if="showKivaCardForm">
							<hr class="tw-border-tertiary tw-my-3">
							<div class="basket-container tw-mx-auto tw-my-0">
								<kiva-card-redemption
									:credits="redemption_credits"
									:totals="totals"
									@refreshtotals="refreshTotals"
									@updating-totals="setUpdatingTotals"
								/>
							</div>
						</div>
						<hr class="tw-border-tertiary tw-my-3">

						<div class="basket-container tw-mx-auto tw-my-0">
							<checkout-holiday-promo
								v-if="holidayModeEnabled"
								@updating-totals="setUpdatingTotals"
							/>

							<order-totals
								data-testid="order-totals-section"
								:totals="totals"
								:promo-fund="derivedPromoFund"
								:open-lightbox="openMatchedLoansLightbox"
								:is-kiva-credit-replacement-exp-enabled="isKivaCreditReplacementExpEnabled"
								:apply-kiva-credit-to-donation="applyKivaCreditToDonation"
								@refreshtotals="refreshTotals"
								@updating-totals="setUpdatingTotals"
							/>

							<basket-verification
								:is-kiva-credit-replacement-exp-enabled="isKivaCreditReplacementExpEnabled"
							/>

							<div ref="checkoutActionsThreshold"></div>

							<div class="checkout-actions md:tw-text-right tw-my-6">
								<div
									v-if="totalsRefreshFailed"
									data-testid="totals-refresh-failed"
									class="tw-text-danger tw-text-small tw-mb-2"
								>
									We couldn't update your order total.
									<kv-text-link
										data-testid="totals-refresh-retry"
										v-kv-track-event="['basket', 'click', 'totals-refresh-retry']"
										@click.prevent="refreshTotals()"
									>
										Try again
									</kv-text-link>
								</div>
								<div v-if="isLoggedIn">
									<form v-if="showKivaCreditButton" action="/checkout" method="GET">
										<input type="hidden" name="js_loaded" value="false">
										<kiva-credit-payment
											:updating-totals="paymentBlocked"
											:basket-total="totals.itemTotal"
											@refreshtotals="refreshTotals"
											@updating-totals="setUpdatingTotals"
											@complete-transaction="completeTransaction"
											class="checkout-button tw-w-full md:tw-w-auto"
											id="kiva-credit-payment-button"
											data-testid="kiva-credit-payment-button"
											:use-async-checkout="asyncCheckoutActive"
										/>
									</form>

									<checkout-drop-in-payment-wrapper
										:updating-totals="paymentBlocked"
										v-if="showDropInPayment"
										:amount="creditNeeded"
										:loans-in-basket="loanIdsInBasket.length"
										:is-guest-checkout="checkingOutAsGuest"
										@refreshtotals="refreshTotals"
										@updating-totals="setUpdatingTotals"
										@complete-transaction="completeTransaction"
										:use-async-checkout="asyncCheckoutActive"
										@opt-in="($event) => userOptedIn = $event"
									/>
								</div>

								<div v-else-if="!isLoggedIn && showLoginContinueButton">
									<!-- Guest checkout button shown when the uiexp.guest_checkout and
										feature.guest_checkout are enabled to users in the test group
										without a 'kvu' cookie which indicates if a user has logged
										into Kiva on current browser -->
									<kv-button
										v-if="eligibleForGuestCheckout && !guestCheckoutCTAExpActive"
										class="guest-checkout-button checkout-button
											tw-w-full md:tw-w-auto md:tw-mr-2 tw-mb-2 md:tw-mb-0"
										variant="secondary"
										id="guest-checkout-button"
										data-testid="guest-checkout-button"
										v-kv-track-event="[
											'basket',
											'click-guest-checkout-cta',
											'Checkout as guest'
										]"
										:state="checkoutButtonState"
										@click="guestCheckout"
									>
										Continue as guest
									</kv-button>

									<kv-button
										v-if="!guestCheckoutCTAExpActive"
										class="checkout-button tw-w-full md:tw-w-auto"
										id="login-to-continue-button"
										data-testid="login-to-continue-button"
										v-kv-track-event="['basket', 'click-register-cta', 'Continue']"
										:href="'/ui-login?autoPage=true&force=true&doneUrl=/checkout'"
										:state="checkoutButtonState"
									>
										Continue
									</kv-button>

									<kv-button
										v-if="eligibleForGuestCheckout && guestCheckoutCTAExpActive"
										class="checkout-button tw-w-full md:tw-w-auto"
										variant="secondary"
										id="create-account-continue-button"
										data-testid="create-account-continue-button"
										v-kv-track-event="['basket', 'click-register-cta', 'Create an account']"
										:href="'/ui-login?loginHint=signUp&force=true&doneUrl=/checkout'"
										:state="checkoutButtonState"
									>
										Create an account
									</kv-button>

									<kv-button
										v-if="eligibleForGuestCheckout && guestCheckoutCTAExpActive"
										class="checkout-button tw-w-full md:tw-w-auto"
										id="guest-checkout-exp-button"
										data-testid="guest-checkout-exp-button"
										v-kv-track-event="[
											'basket',
											'click-guest-checkout-cta',
											'Continue as guest'
										]"
										@click="guestCheckout"
										:state="checkoutButtonState"
									>
										Continue as guest
									</kv-button>
								</div>
								<div
									v-if="!isLoggedIn
										&& showLoginContinueButton
										&& eligibleForGuestCheckout
										&& guestCheckoutCTAExpActive"
									class="tw-text-right"
								>
									<span>Already have an account?</span>
									<a
										href="/ui-login?force=true&amp;doneUrl=%2Fcheckout"
										v-kv-track-event="['basket', 'click-sign—in-cta', 'Sign in here']"
										title="Sign in here"
										data-testid="sign-in-button"
									>Sign in here</a>
								</div>
							</div>
						</div>
					</template>

					<kv-loading-overlay
						v-if="updatingTotals"
						data-testid="updating-overlay"
						id="updating-overlay"
						class="updating-totals-overlay tw-z-overlay tw-bg-white"
					/>

					<ftds-disclaimer
						v-if="showFtdMessage"
						:ftd-credit-amount="ftdCreditAmount"
						:ftd-valid-date="ftdValidDate"
					/>
				</div>
			</div>
			<campaign-verification-form
				v-if="showVerification"
				:form-id="externalFormId"
				:ma-id="String(managedAccountId)"
				:pf-id="String(promoFundId)"
				:user-id="String(myId)"
				@verification-complete="verificationComplete"
				@campaign-verification-opt-out="handleVerificationOptOut"
			/>
			<verify-remove-promo-credit
				:visible="showVerifyRemovePromoCredit"
				:applied-promo-total="promoAmount"
				:promo-fund-display-name="campaignPartnerName"
				:active-credit-type="activeCreditType"
				@credit-removed="handleCreditRemoved"
				@promo-opt-out-lightbox-closed="handleCancelPromoOptOut"
			/>
			<campaign-join-team-form
				v-if="showTeamForm"
				:campaign-name="campaignPartnerName"
				:team-id="teamId"
				:promo-id="promoFundId"
				@team-process-complete="handleTeamJoinProcess"
			/>

			<div v-if="emptyBasket" class="empty-basket tw-relative tw-mx-auto" data-testid="empty-basket">
				<div class="checkout-header-empty tw-mb-4">
					<h1 class="tw-mb-2">
						Your basket is empty!
					</h1>
					<p class="tw-mb-2">
						But we'd love to help you change that! Please consider
						supporting one of the borrowers below, or
						<a
							href="/lend-by-category"
							data-testid="empty-basket-loans-link"
							v-kv-track-event="
								['basket', 'click-empty-basket-browse-all-loans', 'browse all loans']
							"
						>
							browse all loans
						</a>.
					</p>
				</div>

				<div
					class="empty-basket-loans tw-relative"
					data-testid="empty-basket-loans"
					style="min-height: 23rem;"
				>
					<empty-basket-carousel
						:enable-five-dollars-notes="enableFiveDollarsNotes"
						@updating-totals="setUpdatingTotals"
						@refreshtotals="refreshTotals"
					/>
					<kv-loading-overlay
						v-if="updatingTotals"
						data-testid="updating-overlay"
						id="updating-overlay"
						class="updating-totals-overlay tw-z-overlay"
						style="width: 100vw;"
					/>
				</div>
			</div>
		</kv-page-container>
	</www-page>
</template>

<script>
import { computed } from 'vue';
import { gql } from 'graphql-tag';
import _get from 'lodash/get';
import _filter from 'lodash/filter';
import numeral from 'numeral';
import { readBoolSetting } from '#src/util/settingsUtils';
import { isAdminRewardTipEligible } from '#src/util/promoCredit';
import { setDonationAmount } from '#src/util/basketUtils';
import { preFetchAll } from '#src/util/apolloPreFetch';
import syncDate from '#src/util/syncDate';
import { formatTransactionData, getTransactionAnalyticsData } from '#src/util/checkoutUtils';
import useLifecycleCapture from '#src/composables/useLifecycleCapture';
import {
	FB_CONTENT_CATEGORY_LOAN,
	META_EVENTS,
	trackFBAddToCart,
	trackMetaEvent,
} from '@kiva/kv-analytics';
import { getPromoFromBasket } from '#src/util/campaignUtils';
import { hasLendAfterGoalSetAttribution } from '#src/util/thanksPage/expressCheckoutUtils';
import WwwPage from '#src/components/WwwFrame/WwwPage';
import checkoutSettings from '#src/graphql/query/checkout/checkoutSettings.graphql';
import initializeCheckout from '#src/graphql/query/checkout/initializeCheckout.graphql';
import shopBasketUpdate from '#src/graphql/query/checkout/shopBasketUpdate.graphql';
import setupBasketForUserMutation from '#src/graphql/mutation/shopSetupBasketForUser.graphql';
import validatePreCheckoutMutation from '#src/graphql/mutation/shopValidatePreCheckout.graphql';
import validationErrorsFragment from '#src/graphql/fragments/checkoutValidationErrors.graphql';
import experimentVersionFragment from '#src/graphql/fragments/experimentVersion.graphql';
import updateLoanReservationTeam from '#src/graphql/mutation/updateLoanReservationTeam.graphql';
import checkoutUtils from '#src/plugins/checkout-utils-mixin';
import KivaCreditPayment from '#src/components/Checkout/KivaCreditPayment';
import OrderTotals from '#src/components/Checkout/OrderTotals';
import BasketItemsList from '#src/components/Checkout/BasketItemsList';
import BasketVerification from '#src/components/Checkout/BasketVerification';
import KivaCardRedemption from '#src/components/Checkout/KivaCardRedemption';
import KvLoadingOverlay from '#src/components/Kv/KvLoadingOverlay';
import CampaignVerificationForm from '#src/components/CorporateCampaign/CampaignVerificationForm';
import CampaignJoinTeamForm from '#src/components/CorporateCampaign/CampaignJoinTeamForm';
import CheckoutHolidayPromo from '#src/components/Checkout/CheckoutHolidayPromo';
import CheckoutDropInPaymentWrapper from '#src/components/Checkout/CheckoutDropInPaymentWrapper';
import EmptyBasketCarousel from '#src/components/Checkout/EmptyBasketCarousel';
import VerifyRemovePromoCredit from '#src/components/Checkout/VerifyRemovePromoCredit';
import UpsellModule from '#src/components/Checkout/UpsellModule';
import NewUsersCheckoutLayout from '#src/components/Checkout/NewUsersCheckoutLayout';
import NewUsersCheckoutChoice from '#src/components/Checkout/NewUsersCheckoutChoice';
import NewUsersSupportSummary from '#src/components/Checkout/NewUsersSupportSummary';
import updateLoanReservation from '#src/graphql/mutation/updateLoanReservation.graphql';
import * as Sentry from '@sentry/vue';
import _forEach from 'lodash/forEach';
import MatchedLoansLightbox from '#src/components/Checkout/MatchedLoansLightbox';
import { CUSTOM_TIP_DEFAULT_EXP_KEY } from '#src/components/Checkout/DonationNudge/DonationNudgeBoxes';
import {
	TIP_FROM_BALANCE_SEEDED_COOKIE,
	meetsTipFromBalanceTreatmentCriteria,
} from '#src/components/Checkout/KivaCreditTipToggle';
import updateKivaCreditDonationPreference from '#src/graphql/mutation/updateKivaCreditDonationPreference.graphql';
import experimentAssignmentQuery from '#src/graphql/query/experimentAssignment.graphql';
import fiveDollarsTest, { FIVE_DOLLARS_NOTES_EXP } from '#src/plugins/five-dollars-test-mixin';
import FtdsMessage from '#src/components/Checkout/FtdsMessage';
import FtdsDisclaimer from '#src/components/Checkout/FtdsDisclaimer';
import { removeLoansFromChallengeCookie } from '#src/util/teamChallengeUtils';
import {
	KvLoadingPlaceholder, KvPageContainer, KvButton, KvMaterialIcon, KvTextLink
} from '@kiva/kv-components';
import { fetchPostCheckoutAchievements } from '#src/util/myKivaUtils';
import postCheckoutAchievementsQuery from '#src/graphql/query/postCheckoutAchievements.graphql';
import getCheckoutAlmostFundedRecommendationQuery from '#src/graphql/query/checkout/getCheckoutAlmostFundedRecommendation.graphql'; // eslint-disable-line max-len
import { initializeExperiment } from '#src/util/experiment/experimentUtils';
import {
	NEW_USERS_CHECKOUT_EXP_KEY,
	NEW_USERS_CHECKOUT_EXP_EVENT_ACTION,
	NEW_USERS_CHECKOUT_EXP_INJECT_KEY,
	isNewUsersCheckoutEligible,
} from '#src/util/newUsersCheckoutExp';
import { mdiGiftOutline } from '@mdi/js';
import {
	clearPromoCreditBannerCookie,
	getPromoCreditBannerCookie,
	getKivaLendingCreditCookie,
	clearKivaLendingCreditCookie
} from '#src/util/promoCreditCookie';
import { FLSS_ORIGIN_CHECKOUT_UPSELL } from '#src/util/flssUtils';
import { runRecommendationsQuery } from '#src/util/loanSearch/dataUtils';
import logReadQueryError from '#src/util/logReadQueryError';

const ASYNC_CHECKOUT_EXP = 'async_checkout_rollout';
const CHECKOUT_LOGIN_CTA_EXP = 'checkout_login_cta';
const GUEST_CHECKOUT_CTA_EXP = 'guest_checkout_cta';
const DEPOSIT_REWARD_EXP_KEY = 'deposit_incentive_banner';
const BANDIT_UPSELL_EXP_KEY = 'checkout_bandit_upsell_v2_enable';
const KIVA_CREDIT_REPLACEMENT_EXP_KEY = 'checkout_kiva_credit_copy_replacement';
const CHECKOUT_TIP_COPY_EXP_KEY = 'checkout_tip_copy';
const TIP_PERCENTAGE = 0.2;

// Assigned during SSR so versions are available before hydration
const PREFETCH_EXPERIMENT_IDS = [
	DEPOSIT_REWARD_EXP_KEY,
	ASYNC_CHECKOUT_EXP,
	CHECKOUT_LOGIN_CTA_EXP,
	GUEST_CHECKOUT_CTA_EXP,
	FIVE_DOLLARS_NOTES_EXP,
	KIVA_CREDIT_REPLACEMENT_EXP_KEY,
	CUSTOM_TIP_DEFAULT_EXP_KEY,
	CHECKOUT_TIP_COPY_EXP_KEY,
	NEW_USERS_CHECKOUT_EXP_KEY,
	BANDIT_UPSELL_EXP_KEY,
];

// Query to gather user Teams
const myTeamsQuery = gql`query myTeamsQuery {
	my {
		id
		lender {
			id
			teams(limit: 100) {
				values {
					id
					name
				}
			}
		}
	}
}`;

const getLoans = basket => {
	const loansResponse = basket?.items?.values ?? [];
	const loans = loansResponse
		.filter(item => item.basketItemType === 'loan_reservation')
		.map(item => {
			return {
				...item.loan,
			};
		});

	return loans;
};

const getLoanIds = loans => (loans ?? []).map(l => l.id).filter(id => !!id);

export default {
	name: 'CheckoutPage',
	setup() {
		return useLifecycleCapture();
	},
	components: {
		WwwPage,
		NewUsersCheckoutLayout,
		NewUsersCheckoutChoice,
		NewUsersSupportSummary,
		KivaCreditPayment,
		KvButton,
		KvTextLink,
		OrderTotals,
		BasketItemsList,
		BasketVerification,
		KivaCardRedemption,
		KvPageContainer,
		KvLoadingOverlay,
		CampaignVerificationForm,
		CheckoutHolidayPromo,
		CheckoutDropInPaymentWrapper,
		EmptyBasketCarousel,
		VerifyRemovePromoCredit,
		UpsellModule,
		MatchedLoansLightbox,
		CampaignJoinTeamForm,
		KvLoadingPlaceholder,
		FtdsMessage,
		FtdsDisclaimer,
		KvMaterialIcon,
	},
	inject: ['apollo', 'cookieStore', 'kvAuth0'],
	provide() {
		return {
			// Computed so injecting descendants stay reactive to version reassignment
			customTipDefaultVersion: computed(() => this.customTipDefaultVersion),
			tipFromBalanceVersion: computed(() => this.tipFromBalanceVersion),
			tipToggleBasketState: computed(() => this.tipToggleBasketState),
			tipFromBalanceEligible: computed(() => this.showTipFromBalanceVariant),
			[NEW_USERS_CHECKOUT_EXP_INJECT_KEY]: computed(() => this.isNewUsersCheckoutVariant),
			compactItemTitles: true,
		};
	},
	mixins: [checkoutUtils, fiveDollarsTest],
	head: {
		title: 'Checkout'
	},
	data() {
		return {
			myBalance: null,
			myId: null,
			loans: [],
			donations: [],
			kivaCards: [],
			redemption_credits: [],
			hasFreeCredits: false,
			totals: {},
			updatingTotals: false,
			totalsRefreshFailed: false,
			showReg: true,
			showLogin: false,
			loginLoading: false,
			isHovered: false,
			preCheckoutStep: '',
			preValidationErrors: [],
			teams: [],
			holidayModeEnabled: false,
			currentTime: Date.now(),
			currentTimeInterval: null,
			loginButtonExperimentVersion: null,
			isGuestCheckoutEnabled: false,
			guestCheckoutCTAExpActive: false,
			checkingOutAsGuest: false,
			hasEverLoggedIn: false,
			promoData: {},
			verificationSubmitted: false,
			showVerification: false,
			showVerifyRemovePromoCredit: false,
			upsellLoan: {},
			showUpsellModule: true,
			showMatchedLoansLightbox: false,
			showTeamForm: false,
			teamJoinStatus: null,
			myTeams: [],
			continueButtonState: 'loading',
			challengeRedirectQueryParam: '',
			asyncCheckoutActive: false,
			lenderTotalLoans: 0,
			isFtdMessageEnable: false,
			ftdCreditAmount: '',
			ftdValidDate: '',
			// Deposit incentive experiment MP-72
			depositIncentiveAmountToLend: 0,
			depositIncentiveExperimentEnabled: false,
			userOptedIn: false,
			dropInPaymentReady: false,
			addedUpsellLoans: [],
			possibleAchievementProgress: [],
			lenderLoansIds: [],
			mdiGiftOutline,
			banditUpsellVersion: undefined,
			banditUpsellExposureTracked: false,
			newUsersCheckoutExposureTracked: false,
			isKivaCreditReplacementExpEnabled: false,
			enableAdminRewardTipFlag: false,
			stopHidingTip: false,
			customTipDefaultVersion: null,
			newUsersCheckoutVersion: null,
			newUsersCheckoutEligible: false,
			tipFromBalanceVersion: null,
			applyKivaCreditToDonation: null,
			basketId: null,
			lifetimeDeposits: null,
			resettingTipPreference: false,
			tipPreferenceResetFailed: false,
		};
	},
	apollo: {
		query: initializeCheckout,
		// using the prefetch function form allows us to act on data before the page loads
		preFetch(config, client) {
			return client.mutate({
				mutation: setupBasketForUserMutation
			}).then(() => {
				return client.query({ query: checkoutSettings, fetchPolicy: 'network-only' });
			}).then(({ data }) => {
				const lendingRewardOffered = _get(data, 'shop.lendingRewardOffered');
				// check for free credit, bonus credit or lending rewards and redirect if present
				// IMPORTANT: THIS IS DEPENDENT ON THE CheckoutBeta Experiment
				// TODO: remove once bonus credit functionality is added
				if (lendingRewardOffered) {
					// cancel the promise, returning a route for redirect
					return Promise.reject({
						path: '/basket',
						query: {
							kexpn: 'checkout_beta.minimal_checkout',
							kexpv: 'a'
						}
					});
				}
				return data;
			}).then(() => {
				return client.mutate({ mutation: validatePreCheckoutMutation });
			})
				.then(() => {
					return Promise.all([
						client.query({ query: initializeCheckout, fetchPolicy: 'network-only' }),
						...PREFETCH_EXPERIMENT_IDS.map(
							id => client.query({ query: experimentAssignmentQuery, variables: { id } })
						),
					]);
				})
				.then(response => {
					const basket = response[0]?.data?.shop?.basket ?? null;
					const loans = getLoans(basket);

					return fetchPostCheckoutAchievements(client, getLoanIds(loans));
				});
		},
		result({ data }) {
			// Checking if guest checkout feature is enabled in Admin settingsManager
			this.isGuestCheckoutEnabled = data?.general?.guestCheckoutEnabled?.value === 'true';
			// user data
			this.myBalance = _get(data, 'my.userAccount.balance');
			this.myId = _get(data, 'my.userAccount.id');
			this.teams = _get(data, 'my.lender.teams.values');
			// The field is nullable, and null must read as "no deposits" rather than "not loaded", or a
			// lender funded only by promo credit is never in the audience. Anything unparseable stays
			// null and reads as not loaded, which keeps an unknown depositor out
			this.lifetimeDeposits = numeral(_get(data, 'my.lendingStats.totalAmountDeposited') ?? 0).value();
			this.hasEverLoggedIn = _get(data, 'hasEverLoggedIn', false);
			this.lenderTotalLoans = data?.my?.loans?.totalCount ?? 0;
			this.newUsersCheckoutEligible = isNewUsersCheckoutEligible(data);
			// basket data
			this.totals = _get(data, 'shop.basket.totals') || {};
			this.loans = _filter(_get(data, 'shop.basket.items.values'), { __typename: 'LoanReservation' });
			this.donations = _filter(_get(data, 'shop.basket.items.values'), { __typename: 'Donation' });
			this.kivaCards = _filter(_get(data, 'shop.basket.items.values'), { __typename: 'KivaCard' });
			this.redemption_credits = _filter(
				_get(data, 'shop.basket.credits.values'),
				{ __typename: 'Credit', creditType: 'redemption_code' }
			);
			this.hasFreeCredits = _get(data, 'shop.basket.hasFreeCredits');
			this.applyKivaCreditToDonation = _get(data, 'shop.basket.applyKivaCreditToDonation') ?? null;
			this.basketId = _get(data, 'shop.basket.id') ?? null;
			this.lenderLoansIds = this.loans.filter(l => l?.loan?.userProperties?.lentTo).map(l => l.id);
			if (this.redemption_credits.length || this.hasFreeCredits !== false) {
				this.disableGuestCheckout();
			}

			// Enable FTDs message from settings
			this.isFtdMessageEnable = readBoolSetting(data, 'general.ftd_message_enable.value');
			this.ftdCreditAmount = data?.general?.ftd_message_amount?.value ?? '';
			this.ftdValidDate = data?.general?.ftd_message_valid_date?.value ?? '';

			// Enable admin reward tip flag from settings
			this.enableAdminRewardTipFlag = readBoolSetting(data, 'general.admin_reward_tip_flag.value');

			// Deposit incentive experiment MP-72
			this.depositIncentiveAmountToLend = numeral(data?.my?.depositIncentiveAmountToLend ?? 0).value();
		}
	},
	beforeRouteEnter(to, from, next) {
		// Ensure browser clock is correct before loading the page
		if (typeof window !== 'undefined') {
			syncDate().then(next).catch(next);
		} else {
			next();
		}
	},
	created() {
		// show guest account claim confirmation message
		if (this.myId && this.$route.query?.claimed === '1') {
			this.$showTipMsg('Account created');
		}

		// show any validation errors that occured during preFetch
		const shopMutationData = this.apollo.readFragment({
			id: 'ShopMutation',
			fragment: validationErrorsFragment,
		});
		const validationErrors = _get(shopMutationData, 'validatePreCheckout', []);
		this.showCheckoutError(validationErrors, true);

		// Fire error for empty shop state
		if (typeof window !== 'undefined' && !this.totals) {
			Sentry.withScope(scope => {
				scope.setTag('init_checkout', 'Missing baseline basket information');
				Sentry.captureMessage(`Missing baseline basket information; totals value is ${this.totals}.`);
			});
		}

		// TODO: Implement check against contentful setting
		// to signify if holiday mode is enabled

		// VUE-1725 Async Checkout Mutation Rollout
		const asyncCheckoutExp = this.apollo.readFragment({
			id: `Experiment:${ASYNC_CHECKOUT_EXP}`,
			fragment: experimentVersionFragment,
		}) || {};

		this.asyncCheckoutActive = asyncCheckoutExp?.version === 'b';
		if (asyncCheckoutExp?.version) {
			this.$kvTrackEvent(
				'Basket',
				'EXP-VUE-1725-Aug2023',
				this.asyncCheckoutExpVersion,
			);
		}

		// GROW-203 login/registration CTA experiment
		const loginButtonExperiment = this.apollo.readFragment({
			id: `Experiment:${CHECKOUT_LOGIN_CTA_EXP}`,
			fragment: experimentVersionFragment,
		}) || {};

		this.loginButtonExperimentVersion = loginButtonExperiment.version;
		if (this.loginButtonExperimentVersion && !this.emptyBasket) {
			this.$kvTrackEvent(
				'Basket',
				'EXP-GROW-203-Aug2020',
				this.loginButtonExperimentVersion,
			);
		}

		if (this.eligibleForGuestCheckout) {
			const guestCheckoutCTAExperiment = this.apollo.readFragment({
				id: `Experiment:${GUEST_CHECKOUT_CTA_EXP}`,
				fragment: experimentVersionFragment,
			}) || {};

			if (guestCheckoutCTAExperiment.version && guestCheckoutCTAExperiment.version !== 'unassigned') {
				this.guestCheckoutCTAExpActive = guestCheckoutCTAExperiment.version === 'shown';
				this.$kvTrackEvent(
					'Checkout',
					'EXP-GROW-614-May2021',
					guestCheckoutCTAExperiment.version === 'shown' ? 'b' : 'a'
				);
			}
		}
		const matchedLoansWithCredit = this.loans?.filter(loan => {
			const hasCredits = loan.creditsUsed?.length > 0;
			const isMatchedLoan = loan.loan?.matchingText;
			return hasCredits && isMatchedLoan;
		});
		this.matchedText = matchedLoansWithCredit[0]?.loan?.matchingText ?? '';

		this.initializeFiveDollarsNotes();

		// Deposit incentive experiment MP-72
		this.initializeDepositIncentiveExperiment();

		const response = this.apollo.readQuery({
			query: postCheckoutAchievementsQuery,
			variables: { loanIds: getLoanIds(this.loans) },
		});

		this.possibleAchievementProgress = response?.postCheckoutAchievements?.overallProgress ?? [];

		// If no bonus available and showPromoCreditPill cookie exists, remove promo credit pill
		if (typeof window !== 'undefined'
				&& this.totals?.bonusAvailableTotal <= 0 && getPromoCreditBannerCookie(this.cookieStore)) {
			clearPromoCreditBannerCookie(this.cookieStore);
		}

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			KIVA_CREDIT_REPLACEMENT_EXP_KEY,
			version => {
				this.isKivaCreditReplacementExpEnabled = version === 'b';
			},
			this.$kvTrackEvent,
			'EXP-MP-2577-Apr2026',
			'basket',
		);

		this.initializeCustomTipDefaultExperiment();
		this.initializeNewUsersCheckoutExperiment();
	},
	watch: {
		applyKivaCreditToDonation: 'resetTipPreferenceOutsideVariant',
		// A rebuilt payment form reports again once it can take a payment
		showNewUsersDropIn() {
			this.dropInPaymentReady = false;
		},
		async emptyBasket(newValue) {
			if (!newValue) {
				this.loadUpsell();
			}
			if (!newValue && this.stopHidingTip) {
				this.ensureTipDonationExists();
			}
		},
		// The variant flag can settle after the basket loads
		isNewUsersCheckoutVariant() {
			if (!this.emptyBasket) this.loadUpsell();
		},
		isUpsellShown(shown) {
			if (shown) this.trackBanditUpsellExposure();
		},
		// Fire once per page load, when both eligibility and version are known
		newUsersCheckoutExposureVersion(version) {
			if (!version || this.newUsersCheckoutExposureTracked) return;
			this.newUsersCheckoutExposureTracked = true;
			this.$kvTrackEvent('basket', NEW_USERS_CHECKOUT_EXP_EVENT_ACTION, version);
		},
	},
	async mounted() {
		// update current time every second for reactivity
		this.currentTimeInterval = setInterval(() => {
			this.currentTime = Date.now();
		}, 1000);

		this.$nextTick(() => {
			// fire tracking event when the page loads
			// - this event will be duplicated when the page reloads with a newly registered/logged in user
			const userStatus = this.isLoggedIn ? 'Logged-In' : 'Un-Authenticated';
			this.$kvTrackEvent('Checkout', 'EXP-Checkout-Loaded', userStatus);

			if (hasLendAfterGoalSetAttribution(this.cookieStore)) {
				this.$kvTrackEvent('basket', 'view', 'from-lend-after-goal-set');
			}
		});

		// cover ssr or spa page load
		if (this.isLoggedIn) {
			this.logBasketState();
		}

		// Capture the lifecycle stage while it still reflects the lender as they arrived.
		// The purchase this eventually reports on is what moves them out of an idle or
		// lapsed stage, so it cannot be read at checkout completion.
		if (this.myId) {
			this.startLifecycleCapture(this.apollo);
		}

		// show toast for specified scenario
		this.handleToast();
		this.getPromoInformationFromBasket();
	},
	computed: {
		isNewUsersCheckoutVariant() {
			return this.newUsersCheckoutEligible && this.newUsersCheckoutVersion === 'b';
		},
		newUsersCheckoutExposureVersion() {
			const version = this.newUsersCheckoutVersion;
			if (!this.newUsersCheckoutEligible || this.emptyBasket || (version !== 'a' && version !== 'b')) {
				return null;
			}
			return version;
		},
		isUpsellUnder100() {
			const loanAmount = this.upsellLoan?.loanAmount ?? 0;
			const fundedAmount = this.upsellLoan?.loanFundraisingInfo?.fundedAmount ?? 0;
			const reservedAmount = this.upsellLoan?.loanFundraisingInfo?.reservedAmount ?? 0;
			const amountLeft = loanAmount - fundedAmount - reservedAmount;
			return amountLeft < 100;
		},
		showIncentiveUpsell() {
			// only show the incentive upsell if the user has not reached the goal MP-72
			return !this.isNewUsersCheckoutVariant
				&& this.depositIncentiveExperimentEnabled
				&& this.depositIncentiveAmountToLend > parseFloat(this.totals.loanReservationTotal);
		},
		// The checkout buttons wait for the upsell fetch, which the variant never runs
		checkoutButtonState() {
			return this.isNewUsersCheckoutVariant ? 'active' : this.continueButtonState;
		},
		isBanditUpsellExpEnabled() {
			return this.banditUpsellVersion === 'b';
		},
		showUpsell() {
			if (this.isNewUsersCheckoutVariant) {
				return false;
			}
			// hide regular upsell if the incentive upsell is shown MP-72
			if (this.showIncentiveUpsell) {
				return false;
			}
			// show upsell module only once per session
			const upsellLoanAdded = this.cookieStore.get('upsell-loan-added') === 'true';
			// hide upsell for donation-only baskets
			const onlyDonations = this.loans.length === 0 && this.kivaCards.length === 0 && !this.emptyBasket;

			return !upsellLoanAdded && !onlyDonations;
		},
		isUpsellShown() {
			return !this.emptyBasket && this.showUpsell && this.showUpsellModule && !!this.upsellLoan?.name;
		},
		isLoggedIn() {
			if (this.checkingOutAsGuest) {
				return true;
			}
			if (this.myId !== null && this.myId !== undefined) {
				return true;
			}
			return false;
		},
		instantLendingLoanAdded() {
			return this.$route?.query?.instantLending === 'loan-added';
		},
		creditNeeded() {
			return this.totals.creditAmountNeeded || '0.00';
		},
		// Blocked while totals refresh, and after a failed refresh until a retry succeeds
		paymentBlocked() {
			return this.updatingTotals || this.totalsRefreshFailed;
		},
		showKivaCreditButton() {
			if (this.checkingOutAsGuest) {
				return false;
			}
			return parseFloat(this.creditNeeded) === 0;
		},
		showDropInPayment() {
			return !this.showKivaCreditButton && !this.pendingTipPreferenceReset;
		},
		// The variant's payment form sits in the support summary, with its order button in the footer
		showNewUsersDropIn() {
			return this.isLoggedIn && this.showDropInPayment;
		},
		showNewUsersPayment() {
			return this.showKivaCreditButton || this.showNewUsersDropIn;
		},
		// Left out while nothing can show, so the layout does not draw an empty footer
		showNewUsersFooter() {
			return this.totalsRefreshFailed || !this.isLoggedIn || this.showNewUsersPayment;
		},
		showKivaCardForm() {
			return this.checkingOutAsGuest === false && !this.instantLendingLoanAdded;
		},
		eligibleForGuestCheckout() {
			// Checking if guest checkout is enabled
			// and if Kiva has been logged into on user's current browser
			if (this.isGuestCheckoutEnabled
				&& !this.isLoggedIn
				&& !this.hasEverLoggedIn
			) {
				return true;
			}
			return false;
		},
		showLoginContinueButton() {
			if (!this.myId || !this.isLoggedIn) {
				return true;
			}
			return false;
		},
		emptyBasket() {
			if (this.loans.length === 0 && this.kivaCards.length === 0
				&& (!this.donations.length
				|| parseFloat(_get(this.donations, '[0].price')) === 0)) {
				return true;
			}
			return false;
		},
		derivedPromoFund() {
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
		campaignPartnerName() {
			return this.promoData?.promoFund?.displayName ?? null;
		},
		teamId() {
			return this.promoData?.promoGroup?.teamId ?? null;
		},
		externalFormId() {
			return this.promoData?.managedAccount?.formId ?? null;
		},
		managedAccountId() {
			return this.promoData?.managedAccount?.id ?? null;
		},
		promoFundId() {
			return this.promoData?.promoFund?.id ?? null;
		},
		verificationRequired() {
			if (this.promoData?.managedAccount?.isEmployee && this.promoData?.managedAccount?.formId) {
				return true;
			}
			return false;
		},
		activeCreditType() {
			return this.promoData?.promoGroup?.type ?? null;
		},
		promoAmount() {
			return this.promoData?.promoFund?.promoPrice ?? null;
		},
		loanIdsInBasket() {
			return this.loans.map(loan => loan.id);
		},
		showFtdMessage() {
			return !this.lenderTotalLoans && this.ftdCreditAmount && this.ftdValidDate;
		},
		showPromoCreditPill() {
			// For logged-out users, show pill if they have lending credit from cookie
			if (!this.isLoggedIn) {
				const kivaLendingCredit = getKivaLendingCreditCookie(this.cookieStore);
				return kivaLendingCredit > 0;
			}
			// For logged-in users, check both banner cookie and totals
			const showPromoCreditPill = getPromoCreditBannerCookie(this.cookieStore) || false;
			return showPromoCreditPill && this.totals?.bonusAvailableTotal > 0;
		},
		bonusAvailableTotal() {
			// Formatted bonus amount displayed only in the promo credit pill
			// For logged-out users, use lending credit from cookie
			// For logged-in users, use bonus available from server totals
			const amount = !this.isLoggedIn
				? getKivaLendingCreditCookie(this.cookieStore)
				: this.totals?.bonusAvailableTotal;
			return numeral(amount).format('$0,0');
		},
		hasGivingFundDonation() {
			return this.donations.some(donation => !!donation.metadata?.campaignId);
		},
		tipToggleBasketState() {
			// What the tip toggle needs, so it does not run its own copy of the checkout query
			const tip = this.donations.find(donation => !donation.metadata?.campaignId);
			const tipAmount = numeral(tip?.price).value() ?? 0;
			return {
				myId: this.myId,
				balance: numeral(this.myBalance).value() ?? 0,
				hasLoans: this.loans.length > 0,
				tipAmount,
				basketId: this.basketId,
				applyKivaCreditToDonation: this.applyKivaCreditToDonation,
				// Everything the balance has to pay for before the tip, campaign donations included
				nonTipTotal: (numeral(this.totals.itemTotal).value() ?? 0) - tipAmount,
				onTeam: this.teams?.length > 0,
				lifetimeDeposits: this.lifetimeDeposits,
			};
		},
		pendingTipPreferenceReset() {
			// True while the basket is about to be reset, so the payment form waits for the new
			// amount due instead of building against one we are replacing.
			// Resets any basket left opted out, since there is no toggle to undo it.
			// Stops after a failed attempt, so a lender is never left unable to pay.
			return this.resettingTipPreference
				|| (!this.tipPreferenceResetFailed
					&& this.tipFromBalanceVersion !== 'b'
					&& this.applyKivaCreditToDonation === false);
		},
		showTipFromBalanceVariant() {
			// Dormant while the toggle experiment is not assigned.
			// Ignores the tip amount on purpose: a lender who zeroes the tip loses the switch but
			// keeps the copy and layout, instead of watching the page flip back to the control
			// mid-checkout. Exposure still requires a tip, through the toggle's own criteria
			return this.tipFromBalanceVersion === 'b'
				&& meetsTipFromBalanceTreatmentCriteria(this.tipToggleBasketState);
		},
		isKivaCreditText() {
			return this.isKivaCreditReplacementExpEnabled ? 'Account balance' : 'Kiva Credit';
		},
	},
	methods: {
		openMatchedLoansLightbox() {
			this.$kvTrackEvent('Basket', 'click-must-deposit-message-cta', 'Learn more');
			this.showMatchedLoansLightbox = true;
		},
		closeMatchedLoansLightbox() {
			this.$kvTrackEvent('Basket', 'close-must-deposit-message', 'Dismiss');
			this.showMatchedLoansLightbox = false;
		},
		closeUpsellModule(amountLeft) {
			this.$kvTrackEvent(
				'Basket',
				'click-checkout-close-upsell',
				'Close',
				this.upsellLoan?.id,
				amountLeft
			);
			this.showUpsellModule = false;
		},
		guestCheckout() {
			this.checkingOutAsGuest = true;
			if (this.isNewUsersCheckoutVariant) {
				// The guest form opens in the panel, which can be off screen on small devices
				this.$nextTick(() => this.$refs.newUsersDropIn?.focusEmail());
			}
		},
		disableGuestCheckout() {
			this.checkingOutAsGuest = false;
			this.isGuestCheckoutEnabled = false;
		},
		doPopupLogin() {
			if (this.kvAuth0.enabled) {
				this.updatingTotals = true;
				// we need to force show the login popup if not actively logged in
				const authorizeOptions = {};
				if (!this.isLoggedIn) {
					authorizeOptions.prompt = 'login';
				}

				this.kvAuth0.popupLogin(authorizeOptions).then(result => {
					// Only refetch data if login was successful
					if (result) {
						// we should operate here but it get's overwritten by the prefetch
						// this.setAuthStatus(_get(result, 'idTokenPayload'));

						// Refetch the queries for all the components in this route. All the components that use
						// the default options for the apollo plugin or that setup their own query observer will update
						const { matched } = this.$route;
						// When this is initially called the graphql doesn't have the auth token
						// This has the unfortunate side affect of resetting the recently set userId from the login
						return preFetchAll(matched, this.apollo, {
							route: this.$route,
							kvAuth0: this.kvAuth0,
						}).catch(error => {
							if (error.path) {
								this.$router.push(error);
							}
						});
					}
					return false;
				})
					.then(() => {
						// update after the re-prefetch process
						this.setAuthStatus(_get(this.kvAuth0, 'user'));
						return true;
					})
					.finally(() => {
						this.updatingTotals = false;
					});
			}
		},
		setAuthStatus(userState) {
			if (typeof userState !== 'undefined' && userState !== null) {
				this.lastActiveLogin = userState['https://www.kiva.org/last_login'];
				this.myId = userState['https://www.kiva.org/kiva_id'];
			}
			// covers popup login
			this.logBasketState();
		},
		/* Validate the Entire Basket on mounted */
		validatePreCheckout() {
			this.setUpdatingTotals(true);
			this.validateBasket()
				.then(validationStatus => {
					if (validationStatus !== true) {
						// validation failed
						this.showCheckoutError(validationStatus);
						this.refreshTotals();
					}
					this.setUpdatingTotals(false);
				}).catch(errorResponse => {
					this.setUpdatingTotals(false);
					console.error(errorResponse);
				});
		},
		refreshTotals(refreshEvent) {
			this.totalsRefreshFailed = false;
			this.setUpdatingTotals(true);

			this.apollo.query({
				query: shopBasketUpdate,
				fetchPolicy: 'network-only',
			}).then(({ data }) => {
				// when updating basket state, check for free credits and remove guest checkout option
				const hasFreeCredits = _get(data, 'shop.basket.hasFreeCredits');
				if (hasFreeCredits && refreshEvent === 'kiva-card-applied') {
					this.disableGuestCheckout();
				}
				if (this.stopHidingTip) {
					const items = _get(data, 'shop.basket.items.values');
					if (items) {
						this.donations = _filter(items, { __typename: 'Donation' });
					}
				}
				// The drop-in picks up the new amount on the same flush as the cache write, so no extra delay is needed
				this.setUpdatingTotals(false);
			}).catch(response => {
				console.error(`failed to update totals: ${response}`);
				// The figures on screen may be stale: keep payment blocked and let the lender retry
				this.totalsRefreshFailed = true;
				this.setUpdatingTotals(false);
			});
		},
		completeTransaction(payload) {
			const transactionId = typeof payload === 'object' ? payload.transactionId : payload;
			// compile transaction data
			const transactionData = formatTransactionData(
				numeral(transactionId).value(),
				this.loans,
				this.kivaCards,
				this.donations,
				this.totals
			);

			// Fire the transaction event and hand off to the thanks page. Wrapped so a failed
			// FTD lookup can't swallow the Purchase event or the redirect.
			const finalizeTransaction = () => {
				this.$kvTrackTransaction(transactionData);

				// Guest checkout collects the email preference up front, but the sign-up only
				// exists once the transaction that carries it has gone through.
				if (this.checkingOutAsGuest && this.userOptedIn) {
					trackMetaEvent(META_EVENTS.EMAIL_SIGN_UP);
				}

				let checkoutAdditionalQueryParams = this.challengeRedirectQueryParam;
				if (this.checkingOutAsGuest) {
					checkoutAdditionalQueryParams += `&optedIn=${this.userOptedIn}`;
				}
				if (payload?.username) {
					checkoutAdditionalQueryParams += `&username=${encodeURIComponent(payload.username)}`;
				}

				// redirect to thanks
				window.setTimeout(
					() => {
						this.redirectToThanks(transactionId, checkoutAdditionalQueryParams);
					},
					800
				);
			};

			const trackingComplete = getTransactionAnalyticsData(this.apollo, this.lifecycleDataPromise, {
				cookieStore: this.cookieStore,
				depositTotal: transactionData.depositTotal,
			})
				.then(analyticsData => {
					Object.assign(transactionData, analyticsData);
				})
				.catch(() => {})
				.then(finalizeTransaction);

			removeLoansFromChallengeCookie(this.cookieStore, this.loanIdsInBasket);

			// Clear the lending credit cookie if any bonus/promo credit was used in checkout
			// This prevents the promo credit banner from showing after credits are used
			const bonusUsed = numeral(this.totals?.bonusAppliedTotal).value() > 0;
			if (bonusUsed) {
				clearKivaLendingCreditCookie(this.cookieStore);
			}

			return trackingComplete;
		},
		setUpdatingTotals(state) {
			this.updatingTotals = state;
		},
		resetTipPreferenceOutsideVariant() {
			// Outside the variant there is no toggle, so a basket left opted out would keep charging
			// for the tip with no way to undo it
			if (typeof window === 'undefined' || this.resettingTipPreference) return;
			if (!this.pendingTipPreferenceReset) return;

			this.resettingTipPreference = true;
			this.apollo.mutate({
				mutation: updateKivaCreditDonationPreference,
				variables: { applyKivaCreditToDonation: true },
			}).then(() => {
				// Let the variant default the basket off again if the lender ends up back in it
				this.cookieStore.remove(TIP_FROM_BALANCE_SEEDED_COOKIE, { path: '/' });
				this.refreshTotals();
			}).catch(error => {
				// Let the lender pay rather than retry in place. The flag is gone on the next page
				// load, so the reset runs again on their next visit to checkout
				this.tipPreferenceResetFailed = true;
				logReadQueryError(error, 'CheckoutPage resetTipPreferenceOutsideVariant');
			}).finally(() => {
				this.resettingTipPreference = false;
			});
		},
		logBasketState() {
			const creditNeededInt = numeral(this.creditNeeded).value();
			this.$kvTrackEvent(
				'Checkout',
				'Payment Required',
				creditNeededInt > 0 || false,
				creditNeededInt * 100,
				creditNeededInt * 100
			);
		},
		handleToast() {
			// Handle incoming Instant Donation status
			const instantDonationStatus = this.$route?.query?.instantDonation ?? null;
			if (instantDonationStatus === 'insufficient-funds' || instantDonationStatus === 'donation-failed') {
				const instantDonationFailed = `Heads up! You don't have enough ${this.isKivaCreditText} in your account.
					Hit "Continue" to login to check your ${this.isKivaCreditText} balance and adjust your donation
					amount accordingly.`;
				const toastTimeout = setTimeout(() => {
					this.$showTipMsg(instantDonationFailed, 'warning', true);
					clearTimeout(toastTimeout);
				}, 1000);
			}
		},
		getPromoInformationFromBasket() {
			getPromoFromBasket(this.derivedPromoFund?.id, this.apollo).then(({ data }) => {
				this.promoData = data?.shop?.promoCampaign;

				const adminRewardTipEligible = isAdminRewardTipEligible(this.promoData, this.enableAdminRewardTipFlag);
				// If user is eligible for admin reward tip, stop hiding the tip for them
				if (adminRewardTipEligible) {
					this.stopHidingTip = true;
					this.ensureTipDonationExists();
				}

				this.$nextTick(() => {
					if (
						this.isLoggedIn
						&& this.verificationRequired
						&& this.externalFormId
						&& !this.verificationSubmitted
						&& this.loans.length
					) {
						this.showVerification = true;
					} else {
						this.handleTeamForm();
					}
				});
			});
		},
		getLoansByAmountLeft() {
			return runRecommendationsQuery(
				this.apollo,
				{
					sortBy: 'amountLeft',
					limit: 20,
					origin: FLSS_ORIGIN_CHECKOUT_UPSELL,
				}
			);
		},
		getLoansByAmountLeftRange(start, end) {
			return runRecommendationsQuery(
				this.apollo,
				{
					filterObject: {
						amountLeft: {
							range: {
								gte: start,
								lte: end,
							}
						},
					},
					sortBy: 'amountLeft',
					limit: 20,
					origin: FLSS_ORIGIN_CHECKOUT_UPSELL,
				},
			);
		},
		loadUpsell() {
			if (this.isNewUsersCheckoutVariant || this.upsellLoan?.id) return;
			this.initializeBanditUpsellExperiment();
			this.getUpsellModuleData();
		},
		getUpsellModuleData(loanId = 0) {
			this.addedUpsellLoans.push(loanId);

			if (this.isBanditUpsellExpEnabled) {
				// Money fields are formatted strings (numeral parses them); balance is nullable when logged out
				const balance = this.myBalance == null ? null : numeral(this.myBalance).value();
				const basketAmount = numeral(this.totals?.itemTotal).value();
				this.apollo.query({
					query: getCheckoutAlmostFundedRecommendationQuery,
					variables: {
						loginId: this.myId,
						balance,
						basketAmount,
					},
				}).then(({ data }) => {
					const recommendation = data?.getCheckoutAlmostFundedRecommendation;
					const ranges = recommendation?.recommendedRanges ?? [];
					const modelVersion = recommendation?.modelVersion;
					const promiseArray = ranges.map(range => this.getLoansByAmountLeftRange(range.start, range.end));
					// Adding general query as fallback in case the ranges don't return any loans
					promiseArray.push(this.getLoansByAmountLeft());

					Promise.all(promiseArray).then(result => {
						this.continueButtonState = 'active';
						const loansArray = result || [];
						const loansIndex = loansArray.findIndex(a => (a.loans || []).length > 0 && a.loans.filter(loan => !this.addedUpsellLoans.includes(loan.id)).length > 0); // eslint-disable-line max-len
						const loans = loansArray[loansIndex]?.loans || [];
						this.upsellLoan = loans.filter(loan => !this.addedUpsellLoans.includes(loan.id))[0] || {};

						const arrayLength = loansArray.length;
						if (loansIndex >= 0 && loansIndex !== arrayLength - 1) {
							this.trackUpsellRecommendation({
								balance,
								basketTotal: basketAmount,
								modelVersion,
								// send only { start, end }; Apollo attaches __typename to each range
								recommendedRanges: ranges.map(({ start, end }) => ({ start, end })),
							});
						}
					});
				}).catch(e => {
					this.continueButtonState = 'active';
					logReadQueryError(e, 'getCheckoutAlmostFundedRecommendationQuery');
				});
			} else {
				this.getLoansByAmountLeft()
					.then(result => {
						this.continueButtonState = 'active';
						const loans = result?.loans || [];
						this.upsellLoan = loans.filter(loan => !this.addedUpsellLoans.includes(loan.id))[0] || {};
					});
			}
		},
		trackUpsellRecommendation({
			balance, basketTotal, modelVersion, recommendedRanges
		}) {
			// eslint-disable-next-line max-len
			const schema = 'https://raw.githubusercontent.com/kiva/snowplow/master/conf/snowplow_checkout_upsell_recommendation_event_schema_1_0_0.json#';
			this.$kvTrackSelfDescribingEvent({
				schema,
				data: {
					balance,
					basketTotal,
					modelVersion,
					recommendedRanges,
				},
			});
		},
		verificationComplete() {
			this.verificationSubmitted = true;
			this.handleTeamForm();
		},
		handleVerificationOptOut() {
			this.showVerification = false;
			this.showVerifyRemovePromoCredit = true;
		},
		handleCancelPromoOptOut() {
			this.showVerifyRemovePromoCredit = false;
			if (
				this.isLoggedIn
				&& this.verificationRequired
				&& this.externalFormId
				&& !this.verificationSumbitted
				&& this.loans.length
			) {
				this.showVerification = true;
			}
		},
		handleCreditRemoved() {
			this.showVerification = false;
			this.$router.push(this.$route.path); // remove promo query param from url
			this.refreshTotals();
			this.verificationComplete();
		},
		addToBasket(loanId, amountLeft) { // add to basket for upsell module
			this.setUpdatingTotals(true);
			this.apollo.mutate({
				mutation: updateLoanReservation,
				variables: {
					loanId,
					price: numeral(amountLeft).format('0.00'),
				},
			}).then(({ errors }) => {
				if (errors) {
					// Handle errors from adding to basket
					_forEach(errors, error => {
						// Case if upsell loan gets reserved while user is in basket
						if (error.extensions?.code === 'no_shares_added_regular_xb') {
							this.$kvTrackEvent(
								'Basket',
								'click-checkout-upsell-reserved',
								'ATC reserved loan attempted',
								loanId
							);
							// eslint-disable-next-line max-len
							this.$showTipMsg('Looks like that loan was reserved by someone else! Try this one instead.', 'info');
							this.getUpsellModuleData(loanId);
							this.refreshTotals();
						} else {
							this.$showTipMsg(error.message, 'error');
							try {
								this.$kvTrackEvent(
									'Lending',
									'Add-to-Basket',
									`Failed: ${error.message.substring(0, 40)}...`
								);
								Sentry.captureMessage(`Add to Basket: ${error.message}`);
								if (error?.extensions?.code === 'not_all_shared_added') {
									this.getUpsellModuleData(loanId);
								}
								this.refreshTotals();
							} catch (e) {
							// no-op
							}
						}
					});
				} else {
					// If no errors, update the basket + loan info
					this.cookieStore.set('upsell-loan-added', true);
					this.$kvTrackEvent(
						'Basket',
						'click-checkout-upsell',
						'Add loan to basket',
						loanId,
						amountLeft
					);
					this.showUpsellModule = false;
					this.refreshTotals();
					// Track facebook add to basket
					trackFBAddToCart(FB_CONTENT_CATEGORY_LOAN, amountLeft);
				}
			}).catch(error => {
				this.$showTipMsg('Failed to add loan. Please try again.', 'error');
				this.$kvTrackEvent('Lending', 'Add-to-Basket', 'Failed to add loan. Please try again.');
				Sentry.captureException(error);
			});
		},
		handleTeamJoinProcess(payload) {
			this.teamJoinStatus = payload.join;
			this.$kvTrackEvent(
				'ManagedLendingCampaign',
				'modal-join-team-process',
				`${this.teamJoinStatus} team`
			);
			this.fetchMyTeams();
		},
		fetchMyTeams() {
			this.apollo.query({
				fetchPolicy: 'network-only',
				query: myTeamsQuery
			}).then(({ data }) => {
				this.myTeams = data.my?.lender?.teams?.values ?? [];
				if (this.teamJoinStatus !== 'declined') {
					this.addTeamToLoans();
				}
			});
		},
		addTeamToLoans() {
			if (this.loans.length && this.teamId) {
				const loans = [];
				// TODO Collect these promises and refresh basket once complete
				this.loans.forEach((loan, index) => {
					loans[index] = this.apollo.mutate({
						mutation: updateLoanReservationTeam,
						variables: {
							teamId: this.teamId,
							loanId: loan.id
						}
					});
				});
			}
		},
		handleTeamForm() {
			if (
				this.loans.length
				&& this.isLoggedIn
				&& this.teamId
				&& !this.teamJoinStatus
			) {
				// check for team join optionality
				this.showTeamForm = true;
			}
		},
		initializeDepositIncentiveExperiment() {
			// Deposit incentive experiment MP-72
			const depositIncentiveExp = this.apollo.readFragment({
				id: `Experiment:${DEPOSIT_REWARD_EXP_KEY}`,
				fragment: experimentVersionFragment,
			}) || {};

			if (depositIncentiveExp.version) {
				this.$kvTrackEvent(
					'basket',
					'EXP-MP-500-Jul2024',
					depositIncentiveExp.version
				);
			}

			this.depositIncentiveExperimentEnabled = depositIncentiveExp.version === 'b';
		},
		calculateProgressAchievement(removedLoanId) {
			const loanIds = this.loanIdsInBasket.filter(loanId => loanId !== removedLoanId);
			if (loanIds.length) {
				this.apollo.query({
					query: postCheckoutAchievementsQuery,
					variables: { loanIds },
				}).then(({ data }) => {
					this.possibleAchievementProgress = data?.postCheckoutAchievements?.overallProgress ?? [];
				});
			}
		},
		initializeBanditUpsellExperiment() {
			initializeExperiment(
				this.cookieStore,
				this.apollo,
				this.$route,
				BANDIT_UPSELL_EXP_KEY,
				version => {
					this.banditUpsellVersion = version;
				},
			);
		},
		// Fire once per page load, when the upsell loan is shown
		trackBanditUpsellExposure() {
			if (this.banditUpsellExposureTracked || !this.isUpsellShown) return;
			const version = this.banditUpsellVersion;
			// Skip users outside the experiment
			if (version !== 'a' && version !== 'b') return;
			this.banditUpsellExposureTracked = true;
			this.$kvTrackEvent('event-tracking', 'EXP-MP-3341-Oct2026', version);
		},
		ensureTipDonationExists() {
			if (this.emptyBasket) return;
			const loanTotal = numeral(this.totals?.loanReservationTotal).value() ?? 0;
			const kivaCardTotal = numeral(this.totals?.kivaCardTotal).value() ?? 0;
			const donationAmount = Math.round((loanTotal + kivaCardTotal) * TIP_PERCENTAGE * 100) / 100;
			const existingTip = this.donations.find(d => d.isTip);
			if (existingTip) {
				const existingPrice = numeral(existingTip.price).value() ?? 0;
				if (existingPrice !== 0 || existingPrice === donationAmount) return;
			}
			this.setUpdatingTotals(true);
			setDonationAmount({ apollo: this.apollo, donationAmount })
				.then(result => {
					if (!result?.data?.shop?.updateDonation) {
						this.setUpdatingTotals(false);
						return;
					}
					this.refreshTotals();
				})
				.catch(error => {
					this.setUpdatingTotals(false);
					logReadQueryError(error, 'CheckoutPage ensureTipDonationExists');
				});
		},
		initializeNewUsersCheckoutExperiment() {
			// Assignment only; exposure is tracked for eligible visitors
			initializeExperiment(
				this.cookieStore,
				this.apollo,
				this.$route,
				NEW_USERS_CHECKOUT_EXP_KEY,
				version => {
					this.newUsersCheckoutVersion = version ?? null;
				},
			);
		},
		initializeCustomTipDefaultExperiment() {
			// Assignment only; exposure is tracked separately when the tip modal is viewed
			initializeExperiment(
				this.cookieStore,
				this.apollo,
				this.$route,
				CUSTOM_TIP_DEFAULT_EXP_KEY,
				version => {
					this.customTipDefaultVersion = version ?? null;
				},
			);
		},
	},
	unmounted() {
		clearInterval(this.currentTimeInterval);
	},
};
</script>

<style lang="scss">
@use '#src/assets/scss/settings' as *;

/* The banner is ~128px on desktop; mobile keeps the taller reservation below */
.upsell-container,
.upsell-container > .loading-placeholder {
	@apply tw-min-h-16;
}

@media screen and (width <= 733px) {
	.upsell-container,
	.upsell-container > .loading-placeholder {
		min-height: 300px;
	}
}

#checkout-slim {
	// loading overlay overrides
	#loading-overlay,
	#updating-overlay {
		background-color: rgb(255 255 255 / 70%);
	}
}
</style>
