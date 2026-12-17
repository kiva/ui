/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { shallowMount } from '@vue/test-utils';
import CheckoutPage from '#src/pages/Checkout/CheckoutPage';
import { globalOptions } from '../../../specUtils';

const mountPage = async state => {
	const wrapper = shallowMount(CheckoutPage, {
		global: {
			...globalOptions,
			renderStubDefaultSlot: true,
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
});
