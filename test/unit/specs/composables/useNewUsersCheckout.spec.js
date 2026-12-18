import { ref } from 'vue';
import useNewUsersCheckout from '#src/composables/useNewUsersCheckout';

describe('useNewUsersCheckout', () => {
	it('formats the item total as currency', () => {
		expect(useNewUsersCheckout(() => ({ itemTotal: '30' })).formattedTotal.value).toBe('$30.00');
		expect(useNewUsersCheckout(() => ({ itemTotal: '1234.5' })).formattedTotal.value).toBe('$1,234.50');
	});

	it('shows a zero total as $0.00', () => {
		expect(useNewUsersCheckout(() => ({ itemTotal: '0.00' })).formattedTotal.value).toBe('$0.00');
	});

	it('shows no total until the totals load', () => {
		expect(useNewUsersCheckout(() => ({})).formattedTotal.value).toBe('');
		expect(useNewUsersCheckout(() => undefined).formattedTotal.value).toBe('');
	});

	it('follows basket changes', () => {
		const totals = ref({ itemTotal: '25' });
		const { formattedTotal } = useNewUsersCheckout(totals);
		expect(formattedTotal.value).toBe('$25.00');

		totals.value = { itemTotal: '30' };

		expect(formattedTotal.value).toBe('$30.00');
	});
});
