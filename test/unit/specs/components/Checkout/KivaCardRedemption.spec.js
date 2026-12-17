import { render, fireEvent } from '@testing-library/vue';
import KivaCardRedemption from '#src/components/Checkout/KivaCardRedemption';
import { trackMetaEvent } from '@kiva/kv-analytics';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { flushPromises } from '@vue/test-utils';
import { globalOptions } from '../../../specUtils';

vi.mock('@kiva/kv-analytics', async importOriginal => ({
	...(await importOriginal()),
	trackMetaEvent: vi.fn(),
}));

// The component is mostly presentational; these cover the redemption result handling,
// exercising the method directly rather than mounting the lightbox and image assets.
// updateKivaCard does not return its promise chain, so each case flushes before asserting.
describe('KivaCardRedemption updateKivaCard', () => {
	const makeContext = (mutationResult = {}) => ({
		apollo: { mutate: vi.fn().mockResolvedValue(mutationResult) },
		kivaCardCode: 'ABC123',
		$emit: vi.fn(),
		$kvTrackEvent: vi.fn(),
		$showTipMsg: vi.fn(),
	});

	beforeEach(() => {
		trackMetaEvent.mockClear();
	});

	it('reports kivaCardRedemption when the code is applied', async () => {
		const context = makeContext();

		KivaCardRedemption.methods.updateKivaCard.call(context, 'redemption_code');
		await flushPromises();

		expect(trackMetaEvent).toHaveBeenCalledWith('kivaCardRedemption');
		expect(context.$emit).toHaveBeenCalledWith('refreshtotals', 'kiva-card-applied');
	});

	it('does not report when the mutation returns errors', async () => {
		const context = makeContext({ errors: [{ message: 'Invalid code' }] });

		KivaCardRedemption.methods.updateKivaCard.call(context, 'redemption_code');
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith('Invalid code', 'error');
		expect(trackMetaEvent).not.toHaveBeenCalled();
	});

	it('does not report when the mutation rejects', async () => {
		// the component logs the failure itself; keep it out of the test output
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const context = makeContext();
		context.apollo.mutate.mockRejectedValue(new Error('network'));

		KivaCardRedemption.methods.updateKivaCard.call(context, 'redemption_code');
		await flushPromises();

		expect(trackMetaEvent).not.toHaveBeenCalled();
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});

describe('KivaCardRedemption Apply button', () => {
	const renderRedemption = (mutationResult = {}) => {
		const kvTrackEvent = vi.fn();
		const utils = render(KivaCardRedemption, {
			props: { totals: { redemptionCodeAppliedTotal: '0.00' } },
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					apollo: { mutate: vi.fn().mockResolvedValue(mutationResult) },
				},
				mocks: {
					...globalOptions.mocks,
					$kvTrackEvent: kvTrackEvent,
					$showTipMsg: vi.fn(),
				},
			},
		});
		return { ...utils, kvTrackEvent };
	};

	it('tracks the click when the user applies a code', async () => {
		const { getByTestId, kvTrackEvent } = renderRedemption();

		await fireEvent.click(getByTestId('apply-card'));
		await flushPromises();

		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'click', 'apply-kiva-card');
	});

	it('tracks the click even when the code is rejected', async () => {
		const { getByTestId, kvTrackEvent } = renderRedemption({ errors: [{ message: 'Invalid code' }] });

		await fireEvent.click(getByTestId('apply-card'));
		await flushPromises();

		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'click', 'apply-kiva-card');
	});
});

