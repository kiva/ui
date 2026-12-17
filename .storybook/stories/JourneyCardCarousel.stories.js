import JourneyCardCarousel from '#src/components/MyKiva/JourneyCardCarousel.vue';
import { GOAL_DATE_COOKIE } from '#src/util/goalDate';
import {
    badgeWomensEquality,
} from '../mock-data/badge-journey-data-mock';
import { womensJourneySlide, joinTeamSlide } from '../mock-data/my-kiva-slides-mock';

export default {
    title: 'MyKiva/JourneyCardCarousel',
    component: JourneyCardCarousel,
    parameters: {
        chromatic: { viewports: [414, 834, 1440] },
    },
};

const badgesData = [
    badgeWomensEquality
];

const slides = [
    womensJourneySlide,
    joinTeamSlide,
];

const mockUserGoal = {
    category: 'womens-equality',
    target: 10,
};

const mockGoalData = {
    getCtaHref: () => '/lend-by-category/women',
    getGoalDisplayName: (target, category) => {
        if (!target || target > 1) {
            if (category === 'womens-equality') return 'women';
            return 'loans';
        }
        if (category === 'womens-equality') return 'woman';
        return 'loan';
    },
    goalProgressPercentage: { value: 50 },
    setHideGoalCardPreference: () => { },
};

const mockApollo = {
    query: () => Promise.resolve({ data: {} }),
    mutate: () => Promise.resolve({ data: {} }),
};

// The goal clock reads this cookie, so a fixed date keeps the stories off the real calendar.
const cookieStoreAt = goalDate => ({
    get: key => (key === GOAL_DATE_COOKIE ? goalDate : null),
    set: () => { },
});

const story = (args = {}, { goalDate = '2027-06-15' } = {}) => {
    const template = (_args, { argTypes }) => ({
        props: Object.keys(argTypes),
        components: { JourneyCardCarousel },
        setup() { return { args }; },
        provide: {
            goalData: mockGoalData,
            apollo: mockApollo,
            cookieStore: cookieStoreAt(goalDate),
        },
        template: `
			<div style="max-width: 1200px;">
				<journey-card-carousel v-bind="args" />
			</div>
		`,
    });
    template.args = args;
    return template;
};

export const Default = story({ slides, badgesData });

export const AlmostFundedDisabled = story({
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: false,
    inLendingStats: true,
    userGoal: mockUserGoal,
    goalProgress: 10,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
});

export const AlmostFundedBasic = story({
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: true,
    showPostLendingNextStepsCards: true,
    inLendingStats: true,
    userGoal: mockUserGoal,
    goalProgress: 10,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
});

export const AlmostFundedWithGoal = story({
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: true,
    showPostLendingNextStepsCards: true,
    inLendingStats: true,
    userGoal: mockUserGoal,
    goalProgress: 10,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
});

/** Jan-Mar is goal sign up season: the Almost Funded card goes after the achievements. */
export const AlmostFundedInGoalSignupSeason = story({
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: true,
    showPostLendingNextStepsCards: true,
    inLendingStats: true,
    userGoal: mockUserGoal,
    goalProgress: 10,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
}, { goalDate: '2027-02-15' });

export const AlmostFundedNoGoal = story({
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: true,
    showPostLendingNextStepsCards: true,
    inLendingStats: true,
    userGoal: null,
    hideGoalCard: true,
    goalProgress: 0,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
});

const noGoalRow = {
    slides,
    heroBadgeData: badgesData,
    heroTieredAchievements: [],
    slidesNumber: 3,
    showLendingNextStepsCards: true,
    showPostLendingNextStepsCards: true,
    inLendingStats: true,
    userGoal: null,
    hideGoalCard: false,
    goalProgress: 0,
    goalProgressLoading: false,
    userInfo: {},
    lender: { name: 'Test User' },
    loans: [],
};

/** No goal yet: the sign up card leads the row and its shorter siblings stretch to it. */
export const NoGoalSignupCard = story(noGoalRow);

/**
 * A taller sibling (the holiday fundraiser card) sets the row height; the sign up card's
 * illustration panel takes the spare height instead of the copy block.
 */
export const NoGoalSignupCardTallRow = story({
    ...noGoalRow,
    showHolidayFundraiserCard: true,
});

/** Jan-Mar, no goal yet: the sign up card shows last year's loans and the Almost Funded card goes after the achievements. */
export const NoGoalSignupCardInGoalSignupSeason = story(noGoalRow, { goalDate: '2027-02-15' });
