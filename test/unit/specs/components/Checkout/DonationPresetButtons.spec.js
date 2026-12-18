import { render, fireEvent } from '@testing-library/vue';
import DonationPresetButtons from '#src/components/Checkout/DonationPresetButtons';

const presets = ['3.75', '5.00'];

const renderButtons = (props = {}) => render(DonationPresetButtons, {
	props: { presets, selected: 2, ...props },
});

describe('DonationPresetButtons', () => {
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

	it('ignores a click on the preset already selected', async () => {
		const { getByTestId, emitted } = renderButtons();

		await fireEvent.click(getByTestId('basket-donation-preset-2'));

		expect(emitted().select).toBeUndefined();
	});

	it('disables every button while saving', () => {
		const { getAllByRole } = renderButtons({ disabled: true });

		expect(getAllByRole('button').every(button => button.disabled)).toBe(true);
	});
});
