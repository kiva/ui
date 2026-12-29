import CheckoutDropInPaymentWrapper from '#src/components/Checkout/CheckoutDropInPaymentWrapper';
import shopBasketUpdate from '#src/graphql/query/checkout/shopBasketUpdate.graphql';
/* eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests */
import { mount, flushPromises } from '@vue/test-utils';
import { getOperationName, globalOptions } from '../../../specUtils';

vi.mock('@sentry/vue', () => ({
	captureException: vi.fn(),
	withScope: vi.fn(callback => callback({ setTag: vi.fn() })),
}));

// The amount prop is what the page last rendered; the server may have moved on to another figure
const PAGE_AMOUNT = '20.51';
const CHANGED_AMOUNT = '15.51';

const totalsResponse = creditAmountNeeded => ({
	data: { shop: { basket: { totals: { creditAmountNeeded } } } },
});

// Stand-in for the drop-in: reports transactions enabled on mount and hands back a nonce on request
const requestPaymentMethod = vi.fn();
const BraintreeDropInInterfaceStub = {
	name: 'BraintreeDropInInterface',
	props: ['amount'],
	emits: ['transactions-enabled', 'ready'],
	data() {
		return { btDropinInstance: { requestPaymentMethod } };
	},
	mounted() {
		this.$emit('transactions-enabled', true);
	},
	template: '<div data-testid="dropin-stub" />',
};

const mountWrapper = ({
	props = {}, apollo = {}, mocks = {}, attachTo
} = {}) => mount(CheckoutDropInPaymentWrapper, {
	attachTo,
	props: {
		amount: PAGE_AMOUNT,
		...props,
	},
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
			...mocks,
		},
		stubs: {
			BraintreeDropInInterface: BraintreeDropInInterfaceStub,
		},
	},
});

describe('CheckoutDropInPaymentWrapper while totals update', () => {
	beforeEach(() => {
		requestPaymentMethod.mockReset();
	});

	it('enables the pay button once the drop-in is ready', async () => {
		const wrapper = mountWrapper();
		await flushPromises();

		expect(wrapper.get('[data-testid="basket-dropin-submit"]').attributes('disabled')).toBeUndefined();
	});

	it('keeps the pay button disabled while the host is updating totals', async () => {
		const wrapper = mountWrapper({ props: { updatingTotals: true } });
		await flushPromises();

		expect(wrapper.get('[data-testid="basket-dropin-submit"]').attributes('disabled')).toBeDefined();
	});
});

