<template>
	<AsyncPortfolioSection
		@visible="fetchUserAchievementProgress"
		class="goal-entrypoint !tw-p-2 md:!tw-p-1"
	>
		<div class="goal-entrypoint__band tw-rounded tw-bg-secondary tw-p-2">
			<div class="tw-flex tw-flex-col tw-items-center tw-gap-2 tw-text-center md:tw-flex-row md:tw-text-left">
				<GoalIllustration
					aria-hidden="true"
					class="goal-entrypoint__illustration tw-w-15 md:tw-w-12.5 tw-h-auto tw-shrink-0"
				/>
				<div class="tw-flex tw-flex-col tw-gap-0.5 tw-flex-1 tw-w-full">
					<KvLoadingPlaceholder
						v-if="loading"
						class="!tw-w-full !tw-h-2.5"
					/>
					<h3
						v-else
						v-html="title"
						class="tw-text-title"
					></h3>
					<p v-html="subtitle"></p>
				</div>
				<KvButton
					variant="secondary"
					class="tw-w-full md:tw-w-auto md:tw-shrink-0"
					@click="goToGoalPage"
				>
					{{ goalCopy.buttonSetGoal(goalYear) }}
				</KvButton>
			</div>
		</div>
	</AsyncPortfolioSection>
</template>

<script setup>
import {
	onMounted, computed, inject, ref
} from 'vue';
import logReadQueryError from '#src/util/logReadQueryError';
import { KvButton, KvLoadingPlaceholder } from '@kiva/kv-components';
import { useRouter } from 'vue-router';
import userAchievementProgressQuery from '#src/graphql/query/userAchievementProgress.graphql';
import useGoalData from '#src/composables/useGoalData';
import goalCopy from '#src/util/goalCopy';
import useGoalNow from '#src/composables/useGoalNow';
import { GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';
import GoalIllustration from '#src/assets/images/goals/goal-signup-illustration.svg';
import AsyncPortfolioSection from './AsyncPortfolioSection';

const { getCategoryLoansLastYear, getSupportAllLoanCountByYear } = useGoalData();
const goalDefaultCategoryExp = inject(GOAL_DEFAULT_CATEGORY_EXP_STATE, null);
const chooseAsIGoDefault = computed(() => Boolean(goalDefaultCategoryExp?.chooseAsIGoDefault));

const $kvTrackEvent = inject('$kvTrackEvent');
const apollo = inject('apollo');
const loading = ref(true);
const router = useRouter();
const { goalNow, goalYear, lastGoalYear } = useGoalNow();
// Loans last year in the visitor's default category: women, or choose as I go
const loansLastYear = ref(0);

const title = computed(() => (
	goalCopy.titleGoalSignupLastYear(loansLastYear.value, {
		chooseAsIGoDefault: chooseAsIGoDefault.value,
		date: goalNow.value,
	})
));
const subtitle = computed(() => goalCopy.subtitleNoGoalYetEntrypoint(goalNow.value));

const goToGoalPage = () => {
	$kvTrackEvent('portfolio', 'click', 'set-goal-portfolio');
	router.push('/goal-setting');
};

const fetchUserAchievementProgress = async () => {
	if (chooseAsIGoDefault.value) {
		loansLastYear.value = await getSupportAllLoanCountByYear(lastGoalYear.value, 'cache-first') ?? 0;
		loading.value = false;
		return;
	}
	try {
		const { data } = await apollo.query({
			query: userAchievementProgressQuery,
			variables: { year: lastGoalYear.value },
			fetchPolicy: 'network-only',
		});
		const tieredAchievements = data.userAchievementProgress?.tieredLendingAchievements ?? [];
		loansLastYear.value = getCategoryLoansLastYear(tieredAchievements);
		loading.value = false;
	} catch (error) {
		logReadQueryError(error, 'PortfolioGoalEntrypoint fetchUserAchievementProgress');
		loading.value = false;
	}
};

onMounted(() => {
	$kvTrackEvent('portfolio', 'view', 'set-a-goal-portfolio');
});
</script>

<style lang="postcss" scoped>
/* The texture tiles at half its pixel size so the speckles stay crisp on 2x screens. */
.goal-entrypoint__band {
	background-image:
		url('/src/assets/images/goals/goal-signup-shapes-mobile.svg'),
		url('/src/assets/images/goals/goal-signup-texture.webp');
	background-repeat: no-repeat, repeat;
	background-position: center bottom -200px, 0 0;
	background-size: auto, 400px auto;
}

@screen md {
	.goal-entrypoint__band {
		background-image:
			url('/src/assets/images/goals/goal-signup-shapes-desktop.svg'),
			url('/src/assets/images/goals/goal-signup-texture.webp');
		background-position: left 0 bottom -247px, 0 0;
	}
}
</style>
