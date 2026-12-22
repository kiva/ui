<template>
	<!-- DO NOT REMOVE basket-donation-item class -->
	<div class="basket-donation-item">
		<div
			v-if="showNewUsersRow"
			class="tw-flex tw-flex-col tw-gap-2 lg:tw-flex-row lg:tw-gap-4 tw-pt-2 tw-pb-5"
			:data-testid="newUsersRowTestId"
		>
			<div class="tw-flex tw-gap-2 tw-min-w-0 lg:tw-flex-1">
				<div
					class="tw-hidden lg:tw-flex tw-flex-none tw-items-center tw-justify-center
						tw-w-7.5 tw-h-7.5 tw-rounded-md tw-bg-eco-green-1"
				>
					<img
						class="tw-w-5 tw-h-5"
						:src="leafHeartUrl"
						alt="donation line item image"
						data-testid="basket-donation-image"
					>
				</div>
				<div class="tw-flex-1 tw-min-w-0 lg:tw-pt-0.5">
					<div class="tw-flex tw-items-center tw-justify-between tw-gap-2">
						<h2 class="tw-text-title data-hj-suppress" data-testid="basket-donation-title">
							{{ basketDonationHeader }}
						</h2>
						<img
							class="lg:tw-hidden tw-flex-none tw-w-4.5 tw-h-4.5"
							:src="leafHeartUrl"
							alt="donation line item image"
						>
					</div>
					<p class="tw-mt-1 tw-text-base data-hj-suppress" data-testid="basket-donation-tagline">
						{{ newUsersTagline }}
					</p>
					<a
						v-if="isCampaignDonation"
						href="/lp/giving-fund#social-funds-rtc-12"
						class="tw-inline-block tw-mt-0.5 tw-text-small tw-text-link tw-underline"
						target="_blank"
						rel="noopener"
						v-kv-track-event="['basket', 'click', 'giving-fund-info-link']"
					>
						Learn more about giving funds
					</a>
					<button
						v-else
						class="tw-mt-0.5 tw-text-small tw-text-link tw-underline"
						data-testid="basket-donation-info-lightbox"
						@click="triggerDefaultLightbox"
						v-kv-track-event="['basket', 'Donation Info Lightbox', 'Open Lightbox']"
					>
						{{ donationDetailsLink }}
					</button>
					<kiva-credit-tip-toggle
						v-if="canHostTipFromBalanceToggle"
						@updating-totals="$emit('updating-totals', $event)"
						@refreshtotals="$emit('refreshtotals')"
					/>
				</div>
			</div>
			<div class="tw-flex tw-flex-col tw-items-end lg:tw-flex-none">
				<template v-if="showPresetButtons">
					<donation-preset-buttons
						v-if="presets"
						class="tw-w-full md:tw-w-auto lg:tw-w-full md:tw-self-start lg:tw-self-auto"
						:presets="presets"
						:selected="selectedPreset"
						:disabled="presetSaving"
						@select="chooseDonationTo"
						@other="openOtherDonation"
					/>
				</template>
				<div
					v-else-if="isCampaignDonation"
					class="tw-flex tw-w-full tw-items-center tw-justify-between tw-gap-2
						lg:tw-flex-1 lg:tw-flex-col lg:tw-items-end"
				>
					<span>{{ formattedAmount }}</span>
					<button
						class="tw-text-small tw-text-tertiary tw-underline"
						data-testid="basket-giving-fund-remove"
						v-kv-track-event="['basket', 'click', 'remove-giving-fund-donation']"
						@click="removeGivingFundDonation"
					>
						Remove
					</button>
				</div>
				<div
					v-else-if="editDonation"
					class="tw-flex tw-gap-2 lg:tw-flex-col"
				>
					<kv-text-input
						class="tw-w-16"
						data-testid="basket-donation-edit-input"
						name="donation"
						id="donation"
						v-model="amount"
						@blur="validateInput"
						@keyup.enter.prevent="updateDonation()"
					/>
					<kv-button
						variant="secondary"
						:size="isLarge ? 'small' : 'default'"
						class="lg:tw-w-16"
						data-testid="basket-donation-edit-submit"
						@click="updateDonation()"
					>
						Update
					</kv-button>
				</div>
				<button
					v-else
					class="tw-flex tw-items-center tw-gap-1 tw-font-light"
					data-testid="basket-donation-edit-button-combined"
					title="Edit Donation"
					@click="openOtherDonation"
				>
					{{ formattedAmount }}
					<kv-material-icon
						class="tw-w-2.5 tw-h-2.5 tw-text-action"
						:icon="mdiPencilOutline"
					/>
				</button>
				<donate-repayments
					v-if="hasLoans"
					compact
					@updating-totals="$emit('updating-totals', $event)"
					@refreshtotals="$emit('refreshtotals')"
				/>
			</div>
		</div>
		<div v-else class="tw-flex tw-flex-col md:tw-flex-row tw-pb-5">
			<!-- donation image -->
			<div class="tw-hidden md:tw-block tw-flex-none md:tw-mr-3 lg:tw-mr-4.5">
				<img
					class="tw-bg-brand-100 tw-border tw-border-gray-300 tw-w-12 tw-h-12 tw-p-1 tw-rounded"
					:src="leafHeartUrl"
					alt="donation line item image"
					data-testid="basket-donation-image"
				>
			</div>

			<!-- donation text -->
			<div
				class="tw-flex-auto"
				:class="{ 'md:tw-min-w-0': showTipFromBalanceVariant }"
			>
				<div class="tw-mb-0.5">
					<div class="tw-flex tw-items-center tw-justify-between">
						<div>
							<div class="tw-w-full tw-flex">
								<h2
									class="tw-flex-1 md:tw-flex-grow data-hj-suppress"
									:class="{
										'tw-text-h4 tw-text-primary': compactItemTitles && canHostTipFromBalanceToggle,
									}"
									data-testid="basket-donation-title"
								>
									{{ basketDonationHeader }}
								</h2>
							</div>
							<div
								v-show="!editDonation && !isCampaignDonation"
								class="md:tw-hidden"
							>
								<button
									class="donation-amount"
									data-testid="basket-donation-edit-button-mobile-amount"
									v-kv-track-event="['basket', 'Edit Donation']"
									@click="enterEditDonation"
									title="Edit Donation"
								>
									{{ formattedAmount }}
									<kv-material-icon
										role="img"
										aria-label="Edit Donation"
										title="Edit Donation"
										class="edit-donation tw-text-action
											tw-w-3.5
											tw-h-3.5
											tw-py-0.5
											tw-hidden md:tw-inline-block
											"
										name="pencil"
										:icon="mdiPencil"
									/>
								</button>
								<button
									class="donation-amount md:tw-hidden tw-flex-none tw-align-middle"
									data-testid="basket-donation-edit-button-mobile-pencil"
									v-kv-track-event="['basket', 'Edit Donation']"
									@click="enterEditDonation"
									title="Edit Donation"
								>
									<kv-material-icon
										role="img"
										aria-label="Edit Donation"
										title="Edit Donation"
										class="edit-donation tw-text-action
										tw-w-3.5
										tw-h-3.5
										tw-py-0.5
										md:tw-hidden"
										name="pencil"
										:icon="mdiPencil"
									/>
								</button>
							</div>
							<div
								v-show="isCampaignDonation"
								class="md:tw-hidden"
							>
								{{ formattedAmount }}
								<button
									class="tw-flex-none tw-align-middle"
									v-kv-track-event="['basket', 'click', 'remove-giving-fund-donation']"
									@click="removeGivingFundDonation"
									title="Remove giving fund donation"
								>
									<kv-material-icon
										role="img"
										aria-label="Remove giving fund donation"
										title="Remove giving fund donation"
										class="tw-w-2 tw-h-2 tw-ml-1 tw-mt-0.5"
										name="close"
										:icon="mdiClose"
									/>
								</button>
							</div>
						</div>
						<div class="tw-block md:tw-hidden tw-flex-none md:tw-mr-3 lg:tw-mr-4.5">
							<img
								class="tw-w-7 tw-h-7 tw-rounded"
								:src="leafHeartUrl"
								alt="donation line item image"
								data-testid="basket-donation-image"
							>
						</div>
					</div>

					<!-- The margin sits on the row, not the copy: items-center counts margins, so a top
						margin on one child alone offsets it from the CTA beside it. The switch below
						brings its own top margin, so the variant needs no bottom one -->
					<div
						:class="showTipFromBalanceVariant
							? 'tw-mt-1 md:tw-flex md:tw-items-center md:tw-gap-0.5'
							: ''"
					>
						<div
							class="tw-max-w-2xl"
							:class="showTipFromBalanceVariant ? 'md:tw-min-w-0' : 'tw-my-1'"
							data-testid="basket-donation-tagline"
						>
							<!-- Two lines before clipping: a long group name would otherwise cut the ask itself -->
							<p
								class="tw-text-base data-hj-suppress"
								:class="{ 'md:tw-line-clamp-2': showTipFromBalanceVariant }"
							>
								{{ basketDonationTagline }}
							</p>
						</div>
						<a
							href="/lp/giving-fund#social-funds-rtc-12"
							v-if="isCampaignDonation"
							class="tw-text-base tw-text-link" target="_blank" rel="noopener"
							v-kv-track-event="['basket', 'click', 'giving-fund-info-link']"
						>
							Learn more about giving funds
						</a>
						<button
							v-else
							class="tw-flex tw-items-center tw-text-base tw-text-link"
							:class="{ 'md:tw-flex-none': showTipFromBalanceVariant }"
							data-testid="basket-donation-info-lightbox"
							@click="triggerDefaultLightbox"
							v-kv-track-event="['basket', 'Donation Info Lightbox', 'Open Lightbox']"
						>
							{{ donationDetailsLink }}
							<kv-material-icon
								v-if="!showTipFromBalanceVariant"
								class="tw-ml-0.5 tw-w-2 tw-h-2"
								:icon="mdiArrowRight"
							/>
						</button>
					</div>
				</div>

				<kiva-credit-tip-toggle
					v-if="canHostTipFromBalanceToggle"
					@updating-totals="$emit('updating-totals', $event)"
					@refreshtotals="$emit('refreshtotals')"
				/>
			</div>

			<!-- donation total -->
			<div
				class="
				tw-flex-none
				tw-w-full
				md:tw-w-auto
				md:tw-ml-3
				lg:tw-ml-4.5
				tw-mt-1.5
				md:tw-mt-0"
			>
				<div
					v-show="isCampaignDonation"
					class="tw-hidden md:tw-block tw-text-right"
				>
					{{ formattedAmount }}
					<button
						class="tw-flex-none tw-align-middle"
						v-kv-track-event="['basket', 'click', 'remove-giving-fund-donation']"
						@click="removeGivingFundDonation"
						title="Remove giving fund donation"
					>
						<kv-material-icon
							role="img"
							aria-label="Remove giving fund donation"
							title="Remove giving fund donation"
							class="tw-w-2 tw-h-2 tw-ml-1 tw-mt-0.5"
							name="close"
							:icon="mdiClose"
						/>
					</button>
				</div>
				<div
					v-show="!editDonation && !isCampaignDonation"
					class="tw-hidden md:tw-block tw-text-right"
				>
					<button
						class="donation-amount"
						data-testid="basket-donation-edit-button-combined"
						v-kv-track-event="['basket', 'Edit Donation']"
						@click="enterEditDonation"
						title="Edit Donation"
					>
						{{ formattedAmount }}
						<kv-material-icon
							role="img"
							aria-label="Edit Donation"
							title="Edit Donation"
							class="edit-donation tw-text-action
								tw-w-3.5
								tw-h-3.5
								tw-py-0.5
								tw-align-bottom
								"
							name="pencil"
							:icon="mdiPencil"
						/>
					</button>
				</div>
				<div
					v-show="editDonation && !isCampaignDonation"
					class="small-12 columns donation-amount-input-wrapper"
				>
					<kv-text-input
						class="donation-amount-input"
						data-testid="basket-donation-edit-input"
						name="donation"
						id="donation"
						v-model="amount"
						@blur="validateInput"
						@keyup.enter.prevent="updateDonation()"
					/>
					<kv-button
						variant="secondary"
						class="update-donation-inline-button"
						data-testid="basket-donation-edit-submit"
						@click="updateDonation()"
					>
						Update
					</kv-button>
					<button
						class="show-for-medium remove-wrapper"
						@click="updateLoanAmount('remove')"
						data-testid="basket-donation-remove"
					>
						<kv-material-icon
							class="remove-x tw-text-tertiary"
							name="small-x"
							:from-sprite="true"
							title="Remove donation"
						/>
					</button>
				</div>
				<donate-repayments
					v-if="hasLoans"
					@updating-totals="$emit('updating-totals', $event)"
					@refreshtotals="$emit('refreshtotals')"
				/>
			</div>
		</div>
		<!-- Donation nudge lightbox -->
		<donation-nudge-lightbox
			ref="nudgeLightbox"
			:loan-count="loanCount"
			:loan-reservation-total="loanReservationTotal"
			:visible="nudgeLightboxVisible"
			:close-nudge-lightbox="closeNudgeLightbox"
			:update-donation-to="chooseDonationTo"
			:current-donation-amount="amount"
		/>

		<!-- How kiva use's donations lightbox -->
		<kv-lightbox
			:title="'Loans change lives.Your donations make them possible.'"
			:visible="defaultLbVisible"
			@lightbox-closed="lightboxClosed"
			data-testid="basket-donation-how-kiva-uses-lightbox"
		>
			<template #header>
				<h2>
					Loans change lives. Your donations make them possible.
				</h2>
			</template>
			<how-kiva-uses-donation />
		</kv-lightbox>
	</div>
