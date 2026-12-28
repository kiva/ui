<template>
	<div>
		<div v-if="inSummary" class="tw-flex tw-flex-col tw-gap-1.5">
			<button
				class="tw-flex tw-items-center tw-justify-between tw-w-full tw-font-medium tw-text-action tw-text-left"
				:aria-expanded="open"
				@click="toggleAccordion"
				data-testid="basket-code-entry-toggle-text"
			>
				Have a Kiva Card?
				<kv-material-icon
					class="tw-w-3 tw-h-3 tw-shrink-0 tw-transition-transform"
					:class="{ 'tw-rotate-180': open }"
					:icon="mdiChevronDown"
				/>
			</button>
			<kv-expandable easing="ease-in-out">
				<div v-show="open" class="tw-flex tw-flex-col tw-gap-1.5">
					<div class="tw-flex tw-gap-1">
						<div
							class="summary-code-input tw-relative tw-flex-1 tw-min-w-0"
							:class="{ 'summary-code-input--applied': showApplied }"
						>
							<label for="kiva_card_input" class="tw-sr-only">Kiva Card Code</label>
							<kv-text-input
								id="kiva_card_input"
								data-testid="basket-code-entry-input"
								placeholder="ABCD-1234-EFGH-5678"
								class="tw-w-full"
								v-model="kivaCardCode"
								@keyup.enter.prevent="!showApplied && updateKivaCard('redemption_code')"
							/>
							<kv-material-icon
								v-if="showApplied"
								class="tw-absolute tw-right-1 tw-top-1/2 -tw-translate-y-1/2 tw-w-2.5 tw-h-2.5
									tw-text-brand tw-pointer-events-none"
								:icon="mdiCheck"
								data-testid="basket-code-entry-applied-check"
							/>
						</div>
						<kv-button
							class="summary-apply-button tw-shrink-0"
							variant="secondary"
							:state="showApplied ? 'disabled' : ''"
							@click="applyKivaCard"
							data-testid="apply-card"
						>
							{{ showApplied ? 'Applied' : 'Apply' }}
						</kv-button>
					</div>
					<ul v-if="credits.length" class="tw-flex tw-flex-col tw-gap-1 tw-px-1">
						<li
							v-for="(credit, index) in credits"
							:key="index"
							class="tw-flex tw-flex-wrap tw-items-center tw-gap-x-1"
							:data-testid="`basket-code-entry-applied-credit-${index}`"
						>
							<span class="tw-font-medium tw-whitespace-nowrap">
								Kiva card value: ${{ credit.applied ? credit.applied : credit.amount }}
							</span>
							<button
								class="tw-text-small tw-text-tertiary tw-underline"
								@click.prevent.stop="removeCredit('redemption_code', credit.id)"
								:data-testid="`basket-code-entry-remove-applied-credit-${index}`"
							>
								Remove
							</button>
						</li>
					</ul>
					<button
						class="tw-self-start tw-text-link tw-text-small tw-font-medium"
						@click="triggerDefaultLightbox"
						data-testid="basket-code-entry-help-text-button"
					>
						Need help?
					</button>
				</div>
			</kv-expandable>
		</div>
		<div v-else class="kiva-card-entry-wrapper tw-flex">
			<div class="tw-mr-3">
				<button
					@click="toggleAccordion"
					data-testid="basket-code-entry-toggle-icon"
				>
					<kv-icon
						:class="{ flipped: open }"
						class="toggle-arrow"
						name="fat-chevron"
						:from-sprite="true"
					/>
				</button>
			</div>
			<div class="tw-w-full">
				<button
					class="tw-text-title tw-text-left accordion-title"
					@click="toggleAccordion"
					data-testid="basket-code-entry-toggle-text"
				>
					Have a Kiva Card?
				</button>
				<kv-expandable easing="ease-in-out">
					<div v-show="open" class="accordion-info tw-flex tw-w-full">
						<div class="tw-flex tw-flex-col tw-w-full lg:tw-w-2/3">
							<div class="tw-flex tw-flex-col md:tw-flex-row">
								<div class="tw-w-full md:tw-mr-4">
									<label for="kiva_card_input" class="tw-sr-only">Kiva Card Code</label>
									<kv-text-input
										id="kiva_card_input"
										data-testid="basket-code-entry-input"
										placeholder="ABCD-1234-EFGH-5678"
										class="kiva-card-input tw-w-full tw-mb-2"
										v-model="kivaCardCode"
										@keyup.enter.prevent="
											updateKivaCard('redemption_code')
										"
									/>
								</div>
								<div class="md:tw-w-2/4 md:tw-mr-4">
									<kv-button
										variant="secondary"
										@click="applyKivaCard"
										data-testid="apply-card"
										class="tw-w-full"
									>
										Apply
									</kv-button>
								</div>
							</div>
							<div>
								<!-- This lightbox will be replaced with a Popper tip message. -->
								<button
									class="help-lightbox-trigger tw-text-link tw-text-left
									tw-font-medium tw-mt-3 md:tw-mt-0"
									@click="triggerDefaultLightbox"
									data-testid="basket-code-entry-help-text-button"
								>
									Need help?
								</button>
							</div>

							<ul class="redemption-items">
								<li
									v-for="(credit, index) in credits"
									:key="index"
									:data-testid="`basket-code-entry-applied-credit-${index}`"
								>
									<span class="heading">Kiva Card value: </span>
									<span class="value">${{ credit.applied ? credit.applied : credit.amount }}</span>
									<button
										class="remove-wrapper"
										@click.prevent.stop="
											removeCredit(
												'redemption_code',
												credit.id
											)
										"
										:data-testid="`basket-code-entry-remove-applied-credit-${index}`"
									>
										<kv-icon
											class="remove-x tw-fill-current tw-text-tertiary"
											name="small-x"
											:from-sprite="true"
											title="Remove"
										/>
									</button>
								</li>
							</ul>
						</div>
					</div>
				</kv-expandable>
			</div>
		</div>
		<kv-lightbox
			data-testid="basket-code-entry-lightbox"
			:visible="defaultLbVisible"
			@lightbox-closed="lightboxClosed"
			title="Where can I find my Kiva Card code?"
		>
			<p class="tw-mb-4">
				Kiva issues two types of Kiva Cards:
				print-it-yourself cards and email delivery.
			</p>
			<p class="tw-mb-2">
				Print-it-yourself:
			</p>
			<img
				alt="print-kiva-card"
				class="tw-mb-6 tw-border tw-border-secondary"
				height="116"
				:src="printCardCodeLocation"
				width="450"
			>
			<p class="tw-mb-2">
				Email delivery:
			</p>
			<img
				alt="email-kiva-card"
				class="tw-mb-6 tw-border tw-border-secondary"
				height="199"
				:src="emailCardCodeLocation"
				width="450"
			>
		</kv-lightbox>
	</div>
