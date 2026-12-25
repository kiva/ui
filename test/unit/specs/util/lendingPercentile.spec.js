import { getNextPercentileStep } from '#src/util/lendingPercentile';

const data = (percentile, percentileNext25, threshold, nextPercentileThreshold) => ({
	percentile, percentileNext25, threshold, nextPercentileThreshold,
});

describe('getNextPercentileStep', () => {
	it('steps $25 when one more share moves the lender up', () => {
		expect(getNextPercentileStep(237, data(80, 82, 225, 245)))
			.toEqual({
				amountToNext: 25, nextPercentile: 82, progressMin: 225, progressMax: 262,
			});
	});

	it('counts from the amount lent, not the bottom of the band, when $25 is not enough', () => {
		expect(getNextPercentileStep(1010, data(94, 94, 900, 1050)))
			.toEqual({
				amountToNext: 40, nextPercentile: 95, progressMin: 900, progressMax: 1050,
			});
	});

	it('rounds a part-dollar gap up', () => {
		expect(getNextPercentileStep(1010.5, data(94, 94, 900, 1050)).amountToNext).toBe(40);
	});

	it('reads a fractional percentile as the percentile reached', () => {
		expect(getNextPercentileStep(1010, data(94.6, 94.6, 900, 1050)).nextPercentile).toBe(95);
	});

	it('uses the $25 response when nothing was lent', () => {
		expect(getNextPercentileStep(0, data(30, 50, 25, 30)))
			.toEqual({
				amountToNext: 25, nextPercentile: 30, progressMin: 0, progressMax: 25,
			});
	});

	it.each([
		['at the 99th percentile', 5000, data(99, 99, 3100, 3100)],
		['when the next threshold is not above this one', 400, data(90, 90, 400, 400)],
		['without data', 400, null],
		['when $25 ranks nobody', 0, data(0, 0, 0, 0)],
	])('has no next step %s', (_, amount, percentileData) => {
		expect(getNextPercentileStep(amount, percentileData)).toBeNull();
	});
});
