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
		const { getByTestId } = renderComponent({ props: { totals: { itemTotal: '30' } } });

		const total = getByTestId('new-users-checkout-footer-total');
		expect(total.textContent).toContain('Total:');
		expect(total.textContent).toContain('$30.00');
	});

	it('hides the footer when printing', () => {
		const { getByTestId } = renderComponent();

		expect(getByTestId('new-users-checkout-footer').classList).toContain('print:tw-hidden');
	});
});
