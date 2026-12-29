import { render } from '@testing-library/vue';
import BasketItemsList from '#src/components/Checkout/BasketItemsList';
import { NEW_USERS_CHECKOUT_EXP_INJECT_KEY } from '#src/util/newUsersCheckoutExp';
import { globalOptions } from '../../../specUtils';

describe('BasketItemsList dividers', () => {
	const renderList = isVariant => render(BasketItemsList, {
		props: {
			loans: [{ id: 1 }, { id: 2 }],
			kivaCards: [{ id: 3 }],
			donations: [{ id: 4, price: '5.00' }],
		},
		global: {
			...globalOptions,
			stubs: { BasketItem: true, KivaCardItem: true, DonationItem: true },
			provide: { ...globalOptions.provide, [NEW_USERS_CHECKOUT_EXP_INJECT_KEY]: isVariant },
		},
	});

	const divided = container => [...container.querySelectorAll('li')]
		.map(li => li.classList.contains('tw-border-b'));

	it('divides every loan and Kiva Card row from the next in the variant', () => {
		const { container } = renderList(true);

		expect(divided(container)).toEqual([true, true, true, false]);
	});

	it('has no dividers in control', () => {
		const { container } = renderList(false);

		expect(divided(container)).toEqual([false, false, false, false]);
	});
});
