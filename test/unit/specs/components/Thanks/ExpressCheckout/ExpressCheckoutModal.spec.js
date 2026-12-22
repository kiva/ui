/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { flushPromises, mount } from '@vue/test-utils';
import ExpressCheckoutModal from '#src/components/Thanks/ExpressCheckout/ExpressCheckoutModal';

const {
	mockCaptureException,
	mockCreateBasket,
	mockExecuteOneTimeCheckout,
	mockFormatPreCheckoutValidationErrors,
	mockGetCheckoutTrackingData,
	mockGetClientToken,
	mockLogFormatter,
	mockPush,
	mockShowTipMsg,
	mockTrackFBTransaction,
	mockTrackTransactionEvent,
	mockValidatePreCheckoutBasket,
	mockWatchBasketTotals,
} = vi.hoisted(() => ({
	mockCaptureException: vi.fn(),
	mockCreateBasket: vi.fn(),
	mockExecuteOneTimeCheckout: vi.fn(),
	mockFormatPreCheckoutValidationErrors: vi.fn(),
	mockGetCheckoutTrackingData: vi.fn(),
	mockGetClientToken: vi.fn(),
	mockLogFormatter: vi.fn(),
	mockPush: vi.fn(),
	mockShowTipMsg: vi.fn(),
	mockTrackFBTransaction: vi.fn(),
	mockTrackTransactionEvent: vi.fn(),
	mockValidatePreCheckoutBasket: vi.fn(),
	mockWatchBasketTotals: vi.fn(),
}));

vi.mock('@kiva/kv-analytics', () => ({
	trackFBTransaction: mockTrackFBTransaction,
}));

vi.mock('vue-router', () => ({
	useRouter: () => ({ push: mockPush }),
}));

vi.mock('@kiva/kv-components', () => ({
	KvButton: {
		props: ['state'],
		template: '<button type="submit" :disabled="state === \'disabled\'"><slot /></button>',
	},
	KvLightbox: {
		props: ['preventClose', 'title', 'visible'],
		// eslint-disable-next-line max-len
		template: '<div v-if="visible" data-testid="lightbox" :data-prevent-close="preventClose">{{ title }}<slot /></div>',
	},
	KvLoadingPlaceholder: {
		template: '<div data-testid="loading-placeholder"></div>',
	},
}));

vi.mock('@kiva/kv-shop', () => ({
	basketTotalsQuery: 'basketTotalsQuery',
	createBasket: mockCreateBasket,
	executeOneTimeCheckout: mockExecuteOneTimeCheckout,
	getBasketID: vi.fn(() => 'basket-123'),
	getCheckoutTrackingData: mockGetCheckoutTrackingData,
	getClientToken: mockGetClientToken,
	KvPaymentSelect: { template: '<div data-testid="payment-select" />' },
	trackTransactionEvent: mockTrackTransactionEvent,
	useBraintreeDropIn: vi.fn(() => 'dropin-instance'),
	watchBasketTotals: mockWatchBasketTotals,
}));

vi.mock('#src/components/Thanks/ExpressCheckout/ExpressCheckoutTotals', () => ({
	default: {
		emits: ['updating-totals'],
		// Stand-in so a test can raise and lower the in-flight state by hand
		template: `<div data-testid="express-checkout-totals">
			<button type="button" data-testid="totals-updating-on" @click="$emit('updating-totals', true)" />
			<button type="button" data-testid="totals-updating-off" @click="$emit('updating-totals', false)" />
		</div>`,
	},
}));

vi.mock('#src/composables/useTipMessage', () => ({
	default: () => ({ $showTipMsg: mockShowTipMsg }),
}));

vi.mock('#src/util/checkout/checkoutValidationUtils', async importOriginal => ({
	...await importOriginal(),
	formatPreCheckoutValidationErrors: mockFormatPreCheckoutValidationErrors,
	validatePreCheckoutBasket: mockValidatePreCheckoutBasket,
}));

