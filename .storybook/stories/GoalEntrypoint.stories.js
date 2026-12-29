import GoalEntrypoint from '#src/components/Thanks/SingleVersion/GoalEntrypoint.vue';
import { ref } from 'vue';
import {
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_SUPPORT_ALL,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';
import { GOAL_DATE_COOKIE } from '#src/util/goalDate';
import { createGoalDefaultCategoryExp, GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';
import loanDataMock from '../mock-data/loan-data-mock';
import apolloStoryMixin from '../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../mixins/cookie-store-story-mixin';

const PHOTO_PATH = 'https://www.kiva.org/img/';
const baseLoan = loanDataMock[2];

// Card props the recommended-loan step forwards to KvCompactLoanCard.
const baseRecommendLoanCardProps = {
	loan: baseLoan,
	loanId: baseLoan.id,
	photoPath: PHOTO_PATH,
	showTags: true,
	externalLinks: true,
	customLoanDetails: true,
	showLightView: true,
	basketItems: [],
	route: {},
};

const recommendLoanHeaderDetails = ['12 loan goal', 'Women', '2 loans completed'];

export default {
	title: 'MyKiva/GoalEntrypoint',
	component: GoalEntrypoint,
};

const story = (args) => {
	const template = (_args, { argTypes }) => ({
		props: Object.keys(argTypes),
		components: { GoalEntrypoint },
		mixins: [apolloStoryMixin()],
		setup() {
			const kvTrackFunction = () => {};
			return {
				args,
				recommendLoanCardProps: { ...baseRecommendLoanCardProps, kvTrackFunction },
			};
		},
		template: `
			<div style="max-width: 620px;">
				<goal-entrypoint
					v-bind="args"
					:recommend-loan-card-props="recommendLoanCardProps"
				/>
			</div>
		`,
	});
	template.args = args;
	return template;
};

export const Loading = story({
	loading: true,
});

export const NoWomenLoansPastYear = story({
	loading: false,
	totalLoans: 0,
	tieredAchievements: [],
});

export const OneDigitLoans = story({
	loading: false,
	totalLoans: 2,
	categoriesLoanCount: {
		'womens-equality': 2,
	},
});

export const ThreeDigitsLoans = story({
	loading: false,
	totalLoans: 200,
	categoriesLoanCount: {
		'womens-equality': 200,
	},
});

// Recommended-loan step (ExpressCheckout) shown after the goal is set.
export const RecommendedLoanExpressCheckout = story({
	loading: false,
	showRecommendLoanAfterGoalView: true,
	hasRecommendedLoans: true,
	loadedSetData: true,
	recommendLoanHeaderDetails,
});

// Recommended loan already in the basket — footer shows the checkout CTA.
export const RecommendedLoanInBasket = story({
	loading: false,
	showRecommendLoanAfterGoalView: true,
	hasRecommendedLoans: true,
	loadedSetData: true,
	recommendLoanHeaderDetails,
	recommendLoanIsInBasket: true,
});

// Goal sign-up title by category, January through March

const GOAL_CATEGORIES = {
	women: { badgeId: ID_WOMENS_EQUALITY, name: 'Women' },
	chooseAsIGo: { badgeId: ID_SUPPORT_ALL, name: 'Choose as I go' },
	climate: { badgeId: ID_CLIMATE_ACTION, name: 'Climate Action' },
	refugees: { badgeId: ID_REFUGEE_EQUALITY, name: 'Refugees' },
	us: { badgeId: ID_US_ECONOMIC_EQUALITY, name: 'U.S. Entrepreneurs' },
};

const LOANS_LAST_YEAR = 18;
const GOAL_DATE = '2027-02-01';
const LAST_GOAL_YEAR = Number(GOAL_DATE.slice(0, 4)) - 1;
const lastYearAchievements = [
	{ id: ID_WOMENS_EQUALITY, progressForYear: LOANS_LAST_YEAR },
	{ id: ID_CLIMATE_ACTION, progressForYear: 3 },
	{ id: ID_US_ECONOMIC_EQUALITY, progressForYear: 2 },
];

// withSwitcher stands in for the page's category picker
const categoryTitleStory = ({
	category,
	chooseAsIGoDefault = false,
	hasHistory = true,
	withSwitcher = false,
}) => {
	const template = () => ({
		components: { GoalEntrypoint },
		mixins: [
			// Forces the January through March copy
			cookieStoreStoryMixin({ cookies: { [GOAL_DATE_COOKIE]: GOAL_DATE } }),
		],
		provide: {
			// Skips exposure tracking
			[GOAL_DEFAULT_CATEGORY_EXP_STATE]: Object.assign(createGoalDefaultCategoryExp(), {
				tracked: true,
				chooseAsIGoDefault,
			}),
			// Choose as I go reads its loan totals here
			apollo: {
				...apolloStoryMixin().provide.apollo,
				query: ({ variables }) => Promise.resolve({
					data: {
						my: {
							id: 1,
							lendingStats: {
								id: 1,
								loanStatsByYear: {
									count: hasHistory && variables?.year === LAST_GOAL_YEAR ? LOANS_LAST_YEAR : 0,
									amount: 0,
								},
							},
						},
					},
				}),
			},
		},
		setup() {
			const selectedCategory = ref(GOAL_CATEGORIES[category]);
			return {
				categories: GOAL_CATEGORIES,
				selectedCategory,
				tieredAchievements: hasHistory ? lastYearAchievements : [],
				withSwitcher,
			};
		},
		template: `
			<div style="max-width: 620px;">
				<div v-if="withSwitcher" class="tw-flex tw-flex-wrap tw-gap-1 tw-mb-2">
					<button
						v-for="(option, key) in categories"
						:key="key"
						class="tw-border tw-rounded tw-px-1"
						:class="{ 'tw-bg-eco-green-1': option.badgeId === selectedCategory.badgeId }"
						@click="selectedCategory = option"
					>
						{{ option.name }}
					</button>
				</div>
				<goal-entrypoint
					:tiered-achievements="tieredAchievements"
					:selected-category="selectedCategory"
				/>
			</div>
		`,
	});
	return template;
};

// Version `a`: Women is the default category
export const TitleLastYearWomenDefault = categoryTitleStory({ category: 'women' });
export const TitleNoHistoryWomenDefault = categoryTitleStory({ category: 'women', hasHistory: false });
export const TitleChangedToClimate = categoryTitleStory({ category: 'climate' });
export const TitleChangedToUsEntrepreneurs = categoryTitleStory({ category: 'us' });
export const TitleChangedToRefugees = categoryTitleStory({ category: 'refugees' });
export const TitleChangedToChooseAsIGo = categoryTitleStory({ category: 'chooseAsIGo' });
export const TitleCategorySwitcher = categoryTitleStory({ category: 'women', withSwitcher: true });

// Version `b`: Choose as I go is the default category
export const TitleLastYearChooseAsIGoDefault = categoryTitleStory({
	category: 'chooseAsIGo',
	chooseAsIGoDefault: true,
});
export const TitleNoHistoryChooseAsIGoDefault = categoryTitleStory({
	category: 'chooseAsIGo',
	chooseAsIGoDefault: true,
	hasHistory: false,
});
export const TitleChangedToWomenChooseAsIGoDefault = categoryTitleStory({
	category: 'women',
	chooseAsIGoDefault: true,
});
export const TitleCategorySwitcherChooseAsIGoDefault = categoryTitleStory({
	category: 'chooseAsIGo',
	chooseAsIGoDefault: true,
	withSwitcher: true,
});