describe('KivaCardRedemption in the support summary', () => {
	const renderRedemption = ({ props = {}, mutationResult = {} } = {}) => {
		const kvTrackEvent = vi.fn();
		const mutate = vi.fn().mockResolvedValue(mutationResult);
		const utils = render(KivaCardRedemption, {
			props: { totals: { redemptionCodeAppliedTotal: '0.00' }, ...props },
			global: {
				...globalOptions,
				provide: { ...globalOptions.provide, apollo: { mutate } },
				mocks: { ...globalOptions.mocks, $kvTrackEvent: kvTrackEvent, $showTipMsg: vi.fn() },
			},
		});
		return { ...utils, kvTrackEvent, mutate };
	};

	const card = (id, amount = '25.00') => ({ id, amount, applied: amount });

	const applyCode = async (getByTestId, code) => {
		await fireEvent.update(getByTestId('basket-code-entry-input'), code);
		await fireEvent.click(getByTestId('apply-card'));
		await flushPromises();
	};

	it('marks the code applied after it is accepted', async () => {
		const { getByTestId } = renderRedemption({ props: { inSummary: true } });

		await applyCode(getByTestId, 'ABCD-1234');

		expect(getByTestId('apply-card').textContent).toContain('Applied');
		expect(getByTestId('apply-card').disabled).toBe(true);
		expect(getByTestId('basket-code-entry-applied-check')).toBeTruthy();
	});

	it('lets the user apply again after editing the code', async () => {
		const { getByTestId, queryByTestId } = renderRedemption({ props: { inSummary: true } });

		await applyCode(getByTestId, 'ABCD-1234');
		await fireEvent.update(getByTestId('basket-code-entry-input'), 'WXYZ-9876');

		expect(getByTestId('apply-card').textContent).toContain('Apply');
		expect(getByTestId('apply-card').textContent).not.toContain('Applied');
		expect(getByTestId('apply-card').disabled).toBe(false);
		expect(queryByTestId('basket-code-entry-applied-check')).toBeNull();
	});

	it('does not submit an applied code again on Enter', async () => {
		const { getByTestId, mutate } = renderRedemption({ props: { inSummary: true } });

		await applyCode(getByTestId, 'ABCD-1234');
		await fireEvent.keyUp(getByTestId('basket-code-entry-input'), { key: 'Enter' });
		await flushPromises();

		expect(mutate).toHaveBeenCalledTimes(1);
	});

	it('stays applicable when the code is rejected', async () => {
		const { getByTestId } = renderRedemption({
			props: { inSummary: true },
			mutationResult: { errors: [{ message: 'Invalid code' }] },
		});

		await applyCode(getByTestId, 'BAD');

		expect(getByTestId('apply-card').textContent).not.toContain('Applied');
	});

	it('shows each applied card value with a Remove link', async () => {
		const { getByTestId, kvTrackEvent, mutate } = renderRedemption({
			props: { inSummary: true, totals: { redemptionCodeAppliedTotal: '25.00' }, credits: [card(7)] },
		});

		expect(getByTestId('basket-code-entry-applied-credit-0').textContent).toContain('Kiva card value: $25.00');
		const remove = getByTestId('basket-code-entry-remove-applied-credit-0');
		expect(remove.textContent.trim()).toBe('Remove');

		await fireEvent.click(remove);
		await flushPromises();

		expect(mutate).toHaveBeenCalledWith(expect.objectContaining({
			variables: { creditType: 'redemption_code', creditId: 7 },
		}));
		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'Kiva Card', 'Remove Kiva Card Success');
	});

	it('stays applied when another card leaves the basket', async () => {
		const { getByTestId, rerender } = renderRedemption({ props: { inSummary: true, credits: [card(7)] } });

		await applyCode(getByTestId, 'WXYZ-9876');
		await rerender({ credits: [card(7), card(8, '10.00')] });
		await rerender({ credits: [card(8, '10.00')] });

		expect(getByTestId('apply-card').textContent).toContain('Applied');
	});

	it('stops showing applied once the applied card leaves the basket', async () => {
		const { getByTestId, rerender } = renderRedemption({ props: { inSummary: true, credits: [card(7)] } });

		await applyCode(getByTestId, 'WXYZ-9876');
		await rerender({ credits: [card(7), card(8, '10.00')] });
		await rerender({ credits: [card(7)] });

		expect(getByTestId('apply-card').textContent).not.toContain('Applied');
	});

	it('keeps the current look outside the summary', () => {
		const { getByTestId, queryByTestId } = renderRedemption({ props: { credits: [card(7)] } });

		expect(getByTestId('basket-code-entry-toggle-icon')).toBeTruthy();
		expect(getByTestId('basket-code-entry-applied-credit-0').textContent).toContain('Kiva Card value:');
		expect(queryByTestId('basket-code-entry-applied-check')).toBeNull();
	});
});
