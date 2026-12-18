<template>
	<KvLightbox
		:visible="visible"
		title="How to earn lifetime badges"
		@lightbox-closed="emit('close')"
	>
		<div class="tw-flex tw-flex-col tw-gap-2.5">
			<p>Lend to a cause to earn its badges.</p>
			<table class="tw-w-full tw-text-left">
				<thead>
					<tr class="tw-border-b tw-border-secondary tw-text-small tw-font-medium">
						<th scope="col" class="tw-w-1/3 tw-pb-0.5 tw-pr-2 tw-font-medium">
							Cause
						</th>
						<th scope="col" class="tw-pb-0.5 tw-font-medium">
							Loans that count
						</th>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="cause in causes"
						:key="cause.id"
						class="tw-border-b tw-border-secondary last:tw-border-b-0"
					>
						<td class="tw-py-0.5 tw-pr-2 tw-align-top">
							<KvTextLink
								v-kv-track-event="['portfolio', 'click', 'impact-badges-cause', cause.id]"
								:href="cause.href"
								class="tw-underline tw-font-medium"
								data-testid="impact-badges-cause-link"
							>
								{{ cause.name }}
							</KvTextLink>
						</td>
						<td class="tw-py-0.5 tw-align-top">
							{{ cause.counts }}
						</td>
					</tr>
				</tbody>
			</table>
			<div class="tw-flex tw-flex-col tw-gap-1">
				<p>Every cause has the same {{ levels.length }} levels.</p>
				<table class="tw-w-full tw-text-left" data-testid="impact-badges-levels">
					<tbody>
						<tr class="tw-border-b tw-border-secondary tw-text-small">
							<th scope="row" class="tw-w-7 tw-pb-0.5 tw-pr-1 tw-font-medium">
								Level
							</th>
							<td v-for="item in levels" :key="item.level" class="tw-pb-0.5 tw-font-medium">
								{{ item.level }}
							</td>
						</tr>
						<tr>
							<th scope="row" class="tw-w-7 tw-pt-0.5 tw-pr-1 tw-text-small tw-font-medium">
								Loans
							</th>
							<td v-for="item in levels" :key="item.level" class="tw-pt-0.5">
								{{ item.target }}
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>
		<template #controls>
			<KvButton
				v-kv-track-event="['portfolio', 'click', 'impact-badges-how-to-earn-close']"
				@click="emit('close')"
			>
				Got it
			</KvButton>
		</template>
	</KvLightbox>
</template>

<script setup>
import { KvButton, KvLightbox, KvTextLink } from '@kiva/kv-components';
import { LIFETIME_BADGE_ORDER } from '#src/util/impactBadges';
import useBadgeData from '#src/composables/useBadgeData';

defineOptions({ name: 'ImpactBadgesLightbox' });

const CAUSES = {
	'womens-equality': { name: 'Women', counts: 'Women' },
	'refugee-equality': { name: 'Refugees', counts: 'Refugees and displaced people' },
	'basic-needs': { name: 'Basic needs', counts: 'Health, housing, water and sanitation' },
	'us-economic-equality': { name: 'U.S. economic equality', counts: 'Borrowers in the U.S. or Puerto Rico' },
	'climate-action': { name: 'Climate', counts: 'Eco-friendly or sustainable agriculture' },
};

defineProps({
	visible: {
		type: Boolean,
		default: false,
	},
	levels: {
		type: Array,
		default: () => [],
	},
});

const emit = defineEmits(['close']);

const { getLoanFindingUrl } = useBadgeData();

const causes = LIFETIME_BADGE_ORDER.map(id => ({ id, ...CAUSES[id], href: getLoanFindingUrl(id) }));
</script>