</template>

<script>
import {
	computed, getCurrentInstance, inject, ref, toValue,
} from 'vue';
import numeral from 'numeral';
import {
	mdiPencil, mdiPencilOutline, mdiArrowRight, mdiClose,
} from '@mdi/js';
import { formatPossessiveName } from '#src/util/stringParserUtils';
import updateDonation from '#src/graphql/mutation/updateDonation.graphql';
import { getBasketErrorMessage } from '#src/util/basketUtils';
import { formatUsd } from '#src/util/numberUtils';
import useCheckoutTipExperimentCopy from '#src/composables/useCheckoutTipExperimentCopy';
import HowKivaUsesDonation from '#src/components/Checkout/HowKivaUsesDonation';
import DonationNudgeLightbox from '#src/components/Checkout/DonationNudge/DonationNudgeLightbox';
import DonateRepayments from '#src/components/Checkout/DonateRepaymentsToggle';
import KivaCreditTipToggle from '#src/components/Checkout/KivaCreditTipToggle';
import DonationPresetButtons from '#src/components/Checkout/DonationPresetButtons';
import useDonationPresets from '#src/composables/useDonationPresets';
import useBreakpoints from '#src/composables/useBreakpoints';
import { NEW_USERS_CHECKOUT_EXP_INJECT_KEY } from '#src/util/newUsersCheckoutExp';
import {
	KvMaterialIcon, KvTextInput, KvButton, KvLightbox
} from '@kiva/kv-components';
import leafHeartUrl from '#src/assets/images/leaf_heart.svg?url';

