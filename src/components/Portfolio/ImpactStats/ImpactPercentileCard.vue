<template>
	<ImpactSectionCard
		flush
		:loading="loading"
		:error="error"
		data-testid="impact-percentile"
	>
		<template #loading>
			<div data-testid="impact-percentile-loading">
				<h3 class="tw-sr-only">
					Lending percentile
				</h3>
				<div class="percentile-card__top tw-flex tw-flex-col tw-items-center tw-gap-2 tw-p-2.5 md:tw-p-3">
					<div class="tw-w-1/2 tw-h-4 tw-rounded-full tw-overflow-hidden">
						<KvLoadingPlaceholder />
					</div>
					<div class="tw-flex tw-flex-col tw-items-center tw-gap-0.5 tw-w-full">
						<div class="tw-w-5 tw-h-5 tw-rounded-full tw-overflow-hidden">
							<KvLoadingPlaceholder />
						</div>
						<KvLoadingText class="percentile-card__value tw-w-3/4" />
						<KvLoadingText class="tw-text-caption tw-w-1/2" />
					</div>
					<KvLoadingText class="tw-text-label tw-py-0.5 tw-w-2/3" />
				</div>
				<div class="tw-flex tw-flex-col tw-gap-2 tw-p-2.5 md:tw-p-3">
					<KvLoadingText class="tw-text-caption tw-w-3/4" />
					<div class="tw-h-1 tw-rounded-full tw-overflow-hidden">
						<KvLoadingPlaceholder />
					</div>
					<div class="tw-h-6 tw-rounded tw-overflow-hidden">
						<KvLoadingPlaceholder />
					</div>
				</div>
			</div>
		</template>

		<h3 class="tw-sr-only">
			Lending percentile
		</h3>
		<div
			class="percentile-card__top tw-flex tw-flex-col tw-items-center tw-gap-2 tw-p-2.5 md:tw-p-3
				tw-text-center"
		>
			<ImpactPercentileToggle v-model="period" />
			<div class="tw-flex tw-flex-col tw-items-center tw-gap-0.5">
				<span class="tw-flex tw-items-center tw-justify-center tw-w-5 tw-h-5 tw-rounded-full tw-bg-white/10">
					<KvMaterialIcon :icon="mdiTrophyOutline" class="tw-w-2.5 tw-h-2.5 tw-text-marigold" />
				</span>
				<p class="percentile-card__value tw-font-medium tw-text-white" data-testid="impact-percentile-value">
					{{ isRanked ? `${ordinal(percentile)} percentile` : 'Not ranked yet' }}
				</p>
				<p class="tw-text-caption tw-text-primary-inverse">
					{{ lendersText }}
				</p>
			</div>
			<KvPill
				v-if="isRanked"
				variant="light"
				size="small"
				data-testid="impact-percentile-out-lent"
			>
				<template #icon>
					<KvMaterialIcon :icon="mdiCheck" class="tw-w-2 tw-h-2" />
				</template>
				You've out-lent {{ percentile }}% of lenders
			</KvPill>
		</div>
		<div v-if="isYear && (isTopPercentile || nextStep)" class="tw-flex tw-flex-col tw-gap-2 tw-p-2.5 md:tw-p-3">
			<p
				v-if="isTopPercentile"
				class="tw-text-caption tw-text-secondary tw-text-balance"
				data-testid="impact-percentile-thanks"
			>
				You're in the top 1% of Kiva lenders this year. Thank you!
			</p>
			<template v-else>
				<p class="tw-text-caption tw-text-secondary" data-testid="impact-percentile-next">
					Lend <strong class="tw-text-primary">{{ dollars(nextStep.amountToNext) }}</strong>{{ moreText }}
					to reach the
					<strong class="tw-text-primary">{{ ordinal(nextStep.nextPercentile) }} percentile</strong>
				</p>
				<KvProgressBar
					:min="nextStep.progressMin"
					:max="nextStep.progressMax"
					:value="yearAmount"
					:label="`Progress to the ${ordinal(nextStep.nextPercentile)} percentile`"
					data-testid="impact-percentile-progress"
				/>
				<KvButton
					v-kv-track-event="['portfolio', 'click', 'percentile-move-up', nextStep.nextPercentile]"
					href="/lend/filter"
					class="tw-w-full"
					data-testid="impact-percentile-cta"
				>
					<span class="tw-inline-flex tw-items-center tw-gap-1">
						Lend {{ dollars(nextStep.amountToNext) }} to move up
						<KvMaterialIcon :icon="mdiArrowTopRight" class="tw-w-2.5 tw-h-2.5" />
					</span>
				</KvButton>
			</template>
		</div>
	</ImpactSectionCard>
</template>

<script setup>
import { computed, ref } from 'vue';
import numeral from 'numeral';
import { mdiArrowTopRight, mdiCheck, mdiTrophyOutline } from '@mdi/js';
import {
	KvButton, KvLoadingPlaceholder, KvLoadingText, KvMaterialIcon, KvPill, KvProgressBar,
} from '@kiva/kv-components';
import ImpactPercentileToggle from '#src/components/Portfolio/ImpactStats/ImpactPercentileToggle';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import useImpactPercentile from '#src/composables/useImpactPercentile';
import { MAX_PERCENTILE } from '#src/util/lendingPercentile';

defineOptions({ name: 'ImpactPercentileCard' });

const {
	yearAmount, yearPercentile, nextStep, lifetimePercentile, loading, error,
} = useImpactPercentile();

const period = ref('year');

const isYear = computed(() => period.value === 'year');
const percentile = computed(() => (isYear.value ? yearPercentile.value : lifetimePercentile.value));
const isRanked = computed(() => percentile.value > 0);
const isTopPercentile = computed(() => yearPercentile.value >= MAX_PERCENTILE);

const lendersText = computed(() => {
	const lenders = isRanked.value ? 'of all Kiva lenders' : 'among Kiva lenders';
	return isYear.value ? `${lenders} this year` : lenders;
});

const moreText = computed(() => (yearAmount.value > 0 ? ' more' : ''));

const ordinal = value => numeral(value).format('0o');
const dollars = value => numeral(value).format('$0,0');
</script>

<style lang="postcss" scoped>
.percentile-card__top {
	background: linear-gradient(168deg, theme('colors.eco-green.4'), theme('colors.eco-green.3'));
}

.percentile-card__value {
	font-size: 2.25rem;
	line-height: 1.25;
}
</style>
