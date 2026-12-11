import { trackAdsLandingPageExperiment } from '#src/util/experiment/adsLandingPageExperiment';

describe('adsLandingPageExperiment.js', () => {
	describe('trackAdsLandingPageExperiment', () => {
		it('reports the version when the visitor arrives from the experiment link', () => {
			const trackEvent = vi.fn();

			trackAdsLandingPageExperiment({ utm_source: 'ad', setuiab: 'ads_landing_page.b' }, trackEvent);

			expect(trackEvent).toHaveBeenCalledTimes(1);
			expect(trackEvent).toHaveBeenCalledWith('event-tracking', 'EXP-MP-3650-Dec2026', 'b');
		});

		it('reports nothing when the visitor arrives without the experiment link', () => {
			const trackEvent = vi.fn();

			trackAdsLandingPageExperiment({ utm_source: 'ad', setuiab: 'other_experiment.b' }, trackEvent);
			trackAdsLandingPageExperiment({}, trackEvent);

			expect(trackEvent).not.toHaveBeenCalled();
		});
	});
});
