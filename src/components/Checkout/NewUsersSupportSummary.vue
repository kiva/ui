<template>
	<div class="tw-flex tw-flex-col tw-gap-2">
		<div v-if="showKivaCardForm" class="tw-pb-2 tw-border-b tw-border-tertiary">
			<kiva-card-redemption
				in-summary
				:credits="credits"
				:totals="totals"
				@refreshtotals="emit('refreshtotals', $event)"
				@updating-totals="emit('updating-totals', $event)"
			/>
		</div>

		<div class="tw-flex tw-flex-col tw-gap-2">
			<div v-if="hasLoans" class="tw-flex tw-justify-between tw-gap-1" data-testid="support-summary-loan">
				<span class="tw-font-medium">Loan amount</span>
				<span>{{ loanAmount }}</span>
			</div>

			<div
				v-if="promotion"
				class="tw-flex tw-flex-wrap tw-justify-between tw-gap-x-1 tw-text-action"
				data-testid="support-summary-promotion"
			>
				<span id="support-summary-promo-name" class="tw-flex-1 tw-font-medium">{{ promotion.label }}</span>
				<span>-{{ promotion.amount }}</span>
				<button
					class="tw-basis-full tw-text-left tw-text-small tw-text-tertiary tw-underline"
					@click="promoOptOutVisible = true"
					data-testid="support-summary-remove-promotion"
				>
					Remove
				</button>
				<kv-tooltip
					v-if="promoFund?.displayDescription"
					controller="support-summary-promo-name"
					data-testid="support-summary-promotion-tooltip"
				>
					{{ promoFund.displayDescription }}
				</kv-tooltip>
			</div>

			<div
				v-if="kivaCardPurchaseAmount"
				class="tw-flex tw-justify-between tw-gap-1"
				data-testid="support-summary-kiva-card-purchase"
			>
				<span class="tw-font-medium">Kiva gift card</span>
				<span>{{ kivaCardPurchaseAmount }}</span>
			</div>

			<div
				v-if="kivaCreditApplied"
				class="tw-flex tw-justify-between tw-items-center tw-gap-1"
				data-testid="support-summary-kiva-credit"
			>
				<span class="tw-font-medium">{{ kivaCreditLabel }}</span>
				<span class="tw-flex tw-items-center tw-gap-1">
					-{{ kivaCreditApplied }}
					<button
						class="tw-text-small tw-text-tertiary tw-underline"
						@click="removeKivaCredit"
						data-testid="support-summary-remove-kiva-credit"
					>
						Remove
					</button>
				</span>
			</div>
			<div
				v-else-if="kivaCreditToReapply"
				class="tw-flex tw-justify-between tw-items-center tw-gap-1 tw-text-tertiary"
				data-testid="support-summary-kiva-credit"
			>
				<del class="tw-font-medium">{{ kivaCreditLabel }}</del>
				<span class="tw-flex tw-items-center tw-gap-1">
					<del>-{{ kivaCreditToReapply }}</del>
					<button
						class="tw-text-small tw-text-link tw-font-medium"
						@click="applyKivaCredit"
						data-testid="support-summary-apply-kiva-credit"
					>
						Apply
					</button>
				</span>
			</div>

			<div class="tw-flex tw-justify-between tw-gap-1" data-testid="support-summary-donation">
				<span class="tw-font-medium">
					{{ givingFundDonation ? 'Donation to a giving fund' : 'Donation to Kiva' }}
				</span>
				<span>{{ donationAmount }}</span>
			</div>

			<div
				v-if="kivaCardAmount"
				class="tw-flex tw-justify-between tw-gap-1 tw-text-action"
				data-testid="support-summary-kiva-card"
			>
				<span class="tw-font-medium">Kiva Card</span>
				<span>-{{ kivaCardAmount }}</span>
			</div>
		</div>

		<!-- The footnote sits closer to the total than the summary's other rows -->
		<div class="tw-flex tw-flex-col tw-gap-1 lg:tw-gap-0.5">
			<div
				class="tw-flex tw-justify-between tw-gap-1 tw-pt-3 tw-pb-1 lg:tw-pt-2.5 lg:tw-pb-0.5
					tw-border-t tw-border-tertiary tw-font-medium"
				data-testid="support-summary-total"
			>
				<span>Total</span>
				<span>{{ formattedTotal }}</span>
			</div>

			<p
				v-if="promotion?.creditType === 'universal_code'"
				class="tw-text-small tw-text-secondary"
				data-testid="support-summary-upc-disclaimer"
			>
				*Remember to use all your {{ promoFund?.displayName }} credits in one transaction.
				You cannot use the remaining credits later.
			</p>
		</div>

		<verify-remove-promo-credit
			v-if="promotion"
			:visible="promoOptOutVisible"
			:applied-promo-total="promotion.amount"
			:promo-fund-display-name="promoFund?.displayName"
			:active-credit-type="promotion.creditType"
			@credit-removed="handlePromotionRemoved"
			@updating-totals="emit('updating-totals', $event)"
			@promo-opt-out-lightbox-closed="promoOptOutVisible = false"
		/>
	</div>
