export const RANDOM_POOL_MAX = 20;

// N from a `random_<N>` filter token (capped), or null when absent or below 2
export function getRandomPoolSize(filterString) {
	if (typeof filterString !== 'string') return null;
	const match = filterString.toLowerCase().match(/(?:^|,)random_(\d+)(?=,|$)/);
	const size = match ? parseInt(match[1], 10) : NaN;
	if (!(size >= 2)) return null;
	return Math.min(size, RANDOM_POOL_MAX);
}
