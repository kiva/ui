export const MAX_PERCENTILE = 99;

export const SHARE_AMOUNT = 25;

export function getNextPercentileStep(amount, percentileData) {
	if (!percentileData) return null;

	const percentile = Math.floor(percentileData.percentile);
	const percentileNext25 = Math.floor(percentileData.percentileNext25);
	const { threshold, nextPercentileThreshold } = percentileData;

	if (amount <= 0) {
		return percentile > 0 ? {
			amountToNext: SHARE_AMOUNT, nextPercentile: percentile, progressMin: 0, progressMax: SHARE_AMOUNT,
		} : null;
	}

	if (percentile >= MAX_PERCENTILE) return null;

	if (percentileNext25 > percentile) {
		return {
			amountToNext: SHARE_AMOUNT,
			nextPercentile: percentileNext25,
			progressMin: threshold,
			progressMax: amount + SHARE_AMOUNT,
		};
	}

	if (nextPercentileThreshold <= threshold) return null;

	return {
		amountToNext: Math.ceil(nextPercentileThreshold - amount),
		nextPercentile: percentile + 1,
		progressMin: threshold,
		progressMax: nextPercentileThreshold,
	};
}
