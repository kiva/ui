<template>
	<ImpactSectionCard
		title="Your first loan on Kiva"
		:loading="loading"
		:error="error"
		data-testid="impact-first-loan"
	>
		<template #subtitle>
			<template v-if="loan">
				You lent to <span class="data-hj-suppress">{{ loan.name }}</span>
				<template v-if="lentDate">
					on <span data-testid="impact-first-loan-date">{{ lentDate }}</span>
				</template>
			</template>
		</template>
		<template #loading>
			<div class="tw-flex tw-flex-col tw-gap-2" data-testid="impact-first-loan-loading">
				<div class="first-loan__photo tw-rounded-md tw-overflow-hidden">
					<KvLoadingPlaceholder />
				</div>
				<div class="tw-flex tw-flex-col tw-gap-1">
					<KvLoadingText />
					<KvLoadingText />
					<KvLoadingText class="tw-w-1/2" />
				</div>
			</div>
		</template>

		<div v-if="loan" class="tw-flex tw-flex-col tw-gap-2">
			<div
				class="first-loan__photo tw-relative tw-flex tw-items-center tw-rounded-md tw-overflow-hidden
					tw-bg-gray-100"
			>
				<KvBorrowerImage
					:alt="`Photo of ${loan.name}`"
					:aspect-ratio="0.7"
					:default-image="{ width: 336 }"
					:hash="loan.image?.hash ?? ''"
					:images="PHOTO_SIZES"
					:photo-path="photoPath"
					class="tw-shrink-0 tw-h-full"
				/>
				<div
					class="first-loan__caption tw-absolute tw-inset-x-0 tw-bottom-0 tw-flex tw-flex-col tw-justify-end
						tw-gap-0.5 tw-p-2 tw-text-white"
				>
					<p class="tw-text-label data-hj-suppress" data-testid="impact-first-loan-name">
						{{ loan.name }}
					</p>
					<p
						v-if="location"
						class="first-loan__location tw-text-caption"
						data-testid="impact-first-loan-location"
					>
						{{ location }}
					</p>
				</div>
			</div>
			<div class="tw-flex tw-flex-col tw-items-start tw-gap-1">
				<KvLoanUse
					v-if="loan.use"
					:name="loan.name"
					:status="loan.status"
					:use="loan.use"
					:why-special="loan.whySpecial ?? ''"
					:anonymization-level="loan.anonymizationLevel"
					hide-loan-amount
					use-indicative-help-text
					class="tw-text-caption tw-text-secondary"
					data-testid="impact-first-loan-use"
				/>
				<KvTextLink
					v-kv-track-event="['portfolio', 'click', 'impact-first-loan-read-more']"
					:to="`/lend/${loan.id}`"
					:icon="mdiChevronRight"
					class="tw-underline"
					data-testid="impact-first-loan-read-more"
				>
					Read more
				</KvTextLink>
			</div>
			<div v-if="tags.length" class="tw-flex tw-flex-wrap tw-gap-0.5">
				<KvPill
					v-for="tag in tags"
					:key="tag"
					variant="muted"
					size="small"
					data-testid="impact-first-loan-tag"
				>
					{{ tag }}
				</KvPill>
			</div>
		</div>
	</ImpactSectionCard>
</template>

<script setup>
import { computed, inject, watch } from 'vue';
import { mdiChevronRight } from '@mdi/js';
import {
	KvBorrowerImage, KvLoadingPlaceholder, KvLoadingText, KvLoanUse, KvPill, KvTextLink,
} from '@kiva/kv-components';
import ImpactSectionCard from '#src/components/Portfolio/ImpactStats/ImpactSectionCard';
import useImpactFirstLoan from '#src/composables/useImpactFirstLoan';
import { formatInKivaServerTimezone } from '#src/util/dateUtils';

defineOptions({ name: 'ImpactFirstLoanCard' });

const emit = defineEmits([
	// The lender has no first loan that can be shown
	'empty',
]);

const PHOTO_SIZES = [
	{ width: 336, viewSize: 1024 },
	{ width: 960, viewSize: 734 },
	{ width: 672, viewSize: 416 },
	{ width: 376 },
];

const { photoPath } = inject('$appConfig');

const {
	loan, loanedOn, loading, error,
} = useImpactFirstLoan();

const lentDate = computed(() => formatInKivaServerTimezone(loanedOn.value, {
	month: 'long',
	day: 'numeric',
	year: 'numeric',
}));

const location = computed(() => {
	const { city, country } = loan.value?.geocode ?? {};
	return [city, country?.name].filter(Boolean).join(', ');
});

const tags = computed(() => {
	const names = [loan.value?.sector?.name, loan.value?.activity?.name].filter(Boolean);
	return [...new Set(names)];
});

watch(() => !loading.value && !error.value && !loan.value, isEmpty => {
	if (isEmpty) {
		emit('empty');
	}
}, { immediate: true });
</script>

<style lang="postcss" scoped>
.first-loan__photo {
	height: max(220px, 45vw);
}

@screen lg {
	.first-loan__photo {
		height: 220px;
	}
}

/* The image server keeps the photo's own proportions, which KvBorrowerImage would letterbox */
.first-loan__photo :deep(img) {
	object-fit: cover;
}

.first-loan__caption {
	height: 120px;
	background: linear-gradient(to bottom, rgb(0 0 0 / 0%), rgb(0 0 0 / 72%));
}

.first-loan__location {
	opacity: 0.75;
}
</style>
