/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { shallowMount, flushPromises } from '@vue/test-utils';
import CheckoutPage from '#src/pages/Checkout/CheckoutPage';
import { globalOptions } from '../../../specUtils';

const mountPage = async (state, stubs = {}) => {
	const wrapper = shallowMount(CheckoutPage, {
		global: {
			...globalOptions,
			renderStubDefaultSlot: true,
			stubs: {
				// Renders the summary and footer slots too, which default stubs leave out
				NewUsersCheckoutLayout: {
					name: 'NewUsersCheckoutLayout',
					template: `<div><slot></slot><slot name="summary"></slot>
						<div v-if="$slots.footer" data-testid="footer-slot"><slot name="footer"></slot></div></div>`,
				},
				...stubs,
			},
			mocks: { ...globalOptions.mocks, $route: { query: {}, path: '/checkout' } },
		},
	});
	await wrapper.setData({ loans: [{ id: 1, price: '25.00', creditsUsed: [] }], ...state });
	return wrapper;
};

describe('CheckoutPage new users checkout layout', () => {
	it('puts the basket in the new layout and leaves out the current totals and actions for the variant', async () => {
		const wrapper = await mountPage({ newUsersCheckoutEligible: true, newUsersCheckoutVersion: 'b' });

		expect(wrapper.findComponent({ name: 'NewUsersCheckoutLayout' }).exists()).toBe(true);
		expect(wrapper.findComponent({ name: 'OrderTotals' }).exists()).toBe(false);
	});

	it('keeps the current page for control', async () => {
		const wrapper = await mountPage({ newUsersCheckoutEligible: true, newUsersCheckoutVersion: 'a' });

		expect(wrapper.findComponent({ name: 'NewUsersCheckoutLayout' }).exists()).toBe(false);
		expect(wrapper.findComponent({ name: 'OrderTotals' }).exists()).toBe(true);
	});

	it('shows the empty basket page for the variant when the basket is empty', async () => {
		const wrapper = await mountPage({ newUsersCheckoutEligible: true, newUsersCheckoutVersion: 'b', loans: [] });

		expect(wrapper.findComponent({ name: 'NewUsersCheckoutLayout' }).exists()).toBe(false);
		expect(wrapper.find('[data-testid="empty-basket"]').exists()).toBe(true);
	});

	it('fills the layout with the support summary for the variant', async () => {
		const wrapper = await mountPage({
			newUsersCheckoutEligible: true,
			newUsersCheckoutVersion: 'b',
			totals: { creditAmountNeeded: '25.00' },
			redemption_credits: [{ id: 7, amount: '25.00' }],
		});
		const summary = wrapper.findComponent({ name: 'NewUsersSupportSummary' });

		expect(summary.exists()).toBe(true);
		expect(summary.props('totals')).toEqual({ creditAmountNeeded: '25.00' });
		expect(summary.props('credits')).toEqual([{ id: 7, amount: '25.00' }]);
		expect(summary.props('showKivaCardForm')).toBe(true);
		expect(summary.props('kivaCreditLabel')).toBe('Kiva Credit');
	});

	it('passes the summary the promo fund behind an applied sponsored credit', async () => {
		const promoFund = { id: 3, displayName: 'Hamilton Family foundation' };
		const wrapper = await mountPage({
			newUsersCheckoutEligible: true,
			newUsersCheckoutVersion: 'b',
			loans: [{ id: 1, price: '25.00', creditsUsed: [{ promoFund }] }],
		});

		expect(wrapper.findComponent({ name: 'NewUsersSupportSummary' }).props('promoFund')).toEqual(promoFund);
	});

	it.each([
		['a giving fund donation', [{ id: 2, price: '25.00', metadata: { campaignId: 9 } }], true],
		['a giving fund donation after a tip', [
			{ id: 3, price: '5.00', metadata: null },
			{ id: 2, price: '25.00', metadata: { campaignId: 9 } },
		], true],
		['only a tip', [{ id: 3, price: '5.00', metadata: null }], false],
	])('tells the summary whether a donation goes to a giving fund: %s', async (label, donations, expected) => {
		const wrapper = await mountPage({
			newUsersCheckoutEligible: true,
			newUsersCheckoutVersion: 'b',
			donations,
		});

		expect(wrapper.findComponent({ name: 'NewUsersSupportSummary' }).props('givingFundDonation')).toBe(expected);
	});

	it('hides the Kiva Card drawer in the summary for guest checkout', async () => {
		const wrapper = await mountPage({
			newUsersCheckoutEligible: true,
			newUsersCheckoutVersion: 'b',
			checkingOutAsGuest: true,
		});

		expect(wrapper.findComponent({ name: 'NewUsersSupportSummary' }).props('showKivaCardForm')).toBe(false);
	});

	it('leaves the support summary out for control', async () => {
		const wrapper = await mountPage({ newUsersCheckoutEligible: true, newUsersCheckoutVersion: 'a' });

		expect(wrapper.findComponent({ name: 'NewUsersSupportSummary' }).exists()).toBe(false);
	});

	it.each([
		['b', false],
		['a', true],
	])('shows the divider under the basket title in version %s: %s', async (version, shown) => {
		const wrapper = await mountPage({ newUsersCheckoutEligible: true, newUsersCheckoutVersion: version });

		expect(wrapper.find('.checkout-header hr').exists()).toBe(shown);
	});
});

