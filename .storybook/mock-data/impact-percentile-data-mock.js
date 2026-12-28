const myLendingStats = lendingStats => ({ my: { id: 1, lendingStats: { id: 1, ...lendingStats } } });

export const loanStatsByYearResult = amount => myLendingStats({
	loanStatsByYear: { amount: amount.toFixed(2), count: Math.ceil(amount / 25) },
});

export const lifetimePercentileResult = percentile => myLendingStats({ amountLentPercentile: percentile });

export const percentilePerYearResult = ({
	percentile, percentileNext25, threshold, nextPercentileThreshold,
}) => ({
	lend: {
		percentilePerYear: {
			percentile, percentileNext25, threshold, nextPercentileThreshold,
		},
	},
});
