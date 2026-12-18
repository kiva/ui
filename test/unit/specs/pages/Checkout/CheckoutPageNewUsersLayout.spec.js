/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { shallowMount } from '@vue/test-utils';
import CheckoutPage from '#src/pages/Checkout/CheckoutPage';
import { globalOptions } from '../../../specUtils';

const mountPage = async state => {
	const wrapper = shallowMount(CheckoutPage, {
		global: {
			...globalOptions,
			renderStubDefaultSlot: true,
			stubs: {
				// Renders the summary slot too, which default stubs leave out
				NewUsersCheckoutLayout: {
					name: 'NewUsersCheckoutLayout',
					template: '<div><slot></slot><slot name="summary"></slot></div>',
				},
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