</template>

<script>
import _forEach from 'lodash/forEach';
import KvIcon from '#src/components/Kv/KvIcon';
import KvExpandable from '#src/components/Kv/KvExpandable';
import addCreditByType from '#src/graphql/mutation/shopAddCreditByType.graphql';
import removeCreditByType from '#src/graphql/mutation/shopRemoveCreditByType.graphql';
import { META_EVENTS, trackMetaEvent } from '@kiva/kv-analytics';
import {
	KvButton, KvLightbox, KvMaterialIcon, KvTextInput,
} from '@kiva/kv-components';
import { mdiCheck, mdiChevronDown } from '@mdi/js';
import printCardCodeLocation from '#src/assets/images/checkout/printcard_codelocation.jpg';
import emailCardCodeLocation from '#src/assets/images/checkout/emailcard_codelocation.jpg';

export default {
	name: 'KivaCardRedemption',
	components: {
		KvButton,
		KvIcon,
		KvExpandable,
		KvLightbox,
		KvMaterialIcon,
		KvTextInput,
	},
	inject: ['apollo'],
	emits: ['updating-totals', 'refreshtotals'],
	props: {
		credits: {
			type: Array,
			default: () => [],
		},
		totals: {
			type: Object,
			default: () => {},
		},
		// Shows the compact drawer used in the support summary panel
		inSummary: {
			type: Boolean,
			default: false,
		},
	},
	data() {
		return {
			open: false,
			kivaCardCode: '',
			id: '',
			defaultLbVisible: false,
			// The applied card ids saved before a code is redeemed; when the totals come back,
			// the id missing from this list is the new card, which then shows as applied
			creditIdsBeforeApply: null,
			appliedCreditId: null,
			mdiCheck,
			mdiChevronDown,
			printCardCodeLocation,
			emailCardCodeLocation,
		};
	},
	mounted() {
		if (this.showKivaCardTotal) {
			this.toggleAccordion();
		}
	},
	watch: {
		kivaCardCode() {
			this.creditIdsBeforeApply = null;
			this.appliedCreditId = null;
		},
		credits(credits) {
			if (!this.creditIdsBeforeApply) return;
			this.appliedCreditId = credits.find(({ id }) => !this.creditIdsBeforeApply.includes(id))?.id ?? null;
			this.creditIdsBeforeApply = null;
		},
	},
	computed: {
		showKivaCardTotal() {
			return parseFloat(this.totals.redemptionCodeAppliedTotal) > 0;
		},
		// Applied while the accepted code's card is still in the basket
		showApplied() {
			return this.creditIdsBeforeApply !== null || this.credits.some(({ id }) => id === this.appliedCreditId);
		},
	},
	methods: {
		triggerDefaultLightbox() {
			this.defaultLbVisible = !this.defaultLbVisible;
		},
		lightboxClosed() {
			this.defaultLbVisible = false;
		},
		toggleAccordion() {
			this.open = !this.open;
		},
		applyKivaCard() {
			this.$kvTrackEvent('basket', 'click', 'apply-kiva-card');
			this.updateKivaCard('redemption_code');
		},
		updateKivaCard(type) {
			this.$emit('updating-totals', true);
			this.apollo
				.mutate({
					mutation: addCreditByType,
					variables: {
						creditType: type,
						redemptionCode: this.kivaCardCode,
					},
				})
				.then(data => {
					if (data.errors) {
						_forEach(data.errors, ({ message }) => {
							this.$showTipMsg(message, 'error');
						});
						this.$emit('updating-totals', false);
					} else {
						if (this.inSummary) this.creditIdsBeforeApply = this.credits.map(({ id }) => id);
						this.$emit('refreshtotals', 'kiva-card-applied');
						this.$kvTrackEvent(
							'basket',
							'Apply Kiva Card',
							'Kiva Card successfully applied'
						);
						trackMetaEvent(META_EVENTS.KIVA_CARD_REDEMPTION);
					}
				})
				.catch(error => {
					console.error(error);
					this.$emit('updating-totals', false);
				});
		},

		removeCredit(type, id) {
			this.$emit('updating-totals', true);
			this.apollo
				.mutate({
					mutation: removeCreditByType,
					variables: {
						creditType: type,
						creditId: id || null,
					},
				})
				.then(() => {
					this.$kvTrackEvent(
						'basket',
						'Kiva Card',
						'Remove Kiva Card Success'
					);
					this.$emit('refreshtotals');
				})
				.catch(error => {
					console.error(error);
					this.$emit('updating-totals', false);
				});
		},
	},
};
</script>

