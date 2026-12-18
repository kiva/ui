import numeral from 'numeral';

/**
 * Returns whether the provided value is a number
 *
 * @param {*} value The value to check
 * @returns Whether the value is a number
 */
export function isNumber(value) {
	if (value === '' || ['object', 'boolean'].includes(typeof value)) return false;

	return !Number.isNaN(Number(value));
}

/**
 * Parses a GraphQL `Money` value into a JS number.
 *
 * `Money` arrives as a display-formatted string (`'11,621.53'`), so plain
 * coercion mangles it: `Number()` gives `NaN` at 1,000 and up, `parseFloat()`
 * truncates at the comma. Uses `numeral` to match how the rest of the app
 * parses Money.
 *
 * @param {string|number|null|undefined} value The `Money` value to parse
 * @returns {number} The parsed amount, or 0 when it isn't a finite number
 */
export function parseMoney(value) {
	// numeral reads booleans as 1 and passes Infinity through; Money is neither.
	if (typeof value === 'boolean') return 0;

	const parsed = numeral(value).value();

	return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Converts a Money amount to whole cents, so amounts can be compared without floating point drift.
 *
 * @param {string|number|null|undefined} amount The amount to convert
 * @returns {number} The amount in cents
 */
export function toCents(amount) {
	return Math.round(parseMoney(amount) * 100);
}

/**
 * Formats an amount as US dollars, with thousands separators and cents.
 *
 * @param {string|number} amount The amount to format
 * @returns {string} The amount, such as `$1,565.75`
 */
export function formatUsd(amount) {
	return numeral(amount).format('$0,0.00');
}

/**
 * Formats an amount as US dollars, or returns an empty string while it is missing,
 * so a value that has not loaded never reads as $0.00.
 *
 * @param {string|number|null|undefined} amount The amount to format
 * @returns {string} The formatted amount, or an empty string
 */
export function formatUsdIfPresent(amount) {
	return amount == null ? '' : formatUsd(amount);
}

/**
 * Formats an amount as US dollars, or returns an empty string when it is not above zero,
 * so the row it fills can hide.
 *
 * @param {string|number|null|undefined} amount The amount to format
 * @returns {string} The formatted amount, or an empty string
 */
export function formatUsdIfPositive(amount) {
	return parseMoney(amount) > 0 ? formatUsd(amount) : '';
}