describe('CheckoutDropInPaymentWrapper refetches the amount before paying', () => {
	beforeEach(() => {
		requestPaymentMethod.mockReset();
		requestPaymentMethod.mockResolvedValue({ nonce: 'nonce-123', deviceData: 'device', type: 'card' });
	});

	it('pays when the server amount matches what the page rendered', async () => {
		const query = vi.fn().mockResolvedValue(totalsResponse(PAGE_AMOUNT));
		// Never resolves, so the test stays on the request rather than the post-payment handling
		const mutate = vi.fn().mockReturnValue(new Promise(() => {}));
		const wrapper = mountWrapper({ apollo: { query, mutate } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		expect(query).toHaveBeenCalledTimes(1);
		expect(getOperationName(query.mock.calls[0][0].query)).toBe(getOperationName(shopBasketUpdate));
		expect(query.mock.calls[0][0].fetchPolicy).toBe('network-only');
		expect(requestPaymentMethod).toHaveBeenCalledTimes(1);
		expect(mutate).toHaveBeenCalledTimes(1);
		expect(mutate.mock.calls[0][0].variables).toEqual(expect.objectContaining({
			amount: PAGE_AMOUNT,
			nonce: 'nonce-123',
		}));
	});

	it('refuses to pay when the server amount differs from the rendered one', async () => {
		const query = vi.fn().mockResolvedValue(totalsResponse(CHANGED_AMOUNT));
		const mutate = vi.fn();
		const wrapper = mountWrapper({ apollo: { query, mutate } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		// The drop-in authorized the rendered figure, so nothing is charged at the new one
		expect(requestPaymentMethod).not.toHaveBeenCalled();
		expect(mutate).not.toHaveBeenCalled();
		expect(wrapper.emitted('updating-totals')).toEqual([[false]]);
		expect(wrapper.emitted('refreshtotals')).toHaveLength(1);
		expect(wrapper.vm.$showTipMsg)
			.toHaveBeenCalledWith(expect.stringContaining('order total changed'), 'error');
	});

	it('reads the amount before asking the drop-in for a payment method', async () => {
		const order = [];
		const query = vi.fn(() => {
			order.push('totals');
			return Promise.resolve(totalsResponse(PAGE_AMOUNT));
		});
		requestPaymentMethod.mockImplementation(() => {
			order.push('payment-method');
			return Promise.resolve({ nonce: 'nonce-123', type: 'card' });
		});
		const wrapper = mountWrapper({ apollo: { query, mutate: vi.fn().mockReturnValue(new Promise(() => {})) } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		expect(order).toEqual(['totals', 'payment-method']);
	});

	it('does not pay when the refetch fails, and hands the lender back to a refreshed basket', async () => {
		const query = vi.fn().mockRejectedValue(new Error('network'));
		const mutate = vi.fn();
		const wrapper = mountWrapper({ apollo: { query, mutate } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		expect(requestPaymentMethod).not.toHaveBeenCalled();
		expect(mutate).not.toHaveBeenCalled();
		expect(wrapper.emitted('updating-totals')).toEqual([[false]]);
		expect(wrapper.emitted('refreshtotals')).toHaveLength(1);
		expect(wrapper.vm.$showTipMsg)
			.toHaveBeenCalledWith(expect.stringContaining('confirm your order total'), 'error');
	});

	it('does not pay when the refetch comes back without totals', async () => {
		const query = vi.fn().mockResolvedValue({ data: { shop: { basket: null } } });
		const mutate = vi.fn();
		const wrapper = mountWrapper({ apollo: { query, mutate } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		expect(requestPaymentMethod).not.toHaveBeenCalled();
		expect(mutate).not.toHaveBeenCalled();
		expect(wrapper.emitted('refreshtotals')).toHaveLength(1);
	});

	it('does not deposit when credit now covers the basket', async () => {
		const query = vi.fn().mockResolvedValue(totalsResponse('0.00'));
		const mutate = vi.fn();
		const wrapper = mountWrapper({ apollo: { query, mutate } });
		await flushPromises();

		wrapper.vm.submitDropInPayment();
		await flushPromises();

		expect(requestPaymentMethod).not.toHaveBeenCalled();
		expect(mutate).not.toHaveBeenCalled();
		// The refresh swaps the page over to the credit button
		expect(wrapper.emitted('refreshtotals')).toHaveLength(1);
	});
});

describe('CheckoutDropInPaymentWrapper in the support summary', () => {
	it('leaves its pay button and PayPal note to the page', async () => {
		const wrapper = mountWrapper({ props: { inSummary: true } });
		await flushPromises();

		expect(wrapper.find('[data-testid="basket-dropin-submit"]').exists()).toBe(false);
		expect(wrapper.find('.dropin-wrapper-attribution-text').exists()).toBe(false);
	});

	it('lifts the width cap so the form fills the panel', async () => {
		const wrapper = mountWrapper({ props: { inSummary: true } });
		await flushPromises();

		expect(wrapper.find('.dropin-payment-holder').element.style.maxWidth).toBe('none');
	});

	it('keeps the narrow width by default', async () => {
		const wrapper = mountWrapper();
		await flushPromises();

		expect(wrapper.find('.dropin-payment-holder').element.style.maxWidth).toBe('20rem');
	});

	it('keeps its pay button and PayPal note by default', async () => {
		const wrapper = mountWrapper();
		await flushPromises();

		expect(wrapper.find('[data-testid="basket-dropin-submit"]').exists()).toBe(true);
		expect(wrapper.find('.dropin-wrapper-attribution-text').exists()).toBe(true);
	});

	it('reports when the drop-in is ready to pay', async () => {
		const wrapper = mountWrapper({ props: { inSummary: true } });
		await flushPromises();

		expect(wrapper.emitted('ready-to-pay')).toEqual([[true]]);
	});

	it('reports a guest ready only once the email and terms are filled in', async () => {
		const wrapper = mountWrapper({
			props: { inSummary: true, isGuestCheckout: true },
			mocks: { $kvTrackEvent: vi.fn(), $appConfig: { host: 'www.kiva.org' } },
		});
		await flushPromises();
		expect(wrapper.emitted('ready-to-pay')).toBeUndefined();

		await wrapper.find('input#email').setValue('guest@example.com');
		expect(wrapper.emitted('ready-to-pay')).toBeUndefined();

		await wrapper.find('[data-testid="basket-guest-terms-agreement"]').setValue(true);
		await flushPromises();
		expect(wrapper.emitted('ready-to-pay')).toEqual([[true]]);

		await wrapper.find('input#email').setValue('');
		await flushPromises();
		expect(wrapper.emitted('ready-to-pay')).toEqual([[true], [false]]);
	});

	it('lets a guest with a mistyped email click through to the email error', async () => {
		const wrapper = mountWrapper({
			props: { inSummary: true, isGuestCheckout: true },
			mocks: { $kvTrackEvent: vi.fn(), $appConfig: { host: 'www.kiva.org' } },
			attachTo: document.body,
		});
		await flushPromises();
		await wrapper.find('input#email').setValue('jane@gmail');
		await wrapper.find('[data-testid="basket-guest-terms-agreement"]').setValue(true);
		await flushPromises();
		expect(wrapper.emitted('ready-to-pay')).toEqual([[true]]);

		wrapper.vm.submit();
		await flushPromises();

		expect(wrapper.text()).toContain('Valid email required.');
		expect(document.activeElement).toBe(wrapper.find('input#email').element);
		wrapper.unmount();
	});
});

describe('CheckoutDropInPaymentWrapper guest email focus', () => {
	let wrapper;
	afterEach(() => wrapper?.unmount());

	const mountGuest = () => {
		const $kvTrackEvent = vi.fn();
		wrapper = mountWrapper({
			props: { inSummary: true, isGuestCheckout: true },
			mocks: { $kvTrackEvent, $appConfig: { host: 'www.kiva.org' } },
			attachTo: document.body,
		});
		return { $kvTrackEvent };
	};
	const emailInput = () => wrapper.find('input#email').element;

	it('moves focus to the email field without counting it as a click', async () => {
		const { $kvTrackEvent } = mountGuest();
		await flushPromises();

		wrapper.vm.focusEmail();

		expect(document.activeElement).toBe(emailInput());
		expect($kvTrackEvent).not.toHaveBeenCalledWith(
			'basket',
			'click-email-receipt-field',
			expect.anything(),
		);
	});

	it('brings the email field back into view once the payment options finish loading', async () => {
		mountGuest();
		await flushPromises();
		const scrollIntoView = vi.fn();
		emailInput().scrollIntoView = scrollIntoView;
		wrapper.vm.focusEmail();
		scrollIntoView.mockClear();

		wrapper.findComponent({ name: 'BraintreeDropInInterface' }).vm.$emit('ready');

		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
	});

	it('still tracks when the visitor focuses the email field', async () => {
		const { $kvTrackEvent } = mountGuest();
		await flushPromises();

		emailInput().dispatchEvent(new FocusEvent('focus'));

		expect($kvTrackEvent).toHaveBeenCalledWith(
			'basket',
			'click-email-receipt-field',
			'Where should we email your receipt?',
		);
	});
});

describe('CheckoutDropInPaymentWrapper guest errors in the summary', () => {
	let wrapper;
	afterEach(() => wrapper?.unmount());

	const mountGuest = (props = {}) => {
		wrapper = mountWrapper({
			props: { inSummary: true, isGuestCheckout: true, ...props },
			mocks: { $kvTrackEvent: vi.fn(), $appConfig: { host: 'www.kiva.org' } },
			attachTo: document.body,
		});
	};
	const TERMS = '[data-testid="basket-guest-terms-agreement"]';
	const field = id => wrapper.find(id === 'email' ? 'input#email' : TERMS).element;

	it('brings the guest to the email field when it is missing', async () => {
		mountGuest();
		await flushPromises();
		const scrollIntoView = vi.fn();
		field('email').scrollIntoView = scrollIntoView;

		wrapper.vm.submit();
		await flushPromises();

		expect(document.activeElement).toBe(field('email'));
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
	});

	it('brings the guest to the terms box when only that is missing', async () => {
		mountGuest();
		await flushPromises();
		await wrapper.find('input#email').setValue('guest@example.com');
		const scrollIntoView = vi.fn();
		field('termsAgreement').scrollIntoView = scrollIntoView;

		wrapper.vm.submit();
		await flushPromises();

		expect(document.activeElement).toBe(field('termsAgreement'));
		expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
	});

	it('leaves focus alone outside the summary', async () => {
		mountGuest({ inSummary: false });
		await flushPromises();

		wrapper.vm.submit();
		await flushPromises();

		expect(document.activeElement).not.toBe(field('email'));
	});
});
