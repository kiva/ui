import { getPresetAmount, getPresetPercentages } from '#src/util/donationPresets';

describe('getPresetPercentages', () => {
	it.each([
		[false, [15, 20]],
		[true, [18, 24]],
	])('returns the preset percentages when seasonal is %s', (seasonal, expected) => {
		expect(getPresetPercentages(seasonal)).toEqual(expected);
	});
});

describe('getPresetAmount', () => {
	it.each([
		[25, 15, '3.75'],
		[25, 20, '5.00'],
		[33.33, 15, '5.00'],
		[0, 20, '0.00'],
	])('takes %s at %s%% as %s', (loanTotal, percentage, expected) => {
		expect(getPresetAmount(loanTotal, percentage)).toBe(expected);
	});
});
