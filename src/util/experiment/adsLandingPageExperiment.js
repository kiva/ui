export const ADS_LANDING_PAGE_EXPERIMENT_KEY = 'ads_landing_page';
export const ADS_LANDING_PAGE_EXPERIMENT_TRACKING_LABEL = 'EXP-MP-3650-Dec2026';

// Only the live-loan experiment link adds setuiab for this key, so other visitors are not counted
export function trackAdsLandingPageExperiment(routeQuery, trackEvent) {
	const versionPrefix = `${ADS_LANDING_PAGE_EXPERIMENT_KEY}.`;
	const version = [routeQuery?.setuiab ?? []].flat()
		.find(assignment => assignment?.startsWith(versionPrefix))
		?.slice(versionPrefix.length);

	if (version) {
		trackEvent('event-tracking', ADS_LANDING_PAGE_EXPERIMENT_TRACKING_LABEL, version);
	}
}