vi.mock('@sentry/vue', () => ({
	captureException: mockCaptureException,
}));

vi.mock('#src/util/logFormatter', () => ({
	default: mockLogFormatter,
}));

describe('ExpressCheckoutModal', () => {
	let wrapper;
	let apollo;
	let totalsSubscription;

	const basketTotals = itemTotal => ({
		data: { shop: { basket: { totals: { itemTotal, creditAmountNeeded: '0.00' } } } },
	});

	const mountClosed = () => {
		totalsSubscription = { unsubscribe: vi.fn() };
		apollo = {
			query: vi.fn().mockResolvedValue(basketTotals('25.00')),
		};
		mockGetClientToken.mockResolvedValue('client-token');
		mockWatchBasketTotals.mockReturnValue({
			subscribe: vi.fn(({ next }) => {
				next(basketTotals('25.00'));
				return totalsSubscription;
			}),
		});

		wrapper = mount(ExpressCheckoutModal, {
			global: {
				provide: {
					apollo,
					$appConfig: {},
				},
			},
			props: {
				loan: { id: 123, name: 'Amina' },
			},
		});
	};

	const mountComponent = async () => {
		mountClosed();
		wrapper.vm.openLoading();
		await wrapper.vm.loadPaymentDetails();
		await flushPromises();
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		wrapper?.unmount();
	});

	it('redirects to the basket and does not checkout when pre-checkout validation fails', async () => {
		await mountComponent();
		const validationErrors = [{ error: 'ERROR_OWN_LOAN', value: 'Cannot buy own loan' }];
		mockValidatePreCheckoutBasket.mockResolvedValue(validationErrors);
		mockFormatPreCheckoutValidationErrors.mockReturnValue('Cannot buy own loan');

		await wrapper.find('form').trigger('submit');
		await flushPromises();

		expect(mockValidatePreCheckoutBasket).toHaveBeenCalledWith({ apollo });
		expect(mockExecuteOneTimeCheckout).not.toHaveBeenCalled();
		expect(mockLogFormatter).toHaveBeenCalledWith(
			'ExpressCheckoutModal validation failed: Cannot buy own loan',
			'error',
		);
		expect(mockPush).toHaveBeenCalledWith('/basket');
		expect(wrapper.emitted('close')).toHaveLength(1);
	});

	it('continues checkout when pre-checkout validation passes', async () => {
		await mountComponent();
		mockValidatePreCheckoutBasket.mockResolvedValue(true);
		mockExecuteOneTimeCheckout.mockResolvedValue({
			data: {
				checkoutStatus: {
					status: 'COMPLETED',
					receipt: { checkoutId: '456' },
				},
			},
		});

		await wrapper.find('form').trigger('submit');
		await flushPromises();

		expect(mockExecuteOneTimeCheckout).toHaveBeenCalledWith({
			apollo,
			deactivateRedirect: true,
		});
		expect(mockTrackTransactionEvent).toHaveBeenCalledWith({
			apollo,
			transactionId: 456,
		});
		expect(mockCreateBasket).toHaveBeenCalledWith(apollo);
		expect(wrapper.emitted('checkout-complete')?.[0][0]).toMatchObject({
			transactionId: '456',
			amount: '0.00',
		});
	});

	it('renders the card with correct heading', async () => {
		await mountComponent();
		expect(wrapper.text()).toContain('Confirm payment');
	});

	// executeOneTimeCheckout runs trackSuccess internally (kv-shop), which fires Meta Purchase + GA +
	// Optimizely for this checkoutId. Tracking again here would double-count the Purchase.
	it('does not track the transaction itself — kv-shop already did', async () => {
		await mountComponent();
		mockValidatePreCheckoutBasket.mockResolvedValue(true);
		mockExecuteOneTimeCheckout.mockResolvedValue({
			data: {
				checkoutStatus: {
					status: 'COMPLETED',
					receipt: { checkoutId: '456' },
				},
			},
		});

		await wrapper.find('form').trigger('submit');
		await flushPromises();

		expect(mockExecuteOneTimeCheckout).toHaveBeenCalled();
		expect(mockTrackFBTransaction).not.toHaveBeenCalled();
		expect(mockGetCheckoutTrackingData).not.toHaveBeenCalled();
	});

	describe('when the basket changed after the modal opened', () => {
		it('stops with the order total changed message and keeps the modal open', async () => {
			await mountComponent();
			mockValidatePreCheckoutBasket.mockResolvedValue(true);
			// Credit still covers the basket, so only the item total gives the change away
			apollo.query.mockResolvedValue(basketTotals('50.00'));

			await wrapper.find('form').trigger('submit');
			await flushPromises();

			expect(mockExecuteOneTimeCheckout).not.toHaveBeenCalled();
			expect(mockShowTipMsg).toHaveBeenCalledWith(
				'Your order total changed. Please review it and try again.',
				'error',
			);
			expect(wrapper.find('form').exists()).toBe(true);
			expect(wrapper.emitted('close')).toBeUndefined();
		});

		it('does not pay when the total cannot be confirmed', async () => {
			await mountComponent();
			mockValidatePreCheckoutBasket.mockResolvedValue(true);
			apollo.query.mockResolvedValue({ data: {} });

			await wrapper.find('form').trigger('submit');
			await flushPromises();

			expect(mockExecuteOneTimeCheckout).not.toHaveBeenCalled();
			expect(mockShowTipMsg).toHaveBeenCalledWith(
				'We couldn\'t confirm your order total. Please try again.',
				'error',
			);
			expect(wrapper.find('form').exists()).toBe(true);
		});

		it('does not pay and keeps the modal open when the total check fails to load', async () => {
			await mountComponent();
			mockValidatePreCheckoutBasket.mockResolvedValue(true);
			const error = new Error('Failed to fetch');
			apollo.query.mockRejectedValue(error);

			await wrapper.find('form').trigger('submit');
			await flushPromises();

			expect(mockExecuteOneTimeCheckout).not.toHaveBeenCalled();
			expect(mockShowTipMsg).toHaveBeenCalledWith(
				'We couldn\'t confirm your order total. Please try again.',
				'error',
			);
			expect(mockLogFormatter).toHaveBeenCalledWith(expect.any(String), 'error', { error });
			expect(mockCaptureException).toHaveBeenCalledWith(error);
			expect(wrapper.find('form').exists()).toBe(true);
			expect(wrapper.emitted('close')).toBeUndefined();
			expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined();
		});
	});

	describe('while the totals are updating', () => {
		it('disables the pay button until the change settles', async () => {
			await mountComponent();

			await wrapper.find('[data-testid="totals-updating-on"]').trigger('click');
			expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined();

			await wrapper.find('[data-testid="totals-updating-off"]').trigger('click');
			expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined();
		});
	});

	describe('loading state', () => {
		it('openLoading shows the lightbox with the skeleton and no form, synchronously', async () => {
			mountClosed();

			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();

			expect(wrapper.find('[data-testid="lightbox"]').exists()).toBe(true);
			expect(wrapper.find('[data-testid="express-checkout-loading"]').exists()).toBe(true);
			expect(wrapper.find('form').exists()).toBe(false);
			// Skeleton renders synchronously without a totals fetch. The client
			// token is prefetched here (fire-and-forget) but not awaited for the
			// render, so the skeleton still appears instantly.
			expect(apollo.query).not.toHaveBeenCalled();
			expect(mockGetClientToken).toHaveBeenCalledTimes(1);
		});

		it('loadPaymentDetails swaps the skeleton for the form and returns true', async () => {
			mountClosed();
			wrapper.vm.openLoading();

			const result = await wrapper.vm.loadPaymentDetails();
			await flushPromises();

			expect(result).toBe(true);
			expect(wrapper.find('form').exists()).toBe(true);
			expect(wrapper.find('[data-testid="express-checkout-loading"]').exists()).toBe(false);
		});

		it('prefetches the client token in openLoading and reuses it in loadPaymentDetails', async () => {
			mountClosed();

			wrapper.vm.openLoading();
			// Token fetch starts the instant the skeleton opens...
			expect(mockGetClientToken).toHaveBeenCalledTimes(1);

			await wrapper.vm.loadPaymentDetails();
			await flushPromises();

			// ...and loadPaymentDetails awaits that same in-flight promise rather
			// than firing a second serial request.
			expect(mockGetClientToken).toHaveBeenCalledTimes(1);
			expect(wrapper.find('form').exists()).toBe(true);
		});

		it('prevents dismissing the skeleton while loading', async () => {
			mountClosed();
			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();

			expect(wrapper.find('[data-testid="lightbox"]').attributes('data-prevent-close')).toBe('true');
		});

		it('allows dismissing once the form is loaded', async () => {
			mountClosed();
			wrapper.vm.openLoading();
			await wrapper.vm.loadPaymentDetails();
			await flushPromises();

			expect(wrapper.find('[data-testid="lightbox"]').attributes('data-prevent-close')).toBe('false');
		});

		it('loadPaymentDetails shows a toast and returns false when the token fetch fails', async () => {
			mountClosed();
			// Reject the prefetch that openLoading() kicks off.
			mockGetClientToken.mockRejectedValueOnce(new Error('token boom'));
			wrapper.vm.openLoading();

			const result = await wrapper.vm.loadPaymentDetails();
			await flushPromises();

			expect(result).toBe(false);
			expect(mockShowTipMsg).toHaveBeenCalledWith('token boom', 'error');
			expect(wrapper.find('form').exists()).toBe(false);
		});

		it('does not reveal the form when the lightbox was closed while loading (reveal guard)', async () => {
			mountClosed();

			// Hold the token fetch (started by openLoading) open so we can close mid-load
			let resolveToken;
			mockGetClientToken.mockImplementationOnce(
				() => new Promise(resolve => { resolveToken = resolve; }),
			);
			wrapper.vm.openLoading();

			const loadPromise = wrapper.vm.loadPaymentDetails();
			await flushPromises();

			// User dismisses the skeleton while the token is in flight
			wrapper.vm.closeLightbox();
			resolveToken('client-token');

			const result = await loadPromise;
			await flushPromises();

			expect(result).toBe(false);
			expect(wrapper.find('form').exists()).toBe(false);
			expect(mockWatchBasketTotals).not.toHaveBeenCalled();
		});

		it('abortLightbox closes without emitting close; closeLightbox emits close', async () => {
			mountClosed();
			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();
			// isOpen lets the composable skip checkout work when the skeleton is gone
			expect(wrapper.vm.isOpen()).toBe(true);

			wrapper.vm.abortLightbox();
			await wrapper.vm.$nextTick();
			expect(wrapper.find('[data-testid="lightbox"]').exists()).toBe(false);
			expect(wrapper.vm.isOpen()).toBe(false);
			expect(wrapper.emitted('close')).toBeUndefined();

			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();
			wrapper.vm.closeLightbox();
			await wrapper.vm.$nextTick();
			expect(wrapper.emitted('close')).toHaveLength(1);
		});

		it('reopening after close starts back in the skeleton state', async () => {
			await mountComponent();
			expect(wrapper.find('form').exists()).toBe(true);

			wrapper.vm.closeLightbox();
			await wrapper.vm.$nextTick();

			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();

			expect(wrapper.find('[data-testid="express-checkout-loading"]').exists()).toBe(true);
			expect(wrapper.find('form').exists()).toBe(false);
		});

		it('renders the card with correct heading while loading', async () => {
			mountClosed();
			wrapper.vm.openLoading();
			await wrapper.vm.$nextTick();

			expect(wrapper.text()).toContain('Adding to basket');
		});
	});
});
