import ImpactBadgesCard from '#src/components/Portfolio/ImpactStats/ImpactBadgesCard';
import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import {
	impactBadgesAchievements,
	impactBadgesContentful,
	impactBadgesTransactions,
} from '../../../mock-data/impact-badges-data-mock';
import { impactStatsLender } from '../../../mock-data/impact-stats-data-mock';

export default {
	title: 'Portfolio/ImpactStats/ImpactBadgesCard',
};

const events = [
	{ id: 'iwd-2024-challenge', earnedAtDate: '2024-03-08T12:00:00Z[UTC]' },
	{ id: 'equity', earnedAtDate: '2024-02-01T12:00:00Z[UTC]' },
];

const partiallyEarned = {
	'womens-equality': 4,
	'refugee-equality': 2,
	'us-economic-equality': 5,
	'climate-action': 1,
};

const allEarned = Object.fromEntries(
	['womens-equality', 'refugee-equality', 'basic-needs', 'us-economic-equality', 'climate-action']
		.map(id => [id, 7]),
);

const story = ({
	levels = partiallyEarned,
	badgeEvents = events,
	borrowers = 284,
	contentful = impactBadgesContentful(),
	achievements = impactBadgesAchievements({ levels, events: badgeEvents }),
	loadingQueries = [],
	lightboxOpen = false,
} = {}) => {
	const { apollo } = apolloStoryMixin({
		queryResults: {
			impactStats: { my: impactStatsLender({ borrowers }) },
			UserAchievementProgress: achievements,
			contentfulEntries: contentful,
			freshProgressTransactions: impactBadgesTransactions,
		},
		loadingQueries,
	}).provide;
	const template = () => ({
		components: { ImpactBadgesCard },
		mixins: [cookieStoreStoryMixin()],
		// The mixin's readQuery always returns data, which would skip the loading state
		provide: { apollo: loadingQueries.length ? { ...apollo, readQuery: () => null } : apollo },
		mounted() {
			if (!lightboxOpen) return;
			// The link only exists once the lazy queries resolve
			const timer = setInterval(() => {
				const link = this.$el.querySelector('[data-testid="impact-badges-how-to-earn"]');
				if (link) {
					clearInterval(timer);
					link.click();
				}
			}, 100);
		},
		template: '<div style="max-width: 757px;"><impact-badges-card /></div>',
	});
	return template.bind({});
};

const desktop = { viewport: { defaultViewport: 'largeBreakpoint' } };

export const Populated = story();
Populated.parameters = desktop;

export const SomeUnearned = story({ levels: { 'womens-equality': 1 }, badgeEvents: [] });
SomeUnearned.parameters = desktop;

export const AllEarned = story({ levels: allEarned });
AllEarned.parameters = desktop;

export const NoLoans = story({ borrowers: 0 });
NoLoans.parameters = desktop;

export const Loading = story({
	loadingQueries: ['UserAchievementProgress', 'contentfulEntries', 'freshProgressTransactions'],
});
Loading.parameters = desktop;

export const Error = story({
	achievements: {
		userAchievementProgress: {
			...impactBadgesAchievements().userAchievementProgress,
			tieredLendingAchievements: [],
		},
	},
});
Error.parameters = desktop;

export const MissingImage = story({
	contentful: impactBadgesContentful({ withoutImages: ['womens-equality-level-4', 'iwd-2024-challenge'] }),
});
MissingImage.parameters = desktop;

export const LightboxOpen = story({ lightboxOpen: true });
LightboxOpen.parameters = desktop;
