import { render, fireEvent } from '@testing-library/vue';
import NewUsersCheckoutChoice from '#src/components/Checkout/NewUsersCheckoutChoice';
import { globalOptions } from '../../../specUtils';

const renderChoice = (props = {}) => {
	const kvTrackEvent = vi.fn();
	const utils = render(NewUsersCheckoutChoice, {
		props: { showGuest: true, ...props },
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, $kvTrackEvent: kvTrackEvent },
		},
	});
	return { ...utils, kvTrackEvent };
};

describe('NewUsersCheckoutChoice', () => {
	it('offers both ways to check out with their help text', () => {
		const { getByText, getByTestId } = renderChoice();

		expect(getByTestId('new-users-continue-email').textContent).toContain('Continue with email');
		expect(getByTestId('new-users-checkout-guest').textContent).toContain('Checkout as guest');
		getByText('Receive repayments and track your impact.');
		getByText('Create an account later.');
		getByText('OR');
	});

	it('offers only an account when guest checkout is unavailable', () => {
		const { queryByTestId, queryByText, getByText } = renderChoice({ showGuest: false });

		expect(queryByTestId('new-users-continue-email')).not.toBeNull();
		getByText('Receive repayments and track your impact.');
		expect(queryByTestId('new-users-checkout-guest')).toBeNull();
		expect(queryByText('Create an account later.')).toBeNull();
		expect(queryByText('OR')).toBeNull();
	});

	it('sends the account choice to registration with the existing tracking', async () => {
		const { getByTestId, kvTrackEvent } = renderChoice();
		const link = getByTestId('new-users-continue-email');

		expect(link.getAttribute('href')).toBe('/ui-login?autoPage=true&force=true&doneUrl=/checkout&fromCheckout=1');

		await fireEvent.click(link);

		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'click-register-cta', 'Continue');
	});

	it('starts guest checkout with the existing tracking', async () => {
		const { getByTestId, emitted, kvTrackEvent } = renderChoice();

		await fireEvent.click(getByTestId('new-users-checkout-guest'));

		expect(emitted('guest-checkout')).toHaveLength(1);
		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'click-guest-checkout-cta', 'Checkout as guest');
	});

	it('reads the account choice before guest, as desktop shows them', () => {
		const { getByTestId } = renderChoice();
		const email = getByTestId('new-users-continue-email');
		const guest = getByTestId('new-users-checkout-guest');

		// eslint-disable-next-line no-bitwise -- DOM position flags
		expect(email.compareDocumentPosition(guest) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});
});
