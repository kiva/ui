/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { flushPromises } from '@vue/test-utils';
import VerifyRemovePromoCredit from '#src/components/Checkout/VerifyRemovePromoCredit';

describe('VerifyRemovePromoCredit removeCredit', () => {
	const createContext = mutate => ({
		apollo: { mutate },
		setUpdating: vi.fn(),
		$emit: vi.fn(),
		$kvTrackEvent: vi.fn(),
	});

	it('stays in the updating state for the totals refresh to end', async () => {
		const context = createContext(vi.fn().mockResolvedValue({}));

		VerifyRemovePromoCredit.methods.removeCredit.call(context, 'promo_credit');
		await flushPromises();

		expect(context.$emit).toHaveBeenCalledWith('credit-removed');
		expect(context.setUpdating).not.toHaveBeenCalledWith(false);
	});

	it('ends the updating state when the removal fails', async () => {
		const context = createContext(vi.fn().mockRejectedValue(new Error('network')));

		VerifyRemovePromoCredit.methods.removeCredit.call(context, 'promo_credit');
		await flushPromises();

		expect(context.$emit).not.toHaveBeenCalledWith('credit-removed');
		expect(context.setUpdating).toHaveBeenLastCalledWith(false);
	});
});