const CHECKOUT_TIP_COPY_EXP_ACTION = 'EXP-MP-3264-Oct2026';

export default {
	name: 'DonationItem',
	components: {
		KvMaterialIcon,
		KvButton,
		KvLightbox,
		KvTextInput,
		DonateRepayments,
		KivaCreditTipToggle,
		DonationNudgeLightbox,
		DonationPresetButtons,
		HowKivaUsesDonation,
	},
	inject: {
		apollo: { from: 'apollo' },
		cookieStore: { from: 'cookieStore' },
		// Assigned version provided by the checkout page; null when rendered elsewhere
		tipFromBalanceEligible: { default: false },
		// Provided by the checkout page; false when rendered elsewhere
		compactItemTitles: { default: false },
	},
	setup(props) {
		const { copy: experimentCopy, trackExposure: trackCopyExposure } = useCheckoutTipExperimentCopy();
		// The amount on screen, which a successful save updates before the basket is read again
		const amount = ref(formatUsd(props.donation.price));
		const isNewUsersCheckoutVariant = inject(NEW_USERS_CHECKOUT_EXP_INJECT_KEY, false);
		const isCampaignDonation = computed(() => !!props.donation?.metadata?.campaignId);
		const showNewUsersRow = computed(() => !!toValue(isNewUsersCheckoutVariant));
		const showPresetButtons = computed(() => showNewUsersRow.value
			&& props.loanCount > 0
			&& !isCampaignDonation.value);
		const newUsersRowTestId = computed(() => {
			if (showPresetButtons.value) return 'basket-donation-presets-row';
			return isCampaignDonation.value ? 'basket-giving-fund-row' : 'basket-donation-only-row';
		});
		const { isLarge } = useBreakpoints();
		// The save runs through the component's own update, shared with control
		const instance = getCurrentInstance();
		const {
			presets, selected: selectedPreset, saving: presetSaving, choose: chooseDonationTo,
		} = useDonationPresets(
			() => props.loanReservationTotal,
			amount,
			{
				enabled: showPresetButtons,
				isUserEdited: () => props.donation?.isUserEdited,
				save: donationAmount => instance.proxy.updateDonationTo(donationAmount),
			},
		);
		return {
			experimentCopy,
			trackCopyExposure,
			amount,
			presets,
			selectedPreset,
			presetSaving,
			chooseDonationTo,
			showPresetButtons,
			isCampaignDonation,
			showNewUsersRow,
			newUsersRowTestId,
			isLarge,
		};
	},
	emits: ['refreshtotals', 'updating-totals'],
	props: {
		donation: {
			type: Object,
			default: () => {}
		},
		loanCount: {
			type: Number,
			default: 0
		},
		kivaCardsCount: {
			type: Number,
			default: 0
		},
		loanReservationTotal: {
			type: Number,
			default: 0,
		},
		orderTotalVariant: {
			type: Boolean,
			default: false
		},
		// Borrower names in basket order, so the tip ask can name who the loans are for
		borrowerNames: {
			type: Array,
			default: () => [],
		},
	},
	data() {
		return {
			defaultLbVisible: false,
			cachedAmount: numeral(this.donation.price).format('$0,0.00'),
			editDonation: false,
			nudgeLightboxVisible: false,
			loanHistoryCount: null,
			mdiPencil,
			mdiPencilOutline,
			mdiArrowRight,
			mdiClose,
			leafHeartUrl,
		};
	},
	created() {
		const donationProperty = this.donation.isUserEdited ? 'user-set' : 'kiva-set';
		this.$kvTrackEvent('basket', 'show', 'tip-donation-amount', donationProperty, this.donation.price * 100);
		this.$kvTrackEvent('basket', 'show', 'loans', null, this.loanCount);

		// Exposure only counts visitors who actually saw experiment copy (title or tagline)
		if ((this.showsExperimentTipTitle || this.showsExperimentTipTagline) && Number(this.donation.price) > 0) {
			this.trackCopyExposure('basket', CHECKOUT_TIP_COPY_EXP_ACTION);
		}
	},
	watch: {
		// watching the computed serverAmount property allows us to get set updates based on nested data props
		serverAmount() {
			this.amount = numeral(this.donation.price).format('0,0.00');
		},
	},
	computed: {
		canHostTipFromBalanceToggle() {
			// Where the toggle may live at all. The component renders the switch in the variant
			// only, but has to mount in both arms so control fires exposure from the same place
			return !this.isCampaignDonation && !this.orderTotalVariant;
		},
		showTipFromBalanceVariant() {
			// Ignores the tip amount: at zero the switch and its label go, but the copy and layout
			// stay so the row does not flip back to the control mid-checkout
			return this.tipFromBalanceEligible && this.canHostTipFromBalanceToggle;
		},
		donationTitle() {
			return 'Donation to Kiva';
		},
		hasLoans() {
			return this.loanCount > 0;
		},
		hasKivaCards() {
			return this.kivaCardsCount > 0;
		},
		serverAmount() {
			return numeral(this.donation.price).format('$0,0.00');
		},
		formattedAmount() {
			return numeral(this.amount).format('$0,0.00');
		},
		donationDetailsLink() {
			return this.showTipAskVariant ? 'Learn more' : 'Learn how Kiva uses your donation';
		},
		showTipAskVariant() {
			// The named ask needs a borrower to name, so a row without loan data keeps the old copy
			return this.showTipFromBalanceVariant && this.hasLoans && !!this.firstBorrowerName;
		},
		firstBorrowerName() {
			return this.borrowerNames[0] ?? '';
		},
		loanTotalDisplay() {
			return numeral(this.loanReservationTotal).format('$0,0[.]00');
		},
		tipAskHeader() {
			const first = this.firstBorrowerName;
			const second = this.borrowerNames[1];
			if (this.loanCount === 1) {
				return `Cover the cost of ${formatPossessiveName(first)} loan?`;
			}
			if (this.loanCount === 2 && second) {
				return `Cover the cost of ${first} and ${formatPossessiveName(second)} loans?`;
			}
			// A basket loan can arrive without its borrower, so the count and the names can differ
			const others = this.loanCount - 1;
			const suffix = others === 1 ? '' : 's';
			return `Cover the cost of ${formatPossessiveName(first)} loan and ${others} other${suffix}?`;
		},
		tipAskTagline() {
			// A single loan is named and takes "goes to"; several are collective and take "goes toward"
			const destination = this.loanCount === 1
				? `to ${formatPossessiveName(this.firstBorrowerName)} loan`
				: 'toward these loans';
			return `100% of your ${this.loanTotalDisplay} goes ${destination} — your donation helps Kiva get it there.`;
		},
		loanNoun() {
			return `loan${this.loanCount !== 1 ? 's' : ''}`;
		},
		experimentTipTitle() {
			return this.experimentCopy('headline', { loans: this.loanNoun });
		},
		experimentTipTagline() {
			return this.experimentCopy('subHeadline', { loans: this.loanNoun });
		},
		// Single source of truth shared by the render branches and the exposure event, so they cannot
		// drift: true only when the has-loans branch wins and that field actually has experiment copy
		showsExperimentTipTitle() {
			return this.experimentTipTitle != null && this.hasLoans
				&& !this.isCampaignDonation && !this.showTipAskVariant;
		},
		showsExperimentTipTagline() {
			return this.experimentTipTagline != null && this.hasLoans
				&& !this.isCampaignDonation && !this.showTipAskVariant;
		},
		basketDonationHeader() {
			if (this.isCampaignDonation) {
				return 'Donate to a giving fund';
			}
			if (this.showTipAskVariant) {
				return this.tipAskHeader;
			}
			if (this.hasLoans) {
				return this.showsExperimentTipTitle
					? this.experimentTipTitle
					: `Help cover the cost of your ${this.loanNoun}`;
			}
			return 'Donate to Kiva';
		},
		newUsersTagline() {
			return this.isCampaignDonation
				? 'Your donation will be lent out to a critical impact area'
				: this.basketDonationTagline;
		},
		basketDonationTagline() {
			if (this.isCampaignDonation) {
				return 'Your donation will be lent out to a critical impact area.';
			}
			if (this.showTipAskVariant) {
				return this.tipAskTagline;
			}
			if (this.hasKivaCards && !this.hasLoans) {
				// eslint-disable-next-line max-len
				return '100% of your Kiva Card money goes to the people you support — we never take a fee. As a nonprofit, we rely on donations to advance our mission.';
			}
			const loanSupport = this.hasLoans ? 'your loan supports' : 'loans support';
			// eslint-disable-next-line max-len
			const fallback = `100% of ${loanSupport} borrowers — we never take a fee. As a nonprofit, we rely on donations to advance our mission of expanding financial access.`;
			return this.showsExperimentTipTagline ? this.experimentTipTagline : fallback;
		}
	},
	methods: {
		updateDonationTo(amount) {
			if (amount === undefined) {
				return;
			}
			this.amount = numeral(amount).format('0.00');
			return this.updateDonation();
		},
		openOtherDonation() {
			this.$kvTrackEvent('basket', 'Edit Donation');
			this.enterEditDonation();
		},
		removeGivingFundDonation() {
			this.amount = numeral(0).format('0.00');
			this.updateDonation(true);
		},
		enterEditDonation() {
			if (this.hasLoans) {
				this.openNudgeLightbox();
			} else {
				this.editDonation = true;
			}
		},
		triggerDefaultLightbox() {
			this.defaultLbVisible = !this.defaultLbVisible;
		},
		lightboxClosed() {
			this.defaultLbVisible = false;
		},
		updateDonation(clearMetadata = false) {
			// this will clear metadata if it exists
			// used when removing giving fund donations, essentially turning them into regular donations
			// with amount 0
			this.editDonation = false;
			this.$emit('updating-totals', true);
			return this.apollo.mutate({
				mutation: updateDonation,
				variables: {
					price: numeral(this.amount).format('0.00'),
					isTip: this.donation.isTip,
					clearMetadata,
				}
			}).then(data => {
				if (data.errors) {
					data.errors.forEach(error => {
						this.$showTipMsg(getBasketErrorMessage(error), 'error');
					});
					this.amount = this.cachedAmount;
					this.$emit('updating-totals', false);
				} else {
					this.$emit('refreshtotals');
					this.$kvTrackEvent(
						'basket',
						'Update Donation',
						'Update Success',
						// pass donation amount as whole number
						numeral(this.amount).value() * 100,
						numeral(this.amount).value() * 100
					);
					this.amount = numeral(this.amount).format('$0,0.00');
					this.cachedAmount = numeral(this.amount).format('$0,0.00');
				}
			}).catch(error => {
				console.error(error);
				this.$emit('updating-totals', false);
			});
		},
		validateInput() {
			// get donation value from input, store it as donationValue
			const donationValue = document.getElementById('donation').value;

			// format the value taken from the donation input
			const verifiedInput = numeral(donationValue).format('$0,0.00');

			// inject the verfied input back into the donation input field
			// numeral takes care of non-numerical inputs, does it's best guess
			// formed value. If input can't be deciphered then $0.00 is returned
			document.getElementById('donation').value = verifiedInput;
		},
		closeNudgeLightbox() {
			this.nudgeLightboxVisible = false;
		},
		openNudgeLightbox() {
			this.$kvTrackEvent('basket', 'click-open nudge');
			this.nudgeLightboxVisible = true;
			this.$nextTick(() => {
				this.$refs.nudgeLightbox.expandNudgeLightbox();
			});
		},
	}
};
</script>

<style lang="scss" scoped>
@use '#src/assets/scss/settings' as *;

.inline-donation-amount {
	width: rem-calc(132);

	@include breakpoint(medium) {
		width: rem-calc(90);
	}
}

.donation-amount-input-wrapper {
	padding-left: rem-calc(10);

	.update-donation-inline-button.secondary {
		@extend .inline-donation-amount;
	}

	@include breakpoint(medium) {
		float: right;
		white-space: nowrap;
	}
}

.donation-amount-input {
	@extend .inline-donation-amount;

	display: block;
	margin-bottom: rem-calc(15);
}

.show-for-medium {
	&.remove-wrapper {
		display: inline;
		padding-left: rem-calc(10);
		visibility: hidden;
	}

	.remove-x {
		display: inline-block;
		width: 1.1rem;
		height: rem-calc(36);
	}
}

</style>
