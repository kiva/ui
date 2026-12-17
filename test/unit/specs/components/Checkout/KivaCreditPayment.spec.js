import KivaCreditPayment from '#src/components/Checkout/KivaCreditPayment';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { mount, flushPromises } from '@vue/test-utils';
import shopBasketUpdate from '#src/graphql/query/checkout/shopBasketUpdate.graphql';
import shopCheckout from '#src/graphql/mutation/shopCheckout.graphql';
import { getOperationName, globalOptions } from '../../../specUtils';

vi.mock('@sentry/vue', () => ({ captureException: vi.fn() }));

const mountButton = ({ props = {}, apollo = {} } = {}) => mount(KivaCreditPayment, {
	props: { basketTotal: '28.75', ...props },
	global: {
		...globalOptions,
		provide: {
			...globalOptions.provide,
			apollo: {
				...globalOptions.provide.apollo,
				...apollo,
			},
		},
		mocks: {
			...globalOptions.mocks,
			$showTipMsg: vi.fn(),
		},
	},
});

describe('KivaCreditPayment while totals update', () => {
	it('is enabled by default', () => {
		const wrapper = mountButton();

		expect(wrapper.get('#kiva-credit-submit').attributes('disabled')).toBeUndefined();
	});

	it('is disabled while the host is updating totals', () => {
		const wrapper = mountButton({ props: { updatingTotals: true } });

		expect(wrapper.get('#kiva-credit-submit').attributes('disabled')).toBeDefined();
	});

	it('is disabled until the basket total has loaded', () => {
		const wrapper = mountButton({ props: { basketTotal: undefined } });

		expect(wrapper.get('#kiva-credit-submit').attributes('disabled')).toBeDefined();
	});

	it('validates the basket on submit', async () => {
		const mutate = vi.fn().mockResolvedValue({ data: { shop: { validatePreCheckout: [] } } });
		const wrapper = mountButton({ apollo: { mutate } });

		wrapper.vm.validateCreditBasket();
		await flushPromises();

		expect(wrapper.emitted('updating-totals')[0]).toEqual([true]);
		expect(mutate).toHaveBeenCalled();
	});
});

describe('KivaCreditPayment pay-time total check', () => {
	const totalsResponse = itemTotal => ({ data: { shop: { basket: { totals: { itemTotal } } } } });
	const checkoutMutations = mutate => mutate.mock.calls
		.filter(([options]) => getOperationName(options.mutation) === getOperationName(shopCheckout));

	const submit = async ({ query }) => {
		const mutate = vi.fn(({ mutation }) => Promise.resolve(
			getOperationName(mutation) === getOperationName(shopCheckout)
				? { data: { shop: { checkout: 123 } } }
				: { data: { shop: { validatePreCheckout: [] } } }
		));
		const wrapper = mountButton({ apollo: { mutate, query } });

		await wrapper.get('#kiva-credit-submit').trigger('click');
		await flushPromises();

		return { wrapper, mutate };
	};

	it('checks out when the server total matches the one on screen', async () => {
		const query = vi.fn().mockResolvedValue(totalsResponse('28.75'));
		const { wrapper, mutate } = await submit({ query });

		expect(getOperationName(query.mock.calls[0][0].query)).toBe(getOperationName(shopBasketUpdate));
		expect(query.mock.calls[0][0].fetchPolicy).toBe('network-only');
		expect(checkoutMutations(mutate)).toHaveLength(1);
		expect(wrapper.emitted('complete-transaction')).toEqual([[123]]);
	});

	it('stops without checking out when the basket total changed elsewhere', async () => {
		const query = vi.fn().mockResolvedValue(totalsResponse('57.50'));
		const { wrapper, mutate } = await submit({ query });

		expect(checkoutMutations(mutate)).toHaveLength(0);
		expect(wrapper.vm.$showTipMsg)
			.toHaveBeenCalledWith(expect.stringContaining('order total changed'), 'error');
		expect(wrapper.emitted('refreshtotals')).toHaveLength(1);
		expect(wrapper.emitted('updating-totals').at(-1)).toEqual([false]);
	});

	it('stops without checking out when the total cannot be confirmed', async () => {
		const query = vi.fn().mockRejectedValue(new Error('network'));
		const { wrapper, mutate } = await submit({ query });

		expect(checkoutMutations(mutate)).toHaveLength(0);
		expect(wrapper.vm.$showTipMsg)
			.toHaveBeenCalledWith(expect.stringContaining('couldn\'t confirm'), 'error');
		expect(wrapper.emitted('updating-totals').at(-1)).toEqual([false]);
	});
});
