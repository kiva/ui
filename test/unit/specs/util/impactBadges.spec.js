import {
	LIFETIME_BADGE_ORDER,
	getBadgeCounts,
	getBadgeLevels,
	getEventBadges,
	getLifetimeBadges,
} from '#src/util/impactBadges';

const TARGETS = [2, 3, 5, 10, 20, 50, 100];

const badge = (id, level, tierCount = 7) => ({
	id,
	level,
	achievementData: {
		tiers: TARGETS.slice(0, tierCount).map((target, i) => ({ level: i + 1, target })),
	},
});

const completed = (id, earnedAtDate, level = 0) => ({ id, earnedAtDate, level });

describe('impactBadges', () => {
	it('orders lifetime badges women, refugees, basic needs, U.S., climate', () => {
		const input = [
			badge('climate-action', 0),
			badge('us-economic-equality', 0),
			badge('basic-needs', 0),
			badge('refugee-equality', 0),
			badge('womens-equality', 0),
		];
		expect(getLifetimeBadges(input).map(b => b.id)).toEqual(LIFETIME_BADGE_ORDER);
		expect(LIFETIME_BADGE_ORDER).toEqual([
			'womens-equality', 'refugee-equality', 'basic-needs', 'us-economic-equality', 'climate-action',
		]);
	});

	it('skips event badges and missing lifetime badges', () => {
		const input = [
			badge('equity', 0),
			badge('womens-equality', 1),
			badge('basic-needs', 1),
			badge('us-economic-equality', 1),
			badge('climate-action', 1),
		];
		expect(getLifetimeBadges(input).map(b => b.id)).toEqual([
			'womens-equality', 'basic-needs', 'us-economic-equality', 'climate-action',
		]);
	});

	it('lists earned event badges oldest first', () => {
		const input = [
			completed('iwd-2024-challenge', '2024-03-08T00:00:00Z'),
			completed('equity', '2020-01-01T00:00:00Z'),
		];
		expect(getEventBadges(input).map(b => b.id)).toEqual(['equity', 'iwd-2024-challenge']);
	});

	it('leaves tiered completions out of the event list', () => {
		const input = [
			completed('womens-equality', '2023-01-01T00:00:00Z', 2),
			completed('equity', '2020-01-01T00:00:00Z'),
		];
		expect(getEventBadges(input).map(b => b.id)).toEqual(['equity']);
	});

	it('leaves a completed tiered badge outside the five out of the event list', () => {
		const input = [
			{ ...badge('new-cause', 2), earnedAtDate: '2023-01-01T00:00:00Z' },
			completed('equity', '2020-01-01T00:00:00Z'),
		];
		expect(getEventBadges(input).map(b => b.id)).toEqual(['equity']);
	});

	it('counts levels, tiers and event badges', () => {
		const lifetime = [badge('a', 3), badge('b', 1), badge('c', undefined), badge('d', 2), badge('e', 0)];
		const events = [completed('equity', '2020-01-01'), completed('iwd-2024-challenge', '2024-03-08')];
		expect(getBadgeCounts(lifetime, events)).toEqual({
			lifetimeEarned: 6, lifetimeTotal: 35, eventEarned: 2, earned: 8, total: 37,
		});
	});

	it('counts 28 lifetime badges when the data has four causes', () => {
		const lifetime = [badge('a', 0), badge('b', 0), badge('c', 0), badge('d', 0)];
		expect(getBadgeCounts(lifetime, []).lifetimeTotal).toBe(28);
	});

	it('reads the levels from the first lifetime badge', () => {
		expect(getBadgeLevels([badge('a', 1), badge('b', 2, 3)])).toEqual([
			{ level: 1, target: 2 }, { level: 2, target: 3 }, { level: 3, target: 5 }, { level: 4, target: 10 },
			{ level: 5, target: 20 }, { level: 6, target: 50 }, { level: 7, target: 100 },
		]);
	});

	it('returns no levels without lifetime badges', () => {
		expect(getBadgeLevels([])).toEqual([]);
	});
});
