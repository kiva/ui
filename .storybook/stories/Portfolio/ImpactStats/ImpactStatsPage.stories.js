import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import kvAuth0StoryMixin from '../../../mixins/kv-auth0-story-mixin';
import {
	impactBadgesAchievements,
	impactBadgesContentful,
	impactBadgesTransactions,
} from '../../../mock-data/impact-badges-data-mock';
import { impactFirstLoan, impactFirstLoanResult } from '../../../mock-data/impact-first-loan-data-mock';
import { impactStatsLender, impactStatsPublicData } from '../../../mock-data/impact-stats-data-mock';
import WwwPageAccount from '#src/components/WwwFrame/WwwPageAccount';
import ImpactStatsLayout from '#src/components/Portfolio/ImpactStats/ImpactStatsLayout';

export default {
	title: 'Portfolio/ImpactStats/ImpactStatsPage',
};

const lender = impactStatsLender();

const givingFundLender = {
	...lender,
	givingFundParticipation: { totalAmount: '1000.00', totalCount: 3 },
	givingFunds: {
		totalCount: 2,
		values: [{ id: 'a', currentAmountDonated: '1000.00' }, { id: 'b', currentAmountDonated: '25.00' }],
	},
};

const sectionResults = {
	UserAchievementProgress: impactBadgesAchievements({
		levels: { 'womens-equality': 4, 'refugee-equality': 2, 'us-economic-equality': 5, 'climate-action': 1 },
		events: [{ id: 'iwd-2024-challenge', earnedAtDate: '2024-03-08T12:00:00Z[UTC]' }],
	}),
	contentfulEntries: impactBadgesContentful(),
	freshProgressTransactions: impactBadgesTransactions,
	impactFirstLoan: impactFirstLoanResult(impactFirstLoan()),
};

const story = my => {
	const template = () => ({
		components: { WwwPageAccount, ImpactStatsLayout },
		mixins: [apolloStoryMixin({ queryResult: { data: { my, ...impactStatsPublicData } }, queryResults: sectionResults }), cookieStoreStoryMixin(), kvAuth0StoryMixin],
		template: `
			<www-page-account
				eyebrow="Your account"
				title="James, here's the impact you've made!"
				subtitle="Your portfolio, milestones, and the borrowers behind every dollar."
			>
				<impact-stats-layout />
			</www-page-account>
		`,
	});
	return template.bind({});
};

export const Desktop = story(lender);
Desktop.parameters = {
	viewport: { defaultViewport: 'largeBreakpoint' },
};

export const DesktopGivingFunds = story(givingFundLender);
DesktopGivingFunds.parameters = {
	viewport: { defaultViewport: 'largeBreakpoint' },
};

export const TabletGivingFunds = story(givingFundLender);
TabletGivingFunds.parameters = {
	viewport: { defaultViewport: 'mediumBreakpoint' },
};
