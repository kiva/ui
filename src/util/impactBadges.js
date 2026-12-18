import {
	ID_BASIC_NEEDS,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';
import { defaultBadges } from '#src/util/achievementUtils';

export const LIFETIME_BADGE_ORDER = [
	ID_WOMENS_EQUALITY,
	ID_REFUGEE_EQUALITY,
	ID_BASIC_NEEDS,
	ID_US_ECONOMIC_EQUALITY,
	ID_CLIMATE_ACTION,
];

export const getLifetimeBadges = badges => LIFETIME_BADGE_ORDER
	.map(id => badges?.find(badge => badge.id === id))
	.filter(Boolean);

export const getEventBadges = completedBadges => (completedBadges ?? [])
	.filter(badge => !defaultBadges.includes(badge.id) && !badge.achievementData?.tiers?.length)
	.sort((a, b) => new Date(a.earnedAtDate) - new Date(b.earnedAtDate));

export const getBadgeCounts = (lifetimeBadges, eventBadges) => {
	const lifetimeEarned = lifetimeBadges.reduce((sum, badge) => sum + (badge.level ?? 0), 0);
	const lifetimeTotal = lifetimeBadges.reduce((sum, badge) => sum + (badge.achievementData?.tiers?.length ?? 0), 0);
	const eventEarned = eventBadges.length;

	return {
		lifetimeEarned,
		lifetimeTotal,
		eventEarned,
		earned: lifetimeEarned + eventEarned,
		total: lifetimeTotal + eventEarned,
	};
};

export const getBadgeLevels = lifetimeBadges => (lifetimeBadges[0]?.achievementData?.tiers ?? [])
	.map(({ level, target }) => ({ level, target }));
