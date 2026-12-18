import {
	computed, onMounted, ref, toValue, watch,
} from 'vue';
import seasonalTipRateQuery from '#src/graphql/query/checkout/seasonalTipRate.graphql';
import useApolloQuery from '#src/composables/useApolloQuery';
import { readBoolSetting } from '#src/util/settingsUtils';
import { parseMoney } from '#src/util/numberUtils';
import { getPresetAmount, getPresetPercentages } from '#src/util/donationPresets';

const operation = { query: seasonalTipRateQuery };

// Registered for prefetching by every component that imports this composable
export const preFetchOperations = [operation];

const toCents = amount => Math.round(parseMoney(amount) * 100);

/**
 * The two suggested tips for a loan basket, which of the preset buttons the current tip matches, and
 * the default tip: a tip the user never set is saved at the higher preset, once per loan total.
 *
 * @param {number|Function|import('vue').Ref} loanTotal The loans' total, Kiva Cards excluded
 * @param {string|Function|import('vue').Ref} price The current tip amount
 * @param {object} [options]
 * @param {boolean|Function|import('vue').Ref} [options.enabled] Whether the preset buttons show
 * @param {boolean|Function|import('vue').Ref} [options.isUserEdited] Whether the basket says the user set the tip
 * @param {Function} [options.save] Saves a tip amount; returns a promise that settles when the save is done
 * @returns {object} The preset amounts and the selected button (1, 2 or 'other'), both null until the
 * seasonal setting has loaded or failed; whether a save is running; and the handler for an amount the
 * user chose, from a preset or the donation modal
 */
export default function useDonationPresets(loanTotal, price, {
	enabled = false,
	isUserEdited = false,
	save = () => Promise.resolve(),
} = {}) {
	const { result, error } = useApolloQuery(operation);

	const presets = computed(() => {
		// A failed setting read falls back to the standard rates, as the donation modal does
		if (!result.value && !error.value) return null;
		const seasonal = readBoolSetting(result.value, 'general.seasonalTipRateEnabled.value');
		return getPresetPercentages(seasonal).map(percentage => getPresetAmount(toValue(loanTotal), percentage));
	});

	const selected = computed(() => {
		if (!presets.value) return null;
		const cents = toCents(toValue(price));
		const index = presets.value.findIndex(amount => toCents(amount) === cents);
		return index === -1 ? 'other' : index + 1;
	});

	const saving = ref(false);
	// Holds the choice until the basket is read again after the save
	let chosenByUser = false;
	let defaultedLoanTotal = null;

	const saveAmount = amount => {
		saving.value = true;
		// A save that returns nothing still has to re-enable the buttons
		return Promise.resolve(save(amount)).finally(() => {
			saving.value = false;
		});
	};

	const choose = amount => {
		chosenByUser = true;
		return saveAmount(amount);
	};

	const applyDefault = () => {
		const defaultAmount = presets.value?.[1];
		if (!toValue(enabled) || !defaultAmount) return;
		if (toValue(isUserEdited) || chosenByUser) return;
		if (selected.value === 2 || defaultedLoanTotal === toValue(loanTotal)) return;
		// Recorded first so a failed save is not retried in a loop
		defaultedLoanTotal = toValue(loanTotal);
		saveAmount(defaultAmount);
	};

	// Client only: the server render never saves a tip
	onMounted(applyDefault);
	watch(() => toValue(enabled) && [presets.value?.[1], toValue(loanTotal)], applyDefault);

	return {
		presets,
		selected,
		saving,
		choose,
	};
}
