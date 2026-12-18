<template>
	<ImpactSectionCard
		title="Badges"
		:loading="showLoading"
		:error="showError"
		data-testid="impact-badges"
	>
		<template v-if="showCount" #pill>
			<span data-testid="impact-badges-count">{{ counts.earned }} of {{ counts.total }}</span>
		</template>
		<template #loading>
			<div class="tw-flex tw-flex-col tw-gap-2" data-testid="impact-badges-loading">
				<div v-for="group in 2" :key="group" class="tw-flex tw-flex-col tw-gap-1.5">
					<KvLoadingText class="tw-w-1/2" />
					<div class="badges__grid">
						<KvLoadingPlaceholder v-for="tile in 4" :key="tile" class="badges__skeleton-tile" />
					</div>
				</div>
			</div>
		</template>

		<div v-if="isEmpty" class="tw-flex tw-flex-col tw-items-center tw-gap-1 tw-py-2 tw-text-center">
			<span class="tw-flex tw-items-center tw-justify-center tw-w-7 tw-h-7 tw-rounded-full tw-bg-tertiary">
				<KvMaterialIcon :icon="mdiStar" class="tw-w-4 tw-h-4 tw-text-secondary" />
			</span>
			<p class="tw-text-label tw-text-primary">
				No badges yet
			</p>
			<p class="tw-text-caption tw-text-secondary">
				Make your first loan to earn your first badge.
			</p>
			<KvTextLink
				v-kv-track-event="['portfolio', 'click', 'impact-badges-find-a-loan']"
				href="/lend-by-category"
				:icon="mdiChevronRight"
				class="tw-underline"
				data-testid="impact-badges-find-a-loan"
			>
				Find a loan
			</KvTextLink>
		</div>

		<div v-else-if="lifetimeBadges" class="tw-flex tw-flex-col tw-gap-2">
			<div class="tw-flex tw-flex-col tw-gap-1.5">
				<div class="tw-flex tw-items-center tw-justify-between tw-gap-1">
					<h4 class="tw-text-label tw-text-primary">
						Lifetime achievements
					</h4>
					<span class="tw-text-caption tw-text-tertiary" data-testid="impact-badges-lifetime-count">
						{{ counts.lifetimeEarned }} of {{ counts.lifetimeTotal }}
					</span>
				</div>
				<div class="badges__grid">
					<div
						v-for="badge in lifetimeBadges"
						:key="badge.id"
						class="badges__tile"
						data-testid="impact-badges-lifetime-tile"
					>
						<BadgeContainer :status="(badge.level ?? 0) >= 1 ? BADGE_COMPLETED : BADGE_IN_PROGRESS">
							<div class="badges__art">
								<img v-if="lifetimeImage(badge)" :src="lifetimeImage(badge)" alt="" class="badges__img">
							</div>
						</BadgeContainer>
						<div class="tw-text-small tw-text-primary tw-text-center">
							<p>{{ badge.challengeName }}</p>
							<p>{{ badge.level ?? 0 }} of {{ badge.achievementData.tiers.length }} badges</p>
						</div>
					</div>
				</div>
				<KvTextLink
					v-kv-track-event="['portfolio', 'click', 'impact-badges-how-to-earn']"
					class="tw-underline tw-self-start"
					data-testid="impact-badges-how-to-earn"
					@click="lightboxOpen = true"
				>
					How to earn lifetime badges
				</KvTextLink>
			</div>

			<div class="tw-flex tw-flex-col tw-gap-1.5">
				<div class="tw-flex tw-items-center tw-justify-between tw-gap-1">
					<h4 class="tw-text-label tw-text-primary">
						Event badges
					</h4>
					<span class="tw-text-caption tw-text-tertiary" data-testid="impact-badges-event-count">
						{{ counts.eventEarned }} earned
					</span>
				</div>
				<div v-if="eventBadges.length" class="badges__grid">
					<div
						v-for="badge in eventBadges"
						:key="badge.id"
						class="badges__tile"
						data-testid="impact-badges-event-tile"
					>
						<div class="badges__art">
							<img
								v-if="badge.contentfulData?.[0]?.imageUrl"
								:src="badge.contentfulData[0].imageUrl"
								alt=""
								class="badges__img"
							>
						</div>
						<div class="tw-text-small tw-text-primary tw-text-center">
							<p>{{ badge.challengeName }}</p>
							<p>Earned</p>
						</div>
					</div>
				</div>
				<p v-else class="tw-text-small tw-text-secondary">
					You haven't earned any event badges yet.
				</p>
			</div>
		</div>
		<ImpactBadgesLightbox :visible="lightboxOpen" :levels="levels || []" @close="lightboxOpen = false" />
	</ImpactSectionCard>
</template>

<script setup>
import { computed, ref } from 'vue';
import { mdiChevronRight, mdiStar } from '@mdi/js';
import {
	KvLoadingPlaceholder, KvLoadingText, KvMaterialIcon, KvTextLink,
} from '@kiva/kv-components';
import BadgeContainer from '#src/components/MyKiva/BadgeContainer';
import ImpactBadgesLightbox from '#src/components/Portfolio/ImpactStats/ImpactBadgesLightbox';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import { BADGE_COMPLETED, BADGE_IN_PROGRESS } from '#src/composables/useBadgeModal';
import useBadgeData from '#src/composables/useBadgeData';
import useImpactBadges from '#src/composables/useImpactBadges';
import useImpactStats from '#src/composables/useImpactStats';

defineOptions({ name: 'ImpactBadgesCard' });

const {
	lifetimeBadges, eventBadges, counts, levels, loading, error,
} = useImpactBadges();
const { livesTouched } = useImpactStats();
const { getTierBadgeDataByLevel } = useBadgeData();

const lightboxOpen = ref(false);

const isEmpty = computed(() => livesTouched.value === 0);
const showLoading = computed(() => !isEmpty.value && loading.value);
const showError = computed(() => !isEmpty.value && (error.value || (!loading.value && !lifetimeBadges.value)));
const showCount = computed(() => !isEmpty.value && (loading.value || !!counts.value));

const lifetimeImage = badge => getTierBadgeDataByLevel(badge, badge.level || 1)?.contentfulData?.imageUrl;
</script>

<style lang="postcss" scoped>
.badges__grid {
	grid-template-columns: repeat(2, minmax(0, 1fr));

	@apply tw-grid tw-gap-1;
}

.badges__tile {
	@apply tw-flex tw-flex-col tw-items-center tw-gap-0.5 tw-p-1 tw-rounded-md tw-bg-tertiary;
}

.badges__skeleton-tile {
	height: 7.5rem;

	@apply tw-rounded-md;
}

.badges__art {
	@apply tw-flex tw-items-center tw-justify-center tw-w-7 tw-h-7;
}

.badges__img {
	@apply tw-max-w-full tw-max-h-full;
}

@screen md {
	.badges__grid {
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
	}
}

@screen lg {
	.badges__grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
}
</style>
