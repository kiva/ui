import numeral from 'numeral';

/**
 * The two suggested tip percentages of the loan total, lower first. The seasonal rate raises both.
 *
 * @param {boolean} seasonal Whether the seasonal tip rate is on
 * @returns {number[]} The lower and higher percentages
 */
export function getPresetPercentages(seasonal) {
	return seasonal ? [18, 24] : [15, 20];
}

/**
 * A percentage of the loan total as a tip, rounded to the cent. Shared by the preset buttons and the
 * donation modal so the two never disagree.
 *
 * @param {number} loanTotal The loans' total
 * @param {number} percentage The tip percentage
 * @returns {string} The amount, such as `3.75`
 */
export function getPresetAmount(loanTotal, percentage) {
	return numeral(loanTotal * (percentage / 100)).format('0.00');
}
