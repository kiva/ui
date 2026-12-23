<template>
	<div v-if="!newUsersCheckout" class="promo-tags tw-clear-both tw-mt-0.5 tw-mx-0 tw-mb-0.5">
		<div
			v-for="(promoCredit, index) in formattedPromoCredits"
			class="tw-text-small tw-text-secondary" :key="index" data-testid="basket-loan-promo-credit"
		>
			<span
				v-if="promoCredit.amount !== 0"
				class="
					tw-inline-block tw-rounded-xs
					-tw-ml-1 tw-mb-1 tw-pt-0.5 tw-px-1 tw-pb-0
					tw-text-brand-1000 tw-bg-secondary"
			>
				<strong>{{ promoCredit.amount }} credit applied</strong>
			</span>
			<span v-if="promoCredit.displayName" class="tw-py-0.5 tw-px-0 tw-block">
				Sponsored by:
				<br>
				<strong>{{ promoCredit.displayName }}</strong>
			</span>
		</div>
	</div>
	<div
		v-else-if="formattedPromoCredits.length"
		class="tw-flex-col tw-gap-2 tw-mt-2"
		data-testid="basket-loan-promo-credits"
	>
		<div
			v-for="(promoCredit, index) in formattedPromoCredits"
			class="tw-flex tw-flex-col tw-items-start tw-gap-0.5 lg:tw-gap-1"
			:key="index"
			data-testid="basket-loan-promo-credit"
		>
			<kv-pill
				v-if="promoCredit.amount !== 0"
				size="small"
				class="!tw-rounded-sm !tw-text-action"
			>
				{{ promoCredit.formattedAmount }} credit applied
			</kv-pill>
			<p v-if="promoCredit.displayName" class="tw-text-small lg:tw-text-base tw-text-secondary">
				Sponsored by: <span class="tw-font-medium">{{ promoCredit.displayName }}</span>
			</p>
		</div>
	</div>
</template>

<script>
import { KvPill } from '@kiva/kv-components';
import { formatUsd } from '#src/util/numberUtils';

export default {
	name: 'LoanPromoCredits',
	components: { KvPill },
	props: {
		newUsersCheckout: {
			type: Boolean,
			default: false,
		},
		appliedPromoCredits: {
			type: Array,
			default: () => []
		}
	},
	computed: {
		formattedPromoCredits() {
			return this.appliedPromoCredits.map(credit => {
				const amount = credit?.applied ?? credit?.amount ?? 0;
				return {
					amount,
					formattedAmount: formatUsd(amount),
					displayName: credit?.promoFund?.displayName ?? null
				};
			});
		}
	}
};
</script>
