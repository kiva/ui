// The Express server imports this file without a bundler, so the extension is needed
import Alea from './Alea.js'; // eslint-disable-line import/extensions

/**
 * Experiment assignment algorithm for login ID
 *
 * An example json value for the experiment data stored in SettingsManager:
 * {
 *     "name": "TestUiExp",
 *     "distribution": {
 *         "control": 0.5,
 *         "a": 0.2,
 *         "b": 0.3
 *     },
 *     "population": 0.5,
 * }
 *
 * @param {string} experimentKey The key of the experiment
 * @param {Object} param1.distribution An object of the variant weights, where each key is the
 * variant ID and the value is the weight of the variant. The weight must be a number between 0 and 1.
 * @param {number} param1.population A number between 0 and 1 representing the fraction of the population
 * that should be included in the experiment.
 * @param {string|number} loginId The login ID of the current user. This ID can be the user or visitor ID.
 * @returns {string|number} Returns a variant ID of the experiment
 */
export default function assignVersionForLoginId(experimentKey, { distribution, population = 1 }, loginId) {
	if (!experimentKey || !distribution || !loginId) return;

	// Seed the pseudo random number generator with the experiment key and login ID
	// The seed ensures that the same number is generated for this experiment and login ID combination
	const marker = Alea(experimentKey, loginId)();

	let cutoff = 0;

	// Turn the distribution object into an array for easier iterating
	const weights = Object.keys(distribution).map(key => [key, distribution[key]]);

	// Now loop through and see which element of the distribution that random number falls into
	for (let i = 0; i < weights.length; i += 1) {
		const [key, weight] = weights[i];
		// Add the current distribution to our cutoff
		if (typeof population === 'undefined') {
			cutoff += weight;
		} else {
			cutoff += weight * population;
		}
		// Exit the loop and return the current version
		if (marker <= cutoff) return key;
	}
}
