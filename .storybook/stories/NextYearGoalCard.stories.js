import { computed, provide, ref } from 'vue';
import { useRouter } from 'vue-router';
import MyKivaNextYearGoalCard from '#src/components/MyKiva/NextYearGoalCard.vue';

export default {
	title: 'MyKiva/MyKivaNextYearGoalCard',
	component: MyKivaNextYearGoalCard,
	argTypes: {
		showPill: { control: 'boolean' },
		layout: { control: 'select', options: ['stacked', 'responsive'] },
		width: { control: 'number' },
	},
};

const story = (args = {}, { goalDate = null } = {}) => {
	const mergedArgs = {
		loading: false,
		...args,
	};
	const template = storyArgs => ({
		components: { MyKivaNextYearGoalCard },
		setup() {
			// The card reads the ?goalDate QA override from the route, so a story pins "today" by
			// setting it on Storybook's in-memory router and mounting the card once that has applied.
			const router = useRouter();
			const routeReady = ref(false);
			router.replace({ query: goalDate ? { goalDate } : {} })
				.finally(() => { routeReady.value = true; });

			const goalProgressPercentage = computed(() => {
				const target = storyArgs?.userGoal?.target || 0;
				const progress = storyArgs?.goalProgress || 0;
				if (!target) return 0;
				return Math.min(Math.round((progress / target) * 100), 100);
			});
			const componentArgs = computed(() => {
				const { height, width, ...nextArgs } = storyArgs;
				return nextArgs;
			});
			const cardStyle = computed(() => (
				storyArgs?.height ? { height: `${storyArgs.height}px` } : {}
			));
			const wrapperStyle = computed(() => ({ width: `${storyArgs?.width || 379}px` }));

			provide('goalData', {
				getCtaHref: () => '/lend/filter',
				getGoalDisplayName: () => 'women',
				goalProgressPercentage,
				setHideGoalCardPreference: () => Promise.resolve(),
			});
			provide('$kvTrackEvent', () => {});

			return {
				cardStyle,
				componentArgs,
				routeReady,
				wrapperStyle,
			};
		},
		template: `
			<div :style="wrapperStyle">
				<MyKivaNextYearGoalCard v-if="routeReady" v-bind="componentArgs" :style="cardStyle" />
			</div>
		`,
	});
	template.args = mergedArgs;
	return template;
};

export const Default = story({
	prevYearLoans: 5,
	userGoal: null,
});

// The MyKiva row stretches every card to its tallest sibling. The sign up card hands that spare
// height to the illustration panel: the globe rises with it and the woman illustration stays the
// same size, centred. `width` and `height` pin the card to the row the design covers (336 px wide
// cards at three row heights).

/** Row as tall as the card itself: the panel keeps its content height. */
export const NoGoalShortRow = story({
	prevYearLoans: 5,
	userGoal: null,
	width: 336,
	height: 361,
});

/** A slightly taller sibling: the panel grows by that difference. */
export const NoGoalMediumRow = story({
	prevYearLoans: 5,
	userGoal: null,
	width: 336,
	height: 380,
});

/** The tallest row the design covers. */
export const NoGoalTallRow = story({
	prevYearLoans: 5,
	userGoal: null,
	width: 336,
	height: 426,
});

export const UserGoalWithoutProgress = story({
	prevYearLoans: 8,
	userGoal: {
		target: 10,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 0,
});

export const UserGoalWithProgress = story({
	prevYearLoans: 8,
	userGoal: {
		target: 10,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 2,
});

export const UserGoalWithHalfProgress = story({
	prevYearLoans: 8,
	userGoal: {
		target: 10,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 5,
});

export const UserGoalAlmostCompleted = story({
	prevYearLoans: 8,
	userGoal: {
		target: 10,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 8,
});

export const UserGoalCompleted = story({
	prevYearLoans: 8,
	userGoal: {
		target: 10,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 10,
});

export const ThreeDigitsGoalLoans = story({
	prevYearLoans: 100,
	userGoal: {
		target: 101,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 100,
});

export const FourDigitsGoalLoans = story({
	prevYearLoans: 1000,
	userGoal: {
		target: 9089,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 9087,
});

export const FiveDigitsGoalLoans = story({
	prevYearLoans: 10000,
	userGoal: {
		target: 90890,
		category: 'ID_WOMENS_EQUALITY',
	},
	goalProgress: 90870,
});

// A 2026 goal started in February; the countdown states below pin "today" via goalDate.
const inWindowGoal = {
	target: 10,
	category: 'ID_WOMENS_EQUALITY',
	dateStarted: '2026-02-01T12:00:00.000Z',
};

/** Nov 15 → "47 days left!" under the title. */
export const UserGoalDaysLeft = story({
	prevYearLoans: 8,
	userGoal: inWindowGoal,
	goalProgress: 2,
}, { goalDate: '2026-11-15' });

/** Dec 31 → singular "1 day left!". */
export const UserGoalLastDayLeft = story({
	prevYearLoans: 8,
	userGoal: inWindowGoal,
	goalProgress: 8,
}, { goalDate: '2026-12-31' });

/** Completed goal inside the window → no countdown. */
export const UserGoalCompletedInWindow = story({
	prevYearLoans: 8,
	userGoal: inWindowGoal,
	goalProgress: 10,
}, { goalDate: '2026-11-15' });
