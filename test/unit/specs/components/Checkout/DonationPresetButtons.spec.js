import { render, fireEvent } from '@testing-library/vue';
import DonationPresetButtons from '#src/components/Checkout/DonationPresetButtons';

const presets = ['3.75', '5.00'];

const kvTrackEvent = vi.fn();

const renderButtons = (props = {}) => render(DonationPresetButtons, {
	props: { presets, selected: 2, ...props },
	global: { provide: { $kvTrackEvent: kvTrackEvent } },
});

describe('DonationPresetButtons', () => {
	beforeEach(() => {
		kvTrackEvent.mockClear();
	});

	it('shows both presets and Other, marking the selected one', () => {
		const { getByTestId } = renderButtons();

		expect(getByTestId('basket-donation-preset-1').textContent.trim()).toBe('$3.75');
		expect(getByTestId('basket-donation-preset-2').textContent.trim()).toBe('$5.00');
		expect(getByTestId('basket-donation-preset-other').textContent.trim()).toBe('Other');
		expect(getByTestId('basket-donation-preset-2').getAttribute('aria-pressed')).toBe('true');
		expect(getByTestId('basket-donation-preset-1').getAttribute('aria-pressed')).toBe('false');
	});

	it('marks Other for an amount that matches no preset', () => {
		const { getByTestId } = renderButtons({ selected: 'other' });

		expect(getByTestId('basket-donation-preset-other').getAttribute('aria-pressed')).toBe('true');
	});

	it('selects a preset and opens Other', async () => {
		const { getByTestId, emitted } = renderButtons();

		await fireEvent.click(getByTestId('basket-donation-preset-1'));
		await fireEvent.click(getByTestId('basket-donation-preset-other'));

		expect(emitted().select).toEqual([['3.75']]);
		expect(emitted().other).toHaveLength(1);
	});

	it('disables every button while saving', () => {
		const { getAllByRole } = renderButtons({ disabled: true });

		expect(getAllByRole('button').every(button => button.disabled)).toBe(true);
	});

	describe('tracking', () => {
		it('tracks a click on each preset by its position', async () => {
			const { getByTestId } = renderButtons({ selected: 'other' });

			await fireEvent.click(getByTestId('basket-donation-preset-1'));
			await fireEvent.click(getByTestId('basket-donation-preset-2'));

			expect(kvTrackEvent.mock.calls).toEqual([
				['basket', 'Edit Donation-preset', 1],
				['basket', 'Edit Donation-preset', 2],
			]);
		});

		it('tracks a tap on the selected preset without saving it again', async () => {
			const { getByTestId, emitted } = renderButtons();

			await fireEvent.click(getByTestId('basket-donation-preset-2'));

			expect(kvTrackEvent.mock.calls).toEqual([['basket', 'Edit Donation-preset', 2]]);
			expect(emitted().select).toBeUndefined();
		});

		it('leaves Other to its existing tracking', async () => {
			const { getByTestId, emitted } = renderButtons();

			await fireEvent.click(getByTestId('basket-donation-preset-other'));

			expect(kvTrackEvent).not.toHaveBeenCalled();
			expect(emitted().other).toHaveLength(1);
		});

		it('sends nothing while a save is running', async () => {
			const { getByTestId } = renderButtons({ disabled: true });

			await fireEvent.click(getByTestId('basket-donation-preset-1'));

			expect(kvTrackEvent).not.toHaveBeenCalled();
		});
	});
});