<style lang='scss' scoped>
@use '#src/assets/scss/settings' as *;

.toggle-arrow {
	transition: transform 300ms ease;
	display: block;
	height: rem-calc(30);
	width: rem-calc(20);
	margin-left: 9%;

	@media screen and (width >= 851px) {
		margin-left: 18%;
	}
}

.flipped {
	transform: rotate(180deg);
}

.accordion-info {
	margin-top: 1rem;
	margin-bottom: 1rem;
}

.redemption-items {
	font-weight: $global-weight-highlight;
	margin: rem-calc(15) 0;
	white-space: nowrap;

	@include breakpoint(medium) {
		float: right;
		margin: 0 0 rem-calc(15);
	}

	@include breakpoint(large) {
		margin: rem-calc(15) 0;
	}

	li {
		padding: 0.1rem 0;
	}
}

// The input takes no classes; this leaves room for the applied check
.summary-code-input :deep(input) {
	padding-right: theme('spacing.5');

	// Ensures the whole Kiva Card code shows on desktop by keeping space for the check mark only once it is applied
	@apply lg:tw-px-1;
}

// Tighter insets fit a full code beside the check
.summary-code-input--applied :deep(input) {
	padding-left: theme('spacing.1');
	padding-right: theme('spacing[4.5]');
}

// The button's padding and corner sit on inner spans that take no classes; narrowing it widens the input
.summary-apply-button :deep(> span) {
	border-radius: theme('borderRadius.sm');
}

.summary-apply-button :deep(> span > span) {
	padding-inline: theme('spacing[1.5]');
}

.remove-x {
	width: 1.1rem;
	height: 1.1rem;
	vertical-align: middle;
	margin-top: -0.1rem;
}
</style>
