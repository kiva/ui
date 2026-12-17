<template>
	<div
		class="
			tw-rounded md:tw-rounded-xl tw-bg-white tw-shadow-lg
			tw-p-2.5 tw-py-2.5 md:tw-px-2.5 md:tw-py-4 tw-overflow-hidden"
	>
		<KvLoadingPlaceholder v-if="loading" class="!tw-h-9 !tw-rounded" />
		<div v-else>
			<!-- Goal in progress content -->
			<KvUserAvatar
				:lender-image-url="loanImageUrl"
				class="tw-mx-auto tw-w-6 tw-h-6 tw-mb-1"
			/>
			<h2 v-html="moduleTitle" class="tw-text-headline tw-text-center tw-my-2" style="line-height: 1.25;"></h2>
			<GoalInProgressArt
				role="img"
				aria-label="hands holding a heart inside a progress ring"
				class="tw-block md:tw-hidden tw-mx-auto tw-max-w-full tw-h-auto tw-mb-1.5"
			/>
			<GoalInProgressArtDesktop
				role="img"
				aria-label="hands holding a heart inside a progress ring"
				class="tw-hidden md:tw-block tw-mx-auto tw-mt-4 tw-mb-3.5"
			/>
			<KvButton class="text-copy-centering tw-w-full tw-items-center tw-my-0.5" @click="handleSeeProgressClicked">
				See my progress
				<KvMaterialIcon :icon="mdiArrowRight" class="tw-ml-0.5" />
			</KvButton>
		</div>
	</div>
</template>

<script setup>
import { computed, inject } from 'vue';
import {
	KvLoadingPlaceholder,
	KvButton,
	KvMaterialIcon,
	KvUserAvatar,
} from '@kiva/kv-components';
import { mdiArrowRight } from '@mdi/js';
import { ID_SUPPORT_ALL } from '#src/composables/useBadgeData';
import useGoalData from '#src/composables/useGoalData';
import GoalInProgressArt from '#src/assets/images/thanks-page/goal-in-progress.svg';
import GoalInProgressArtDesktop from '#src/assets/images/thanks-page/goal-in-progress-desktop.svg';

const $kvTrackEvent = inject('$kvTrackEvent');

const { getGoalDisplayName } = useGoalData({});

const props = defineProps({
	loading: {
		type: Boolean,
		default: false,
	},
	isOptedIn: {
		type: Boolean,
		default: false,
	},
	loan: {
		type: Object,
		default: () => ({}),
	},
	currentGoal: {
		type: Object,
		default: null,
	},
	targetLoansAmount: {
		type: Number,
		default: 0,
	},
});

const loanImageUrl = computed(() => props.loan?.image?.url ?? '');

const goalDisplayName = computed(() => {
	const category = props.currentGoal?.category || '';
	return category ? getGoalDisplayName(props.targetLoansAmount, category) : '';
});

const moduleTitle = computed(() => {
	let title = '';
	if (props.isOptedIn) {
		title += 'Thank you!<br />';
	}

	if (props.targetLoansAmount > 0) {
		const category = props.currentGoal?.category;
		const count = props.targetLoansAmount;
		const name = goalDisplayName.value;
		if (category === ID_SUPPORT_ALL) {
			title += `You're making progress towards your goal of making ${count} loans this year.`;
		} else if (name.endsWith('loans')) {
			title += `You're making progress towards your goal of making ${count} ${name} this year.`;
		} else {
			title += `You're making progress towards your goal of making ${count} loans to ${name} this year.`;
		}
		return title;
	}

	return title;
});

const handleSeeProgressClicked = () => {
	const CLICK_EVENT_ACTION = 'click';
	const EVENT_CATEGORY = 'post-checkout';
	$kvTrackEvent(
		EVENT_CATEGORY,
		CLICK_EVENT_ACTION,
		'continue-to-my-kiva',
		'signed-in',
		'see-my-progress'
	);
	window.location = '/mykiva';
};
</script>

<style lang="postcss" scoped>
.text-copy-centering :deep(span) {
	@apply tw-flex;
}
</style>
