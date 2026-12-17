import { trackAdsLandingPageExperiment } from '#src/util/experiment/adsLandingPageExperiment';

describe('adsLandingPageExperiment.js', () => {
	describe('trackAdsLandingPageExperiment', () => {
		const cookieStoreWith = cookieValue => ({ get: vi.fn(() => cookieValue), remove: vi.fn() });

		it('reports the version once when the visitor arrives from the experiment link', () => {
			const trackEvent = vi.fn();
			const cookieStore = cookieStoreWith('ads_lp_vs_bp.b');

			trackAdsLandingPageExperiment(cookieStore, trackEvent);

			expect(trackEvent).toHaveBeenCalledWith('event-tracking', 'EXP-MP-3650-Dec2026', 'b');
			expect(cookieStore.remove).toHaveBeenCalledWith('kvexp_landing_version', { path: '/' });
		});

		it('reports nothing when the visitor arrives without the experiment link', () => {
			const trackEvent = vi.fn();

			trackAdsLandingPageExperiment(cookieStoreWith(undefined), trackEvent);

			expect(trackEvent).not.toHaveBeenCalled();
		});
	});
});
