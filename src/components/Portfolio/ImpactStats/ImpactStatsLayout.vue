<template>
	<div class="tw-flex tw-flex-col tw-gap-4">
		<impact-jump-menu :hide-remember-them="hideRememberThem" />
		<div>
			<h2 id="account-overview" tabindex="-1" class="tw-text-h3 tw-mb-1.5 tw-scroll-mt-6 md:tw-scroll-mt-2">
				Account overview
			</h2>
			<div v-if="showGivingFund" class="tw-grid tw-gap-2 md:tw-grid-cols-2">
				<account-overview-card />
				<giving-fund-card />
			</div>
			<div v-else class="tw-grid tw-grid-cols-12 tw-gap-3 lg:tw-gap-x-4">
				<account-overview-card class="tw-col-span-12 lg:tw-col-span-8" />
			</div>
		</div>

		<div class="tw-grid tw-grid-cols-12 tw-gap-3 lg:tw-gap-x-4">
			<div class="tw-col-span-12 lg:tw-col-span-8 tw-min-w-0 tw-flex tw-flex-col tw-gap-3">
				<h2 id="impact-diversity" tabindex="-1" class="tw-text-h3 tw-scroll-mt-6 md:tw-scroll-mt-2">
					Your impact diversity
				</h2>
				<impact-stats-row />
				<geographic-reach-card />
				<impact-breakdown-card type="sector" />
				<impact-breakdown-card type="activity" />
				<impact-breakdown-card type="gender" />
				<impact-breakdown-card type="partner" />
			</div>

			<div class="tw-col-span-12 lg:tw-col-span-4 tw-min-w-0 tw-flex tw-flex-col tw-gap-3">
				<h2 id="achievements" tabindex="-1" class="tw-text-h3 tw-scroll-mt-6 md:tw-scroll-mt-2">
					Achievements
				</h2>
				<impact-goal-card />
				<impact-section-card title="Lending percentile" data-testid="impact-percentile" />
				<impact-badges-card />
				<template v-if="!hideRememberThem">
					<h2 id="remember-them" tabindex="-1" class="tw-text-h3 tw-scroll-mt-6 md:tw-scroll-mt-2">
						Remember them?
					</h2>
					<impact-first-loan-card @empty="noFirstLoan = true" />
				</template>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, ref } from 'vue';
import AccountOverviewCard from '#src/components/Portfolio/ImpactStats/AccountOverviewCard';
import GeographicReachCard from '#src/components/Portfolio/ImpactStats/GeographicReachCard';
import GivingFundCard from '#src/components/Portfolio/ImpactStats/GivingFundCard';
import ImpactBadgesCard from '#src/components/Portfolio/ImpactStats/ImpactBadgesCard';
import ImpactBreakdownCard from '#src/components/Portfolio/ImpactStats/ImpactBreakdownCard';
import ImpactFirstLoanCard from '#src/components/Portfolio/ImpactStats/ImpactFirstLoanCard';
import ImpactGoalCard from '#src/components/Portfolio/ImpactStats/ImpactGoalCard';
import ImpactJumpMenu from '#src/components/Portfolio/ImpactStats/ImpactJumpMenu';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import ImpactStatsRow from '#src/components/Portfolio/ImpactStats/ImpactStatsRow';
import useImpactStats from '#src/composables/useImpactStats';

defineOptions({ name: 'ImpactStatsLayout' });

const { showGivingFund, livesTouched } = useImpactStats();

const noFirstLoan = ref(false);
const hideRememberThem = computed(() => livesTouched.value === 0 || noFirstLoan.value);
</script>