describe('CheckoutPage new users checkout actions', () => {
	const variant = { newUsersCheckoutEligible: true, newUsersCheckoutVersion: 'b' };
	const loggedIn = { ...variant, myId: 1, totals: { creditAmountNeeded: '30.00' } };
	const PAYPAL_NOTE = 'Thanks to PayPal, Kiva receives free payment processing for all loans.';
	const confirmOrder = wrapper => wrapper.find('[data-testid="new-users-confirm-order"]');
	const dropIn = wrapper => wrapper.findComponent({ name: 'CheckoutDropInPaymentWrapper' });
	const choice = wrapper => wrapper.findComponent({ name: 'NewUsersCheckoutChoice' });
	// Stands in for the payment form with the methods the page calls on it
	const dropInStub = (methods = { focusEmail: vi.fn() }) => ({
		name: 'CheckoutDropInPaymentWrapper',
		props: { inSummary: Boolean, isGuestCheckout: Boolean },
		methods,
		template: '<div></div>',
	});

	it.each([true, false])('offers logged-out visitors an account or guest (guest allowed: %s)', async eligible => {
		const wrapper = await mountPage({
			...variant,
			isGuestCheckoutEnabled: eligible,
			hasEverLoggedIn: false,
		});
		expect(choice(wrapper).exists()).toBe(true);
		expect(choice(wrapper).props('showGuest')).toBe(eligible);
		expect(dropIn(wrapper).exists()).toBe(false);
		expect(confirmOrder(wrapper).exists()).toBe(false);
		expect(wrapper.text()).not.toContain(PAYPAL_NOTE);
	});

	it('opens guest payment in the summary when the visitor checks out as a guest', async () => {
		const wrapper = await mountPage(
			{ ...variant, isGuestCheckoutEnabled: true, hasEverLoggedIn: false },
			{ CheckoutDropInPaymentWrapper: dropInStub() },
		);

		choice(wrapper).vm.$emit('guest-checkout');
		await wrapper.vm.$nextTick();

		expect(choice(wrapper).exists()).toBe(false);
		expect(dropIn(wrapper).props('inSummary')).toBe(true);
		expect(dropIn(wrapper).props('isGuestCheckout')).toBe(true);
		expect(confirmOrder(wrapper).exists()).toBe(true);
	});

	it('moves focus to the guest email field after the guest choice', async () => {
		const focusEmail = vi.fn();
		const wrapper = await mountPage({ ...variant, isGuestCheckoutEnabled: true, hasEverLoggedIn: false }, {
			CheckoutDropInPaymentWrapper: dropInStub({ focusEmail }),
		});

		choice(wrapper).vm.$emit('guest-checkout');
		await flushPromises();

		expect(focusEmail).toHaveBeenCalledTimes(1);
	});

	it('goes straight to payment for logged-in new users', async () => {
		const wrapper = await mountPage(loggedIn);

		expect(choice(wrapper).exists()).toBe(false);
		expect(dropIn(wrapper).props('inSummary')).toBe(true);
		expect(dropIn(wrapper).props('isGuestCheckout')).toBe(false);
		expect(confirmOrder(wrapper).text()).toBe('Confirm order');
		expect(wrapper.text()).toContain(PAYPAL_NOTE);
	});

	it('enables Confirm order once a payment method is ready, and not while totals cannot refresh', async () => {
		const wrapper = await mountPage(loggedIn);

		expect(confirmOrder(wrapper).attributes('state')).toBe('disabled');

		dropIn(wrapper).vm.$emit('ready-to-pay', true);
		await wrapper.vm.$nextTick();

		expect(confirmOrder(wrapper).attributes('state')).toBe('');

		await wrapper.setData({ totalsRefreshFailed: true });

		expect(confirmOrder(wrapper).attributes('state')).toBe('disabled');
		expect(wrapper.find('[data-testid="totals-refresh-failed"]').exists()).toBe(true);
	});

	it('waits for the payment form again after it is rebuilt', async () => {
		const wrapper = await mountPage(loggedIn);
		dropIn(wrapper).vm.$emit('ready-to-pay', true);

		await wrapper.setData({ resettingTipPreference: true });
		await wrapper.setData({ resettingTipPreference: false });

		expect(confirmOrder(wrapper).attributes('state')).toBe('disabled');
	});

	it('pays through the payment form when Confirm order is clicked', async () => {
		const submit = vi.fn();
		const wrapper = await mountPage(loggedIn, {
			CheckoutDropInPaymentWrapper: dropInStub({ submit }),
		});

		await confirmOrder(wrapper).trigger('click');

		expect(submit).toHaveBeenCalledTimes(1);
	});

	it('confirms with Kiva credit when it covers the total', async () => {
		const wrapper = await mountPage({ ...loggedIn, totals: { creditAmountNeeded: '0.00' } });
		const creditPayment = wrapper.findComponent({ name: 'KivaCreditPayment' });

		expect(creditPayment.exists()).toBe(true);
		expect(creditPayment.text()).toBe('Confirm order');
		expect(creditPayment.classes()).toContain('!tw-mb-0');
		expect(dropIn(wrapper).exists()).toBe(false);
		expect(wrapper.text()).toContain(PAYPAL_NOTE);
	});

	it('waits to show payment while the tip preference resets', async () => {
		const wrapper = await mountPage({ ...loggedIn, resettingTipPreference: true });

		expect(dropIn(wrapper).exists()).toBe(false);
		expect(confirmOrder(wrapper).exists()).toBe(false);
		expect(wrapper.find('[data-testid="footer-slot"]').exists()).toBe(false);
	});

	it('checks basket verification in the variant', async () => {
		const wrapper = await mountPage(loggedIn);

		expect(wrapper.findComponent({ name: 'BasketVerification' }).exists()).toBe(true);
	});

	it('leaves all of this out for control', async () => {
		const wrapper = await mountPage({ ...loggedIn, newUsersCheckoutVersion: 'a' });

		expect(choice(wrapper).exists()).toBe(false);
		expect(confirmOrder(wrapper).exists()).toBe(false);
		expect(dropIn(wrapper).props('inSummary')).toBe(false);
	});
});
