import { defineComponent, ref } from 'vue';
/* eslint-disable-next-line import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { flushPromises, mount } from '@vue/test-utils';
import useDonationPresets from '#src/composables/useDonationPresets';

const mockResult = ref(null);
const mockError = ref(null);

vi.mock('#src/composables/useApolloQuery', () => ({
	default: () => ({ result: mockResult, loading: ref(false), error: mockError }),
}));

const setting = value => ({ general: { seasonalTipRateEnabled: { key: 'seasonal_tip_rate.enabled', value } } });

describe('useDonationPresets', () => {
	beforeEach(() => {
		mockResult.value = setting('false');
		mockError.value = null;
	});

	it('falls back to the standard presets when the seasonal setting fails to load', () => {
		mockResult.value = null;
		mockError.value = new Error('network');
		const { presets, selected } = useDonationPresets(() => 25, () => '5.00');

		expect(presets.value).toEqual(['3.75', '5.00']);
		expect(selected.value).toBe(2);
	});

	it.each([
		['false', ['3.75', '5.00']],
		['true', ['4.50', '6.00']],
	])('works out the presets from the loan total when seasonal is %s', (value, expected) => {
		mockResult.value = setting(value);
		const { presets } = useDonationPresets(() => 25, () => '5.00');

		expect(presets.value).toEqual(expected);
	});

	it.each([
		['5.00', 2],
		['5', 2],
		['$5.00', 2],
		['3.75', 1],
		['0.00', 'other'],
		['7.00', 'other'],
		[null, 'other'],
	])('selects %j as %s', (price, expected) => {
		const { selected } = useDonationPresets(() => 25, () => price);

		expect(selected.value).toBe(expected);
	});

	it('waits for the seasonal setting before offering presets', () => {
		mockResult.value = null;
		const { presets, selected } = useDonationPresets(() => 25, () => '5.00');

		expect(presets.value).toBeNull();
		expect(selected.value).toBeNull();
	});

	it('follows a change to the loan total', () => {
		const loanTotal = ref(25);
		const { presets } = useDonationPresets(loanTotal, () => '5.00');
		loanTotal.value = 50;

		expect(presets.value).toEqual(['7.50', '10.00']);
	});

	describe('default tip', () => {
		// The default is applied on mount, so the composable runs inside a component
		const mountPresets = ({
			loanTotal = ref(25), price = ref('3.00'), enabled = true, isUserEdited = false, save,
		} = {}) => {
			const saveDonation = save ?? vi.fn(() => Promise.resolve());
			let state;
			const wrapper = mount(defineComponent({
				name: 'DonationPresetsHost',
				setup() {
					state = useDonationPresets(loanTotal, price, {
						enabled: () => enabled,
						isUserEdited: () => isUserEdited,
						save: saveDonation,
					});
					return () => null;
				},
			}));
			return {
				state, save: saveDonation, loanTotal, wrapper,
			};
		};

		it('saves the higher preset for a tip the user never set', async () => {
			const { save } = mountPresets();
			await flushPromises();

			expect(save).toHaveBeenCalledTimes(1);
			expect(save).toHaveBeenCalledWith('5.00');
		});

		it.each([
			['the presets are off', { enabled: false }],
			['the user set the tip', { isUserEdited: true, price: ref('0.00') }],
			['the tip is already the default', { price: ref('5.00') }],
		])('leaves the tip alone when %s', async (label, options) => {
			const { save } = mountPresets(options);
			await flushPromises();

			expect(save).not.toHaveBeenCalled();
		});

		it('marks the presets as saving until the save settles', async () => {
			let settle;
			const { state } = mountPresets({ save: vi.fn(() => new Promise(resolve => { settle = resolve; })) });
			await flushPromises();
			expect(state.saving.value).toBe(true);

			settle();
			await flushPromises();
			expect(state.saving.value).toBe(false);
		});

		it('clears saving when the save returns no promise', async () => {
			const { state } = mountPresets({ save: vi.fn() });
			await flushPromises();

			expect(state.saving.value).toBe(false);
		});

		it('applies the default again for a new loan total, once', async () => {
			const { save, loanTotal } = mountPresets();
			await flushPromises();
			loanTotal.value = 50;
			await flushPromises();

			expect(save).toHaveBeenLastCalledWith('10.00');
			expect(save).toHaveBeenCalledTimes(2);
		});

		it('does not retry a default whose save failed for the same loan total', async () => {
			const price = ref('3.00');
			const { save } = mountPresets({ price });
			await flushPromises();
			price.value = '3.01';
			await flushPromises();

			expect(save).toHaveBeenCalledTimes(1);
		});

		it.each([
			['a preset', '3.75'],
			['no donation', '0.00'],
		])('keeps %s the user chose when the loan total changes', async (label, amount) => {
			const { state, save, loanTotal } = mountPresets();
			await flushPromises();
			save.mockClear();

			state.choose(amount);
			await flushPromises();
			expect(save).toHaveBeenCalledWith(amount);

			save.mockClear();
			loanTotal.value = 50;
			await flushPromises();
			expect(save).not.toHaveBeenCalled();
		});
	});
});
