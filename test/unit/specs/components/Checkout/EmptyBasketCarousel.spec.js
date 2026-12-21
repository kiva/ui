import EmptyBasketCarousel from '#src/components/Checkout/EmptyBasketCarousel';
import { runLoansQuery } from '#src/util/loanSearch/dataUtils';

vi.mock('#src/util/loanSearch/dataUtils', () => ({ runLoansQuery: vi.fn() }));
vi.mock('#src/util/aiLoanPillsUtils', () => ({ withAiPills: vi.fn((apollo, loans) => Promise.resolve(loans)) }));

describe('EmptyBasketCarousel.vue loading its loans', () => {
	it('is loading until the loans arrive', async () => {
		let resolveLoans;
		runLoansQuery.mockReturnValue(new Promise(resolve => { resolveLoans = resolve; }));
		const context = {
			apollo: {},
			loading: false,
			randomLoans: [],
			$emit: vi.fn(),
		};

		const loaded = EmptyBasketCarousel.methods.loadLoans.call(context);

		expect(context.loading).toBe(true);
		expect(context.$emit).toHaveBeenLastCalledWith('updating-totals', true);

		resolveLoans({ loans: [{ id: 1 }] });
		await loaded;

		expect(context.loading).toBe(false);
		expect(context.$emit).toHaveBeenLastCalledWith('updating-totals', false);
	});
});

describe('EmptyBasketCarousel.vue removed from the page', () => {
	const beforeUnmount = context => EmptyBasketCarousel.beforeUnmount.call(context);

	beforeEach(() => {
		vi.spyOn(window, 'removeEventListener').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('ends the updating state when its loans are still loading', () => {
		const context = { loading: true, handleResize: vi.fn(), $emit: vi.fn() };

		beforeUnmount(context);

		expect(context.$emit).toHaveBeenCalledWith('updating-totals', false);
	});

	it('leaves the updating state alone once its loans have loaded', () => {
		const context = { loading: false, handleResize: vi.fn(), $emit: vi.fn() };

		beforeUnmount(context);

		expect(context.$emit).not.toHaveBeenCalled();
	});
});
