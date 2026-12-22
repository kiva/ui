import { nextTick } from 'vue';
import { render } from '@testing-library/vue';
import NewUsersCheckoutLayout from '#src/components/Checkout/NewUsersCheckoutLayout';

const renderComponent = ({ props = {}, slots = {} } = {}) => render(NewUsersCheckoutLayout, { props, slots });

describe('NewUsersCheckoutLayout', () => {
	it('renders the basket slot', () => {
		const { getByText } = renderComponent({ slots: { default: 'Basket items' } });

		expect(getByText('Basket items')).toBeTruthy();
	});

	it('shows the support summary title', () => {
		const { getByRole } = renderComponent();

		expect(getByRole('heading', { name: 'Your support summary' })).toBeTruthy();
	});

	it('renders the summary and footer slots', () => {
		const { getByTestId } = renderComponent({
			slots: { summary: 'Summary rows', footer: 'Footer buttons' },
		});

		expect(getByTestId('new-users-checkout-summary').textContent).toContain('Summary rows');
		expect(getByTestId('new-users-checkout-footer').textContent).toContain('Footer buttons');
	});

	it('shows the total in the footer', () => {
		const { getByTestId } = renderComponent({ props: { totals: { creditAmountNeeded: '30' } } });

		const total = getByTestId('new-users-checkout-footer-total');
		expect(total.textContent).toContain('Total:');
		expect(total.textContent).toContain('$30.00');
	});

	it('hides the footer when printing', () => {
		const { getByTestId } = renderComponent();

		expect(getByTestId('new-users-checkout-footer').classList).toContain('print:tw-hidden');
	});

	it('closes the card without the footer on desktop when nothing fills it', () => {
		const { getByTestId } = renderComponent();

		expect(getByTestId('new-users-checkout-footer').classList).toContain('lg:tw-hidden');
		expect(getByTestId('new-users-checkout-summary').classList).not.toContain('lg:tw-rounded-b-none');
	});

	it('keeps the footer inside the card on desktop when it has content', () => {
		const { getByTestId } = renderComponent({ slots: { footer: '<button>Continue</button>' } });

		expect(getByTestId('new-users-checkout-footer').classList).not.toContain('lg:tw-hidden');
		expect(getByTestId('new-users-checkout-summary').classList).toContain('lg:tw-rounded-b-none');
	});

	it('leaves the PayPal note to the order button', () => {
		const { queryByText } = renderComponent();

		expect(queryByText('Thanks to PayPal, Kiva receives free payment processing for all loans.')).toBeNull();
	});
});

describe('NewUsersCheckoutLayout footer while typing', () => {
	let view;
	const mockPointer = coarse => {
		vi.stubGlobal('matchMedia', query => ({
			matches: coarse && query === '(pointer: coarse)',
			media: query,
			addEventListener() {},
			removeEventListener() {},
		}));
	};
	const renderWithField = () => {
		view = render(NewUsersCheckoutLayout, {
			slots: { summary: '<input data-testid="field"><input type="checkbox" data-testid="box">' },
			container: document.body.appendChild(document.createElement('div')),
		});
		return view;
	};
	const footerClasses = () => view.getByTestId('new-users-checkout-footer').classList;

	afterEach(() => {
		view?.unmount();
		vi.unstubAllGlobals();
	});

	it('lets go of the bottom of the screen while a touch visitor types, and pins again after', async () => {
		mockPointer(true);
		renderWithField();
		expect(footerClasses()).toContain('tw-sticky');

		view.getByTestId('field').focus();
		await nextTick();
		expect(footerClasses()).toContain('tw-static');
		expect(footerClasses()).not.toContain('tw-sticky');

		view.getByTestId('field').blur();
		await new Promise(resolve => { setTimeout(resolve); });
		expect(footerClasses()).toContain('tw-sticky');
	});

	it('pins again when focus comes back to the page from a card field', async () => {
		mockPointer(true);
		renderWithField();
		const cardField = document.createElement('iframe');
		cardField.name = 'braintree-hosted-field-number';
		document.body.appendChild(cardField);
		cardField.focus();
		window.dispatchEvent(new Event('blur'));
		await new Promise(resolve => { setTimeout(resolve); });
		expect(footerClasses()).toContain('tw-static');

		cardField.remove();
		window.dispatchEvent(new Event('focus'));
		await new Promise(resolve => { setTimeout(resolve); });
		expect(footerClasses()).toContain('tw-sticky');
	});

	it('stays pinned when a touch visitor opens a wallet button', async () => {
		mockPointer(true);
		renderWithField();
		const walletButton = document.createElement('iframe');
		document.body.appendChild(walletButton);
		walletButton.focus();
		window.dispatchEvent(new Event('blur'));
		await new Promise(resolve => { setTimeout(resolve); });

		expect(footerClasses()).toContain('tw-sticky');
		walletButton.remove();
	});

	it('pins again when the keyboard closes while the field keeps focus', async () => {
		mockPointer(true);
		const viewport = new EventTarget();
		viewport.height = 400;
		vi.stubGlobal('visualViewport', viewport);
		renderWithField();
		view.getByTestId('field').focus();
		await nextTick();
		expect(footerClasses()).toContain('tw-static');

		viewport.height = 700;
		viewport.dispatchEvent(new Event('resize'));
		await nextTick();

		expect(footerClasses()).toContain('tw-sticky');
	});

	it('stays pinned when a touch visitor ticks a box', async () => {
		mockPointer(true);
		renderWithField();

		view.getByTestId('box').focus();
		await nextTick();
		expect(footerClasses()).toContain('tw-sticky');
	});

	it('stays pinned while typing with a mouse and keyboard', async () => {
		mockPointer(false);
		renderWithField();

		view.getByTestId('field').focus();
		await nextTick();
		expect(footerClasses()).toContain('tw-sticky');
	});
});

describe('NewUsersCheckoutLayout footer shadow', () => {
	let view;
	let reportVisibility;
	const SHADOW = 'new-users-checkout-footer-shadow';

	beforeEach(() => {
		vi.stubGlobal('IntersectionObserver', vi.fn(callback => {
			reportVisibility = ratios => callback([ratios].flat().map(intersectionRatio => ({ intersectionRatio })));
			return { observe: vi.fn(), disconnect: vi.fn() };
		}));
		vi.stubGlobal('matchMedia', query => ({ matches: query === '(pointer: coarse)', media: query }));
		view = render(NewUsersCheckoutLayout, {
			slots: { summary: '<input data-testid="field">' },
			container: document.body.appendChild(document.createElement('div')),
		});
	});

	afterEach(() => {
		view?.unmount();
		vi.unstubAllGlobals();
	});

	const footerClasses = () => view.getByTestId('new-users-checkout-footer').classList;

	it('casts a shadow while the footer is pinned over the page', async () => {
		reportVisibility(0.98);
		await nextTick();

		expect(footerClasses()).toContain(SHADOW);
	});

	it('drops the shadow once the footer settles in place at the end of the page', async () => {
		reportVisibility(0.98);
		await nextTick();
		reportVisibility(1);
		await nextTick();

		expect(footerClasses()).not.toContain(SHADOW);
	});

	it('goes by the latest report when several arrive at once', async () => {
		reportVisibility([0.98, 1]);
		await nextTick();

		expect(footerClasses()).not.toContain(SHADOW);
	});

	it('drops the shadow while a touch visitor types', async () => {
		reportVisibility(0.98);
		view.getByTestId('field').focus();
		await nextTick();

		expect(footerClasses()).not.toContain(SHADOW);
	});
});
