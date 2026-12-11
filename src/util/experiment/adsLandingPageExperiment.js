export const ADS_LANDING_PAGE_EXPERIMENT_KEY = 'ads_lp_vs_bp';
export const ADS_LANDING_PAGE_EXPERIMENT_TRACKING_LABEL = 'EXP-MP-3650-Dec2026';
export const ADS_LANDING_PAGE_EXPERIMENT_COOKIE = 'kvexp_landing_version';

// Only the live-loan experiment link sets this cookie, so other visitors are not counted
export function trackAdsLandingPageExperiment(cookieStore, trackEvent) {
	const versionPrefix = `${ADS_LANDING_PAGE_EXPERIMENT_KEY}.`;
	const assignment = cookieStore?.get(ADS_LANDING_PAGE_EXPERIMENT_COOKIE);
	if (!assignment?.startsWith(versionPrefix)) return;

	// Removed so a reload or a later page does not count the visitor again
	cookieStore.remove(ADS_LANDING_PAGE_EXPERIMENT_COOKIE, { path: '/' });
	trackEvent('event-tracking', ADS_LANDING_PAGE_EXPERIMENT_TRACKING_LABEL, assignment.slice(versionPrefix.length));
}