</template>

<script setup>
import { inject, ref } from 'vue';
import { useRouter } from 'vue-router';
import { KvTooltip } from '@kiva/kv-components';
import KivaCardRedemption from '#src/components/Checkout/KivaCardRedemption';
import VerifyRemovePromoCredit from '#src/components/Checkout/VerifyRemovePromoCredit';
import useNewUsersCheckout from '#src/composables/useNewUsersCheckout';
import addCreditByType from '#src/graphql/mutation/shopAddCreditByType.graphql';
import showVerificationLightbox from '#src/graphql/mutation/checkout/showVerificationLightbox.graphql';
import { removeCredit } from '#src/util/checkoutUtils';
import logFormatter from '#src/util/logFormatter';

const props = defineProps({
	totals: {
		type: Object,
		default: () => ({}),
	},
	// Kiva Cards applied to the basket
	credits: {
		type: Array,
		default: () => [],
	},
	// False once the user checks out as a guest, who cannot redeem a Kiva Card
	showKivaCardForm: {
		type: Boolean,
		default: true,
	},
	applyKivaCreditToDonation: {
		type: Boolean,
		default: undefined,
	},
	kivaCreditLabel: {
		type: String,
		default: 'Kiva Credit',
	},
	// The promo fund behind a sponsored credit, which names it
	promoFund: {
		type: Object,
		default: null,
	},
	givingFundDonation: {
		type: Boolean,
		default: false,
	},
});

const emit = defineEmits(['refreshtotals', 'updating-totals']);

const apollo = inject('apollo');
const router = useRouter();
const $kvTrackEvent = inject('$kvTrackEvent');

const {
	loanAmount,
	donationAmount,
	kivaCardPurchaseAmount,
	kivaCardAmount,
	kivaCreditApplied,
	kivaCreditToReapply,
	formattedTotal,
	hasLoans,
	promotion,
} = useNewUsersCheckout(() => props.totals, () => props.applyKivaCreditToDonation, () => props.promoFund);

const promoOptOutVisible = ref(false);

// The promo link that applied the credit would apply it again on reload
const handlePromotionRemoved = () => {
	emit('refreshtotals');
	router.push(router.currentRoute.value.path);
};

// Sent on load with the same values as the order totals they replace, so both versions report alike
const trackBasketInfoEvents = () => {
	const creditApplied = !(parseFloat(props.totals.kivaCreditToReapply) > 0);
	const creditValue = 100 * (creditApplied ? props.totals.kivaCreditAppliedTotal : props.totals.creditAvailableTotal);
	$kvTrackEvent('basket', 'show', 'kiva-credit', creditApplied ? 'applied' : 'not-applied', creditValue);
	$kvTrackEvent('basket', 'show', 'basket-size', null, props.totals.itemTotal * 100);
};

trackBasketInfoEvents();

// On success the page's totals refresh clears the updating state
const applyKivaCredit = async () => {
	emit('updating-totals', true);
	try {
		await apollo.mutate({ mutation: addCreditByType, variables: { creditType: 'kiva_credit' } });
		await apollo.mutate({ mutation: showVerificationLightbox });
		$kvTrackEvent('basket', 'Kiva Credit', 'Apply Credit Success');
		emit('refreshtotals');
	} catch (error) {
		logFormatter(error, 'error');
		emit('updating-totals', false);
	}
};

const removeKivaCredit = async () => {
	emit('updating-totals', true);
	try {
		await removeCredit(apollo, 'kiva_credit');
		$kvTrackEvent('basket', 'Kiva Credit', 'Remove Credit Success');
		emit('refreshtotals');
	} catch (error) {
		logFormatter(error, 'error');
		emit('updating-totals', false);
	}
};
</script>
