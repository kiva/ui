// @vitest-environment node
import { getRandomPoolSize, RANDOM_POOL_MAX } from '#server/util/live-loan/random-pool';

describe('random-pool', () => {
	describe('getRandomPoolSize', () => {
		it('returns the pool size from a random token', () => {
			expect(getRandomPoolSize('gender_female,random_10')).toBe(10);
		});

		it('reads the token in any letter case and position', () => {
			expect(getRandomPoolSize('RANDOM_5,sector_food')).toBe(5);
		});

		it('caps the pool size at RANDOM_POOL_MAX', () => {
			expect(RANDOM_POOL_MAX).toBe(20);
			expect(getRandomPoolSize('random_50')).toBe(20);
		});

		it('returns null without a usable random token', () => {
			['gender_female', '', undefined, 'random_0', 'random_1', 'random_abc', 'random_10x']
				.forEach(filterString => expect(getRandomPoolSize(filterString)).toBeNull());
		});
	});
});
