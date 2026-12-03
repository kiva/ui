import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import {
	activityNames, impactStatsLender, impactStatsPublicData, sectorNames,
} from '../../../mock-data/impact-stats-data-mock';
import ImpactBreakdownCard from '#src/components/Portfolio/ImpactStats/ImpactBreakdownCard';

export default {
	title: 'Portfolio/ImpactStats/ImpactBreakdownCard',
};

const story = ({ type = 'sector', my, loading = false } = {}) => {
	const { apollo } = apolloStoryMixin({
		queryResult: { data: { my, ...impactStatsPublicData } },
		loading,
	}).provide;
	const template = () => ({
		components: { ImpactBreakdownCard },
		mixins: [cookieStoreStoryMixin()],
		// The mixin's readQuery always returns data, which would skip the loading state
		provide: { apollo: loading ? { ...apollo, readQuery: () => null } : apollo },
		template: `<div style="max-width: 757px;"><impact-breakdown-card type="${type}" /></div>`,
	});
	return template.bind({});
};

const desktop = { viewport: { defaultViewport: 'largeBreakpoint' } };

const everythingLent = impactStatsLender({
	sectorLoans: sectorNames.filter(name => name !== 'Entertainment').map((name, index) => [name, 15 - index]),
});
const everythingLentActivities = impactStatsLender({
	activityLoans: activityNames.filter(name => name !== 'Weaving').reverse().map((name, index) => [name, 15 - index]),
});
const everythingLentGenders = impactStatsLender({
	genderLoans: [['female', 40], ['male', 12], ['nonbinary', 3], ['unspecified', 2]],
});
const noLoans = impactStatsLender({
	sectorLoans: [], activityLoans: [], genderLoans: [], partnerLoans: [],
});

export const Populated = story({ my: impactStatsLender() });
Populated.parameters = desktop;

export const EverythingLent = story({ my: everythingLent });
EverythingLent.parameters = desktop;

export const NoLoans = story({ my: noLoans });
NoLoans.parameters = desktop;

export const Loading = story({ my: impactStatsLender(), loading: true });
Loading.parameters = desktop;

export const Error = story({ my: null });
Error.parameters = desktop;

export const ActivityPopulated = story({ type: 'activity', my: impactStatsLender() });
ActivityPopulated.parameters = desktop;

export const ActivityEverythingLent = story({ type: 'activity', my: everythingLentActivities });
ActivityEverythingLent.parameters = desktop;

export const ActivityNoLoans = story({ type: 'activity', my: noLoans });
ActivityNoLoans.parameters = desktop;

export const ActivityLoading = story({ type: 'activity', my: impactStatsLender(), loading: true });
ActivityLoading.parameters = desktop;

export const ActivityError = story({ type: 'activity', my: null });
ActivityError.parameters = desktop;

export const GenderPopulated = story({ type: 'gender', my: impactStatsLender() });
GenderPopulated.parameters = desktop;

export const GenderEverythingLent = story({ type: 'gender', my: everythingLentGenders });
GenderEverythingLent.parameters = desktop;

export const GenderNoLoans = story({ type: 'gender', my: noLoans });
GenderNoLoans.parameters = desktop;

export const GenderLoading = story({ type: 'gender', my: impactStatsLender(), loading: true });
GenderLoading.parameters = desktop;

export const GenderError = story({ type: 'gender', my: null });
GenderError.parameters = desktop;

export const PartnerPopulated = story({ type: 'partner', my: impactStatsLender() });
PartnerPopulated.parameters = desktop;

export const PartnerDirectLoansOnly = story({ type: 'partner', my: impactStatsLender({ partnerLoans: [[null, 4]] }) });
PartnerDirectLoansOnly.parameters = desktop;

export const PartnerNoLoans = story({ type: 'partner', my: noLoans });
PartnerNoLoans.parameters = desktop;

export const PartnerLoading = story({ type: 'partner', my: impactStatsLender(), loading: true });
PartnerLoading.parameters = desktop;

export const PartnerError = story({ type: 'partner', my: null });
PartnerError.parameters = desktop;
