import { getMyFirstLoan, shouldShowFirstLoan } from '#src/util/myFirstLoan';

const transaction = (loan, overrides = {}) => ({
	category: 'loan',
	createTime: '2020-01-01T00:00:00Z',
	loan,
	...overrides,
});

const loan = (overrides = {}) => ({
	id: 1,
	name: 'Rosa M.',
	status: 'paidBack',
	anonymizationLevel: 'none',
	...overrides,
});

describe('getMyFirstLoan', () => {
	it('returns null when there are no transactions', () => {
		expect(getMyFirstLoan([])).toBe(null);
		expect(getMyFirstLoan(null)).toBe(null);
	});

	it('returns null when every loan transaction is refunded', () => {
		const transactions = [
			transaction(loan({ status: 'refunded' })),
			transaction(loan({ id: 2, status: 'refunded' })),
		];
		expect(getMyFirstLoan(transactions)).toBe(null);
	});

	it('treats a refundedDate as refunded even when the status is stale', () => {
		const transactions = [
			transaction(loan({ status: 'paidBack', refundedDate: '2021-05-04' })),
		];
		expect(getMyFirstLoan(transactions)).toBe(null);
	});

	it('skips transactions that carry no loan', () => {
		const first = loan({ id: 7 });
		const transactions = [
			transaction(null),
			transaction(undefined, { category: 'donation' }),
			transaction(first),
		];
		expect(getMyFirstLoan(transactions)).toBe(first);
	});

	it('returns the loan of the first transaction in order', () => {
		const first = loan({ id: 1 });
		const second = loan({ id: 2 });
		expect(getMyFirstLoan([transaction(first), transaction(second)])).toBe(first);
	});

	it('returns the first non-refunded loan when earlier loans were refunded', () => {
		const first = loan({ id: 3 });
		const transactions = [
			transaction(loan({ id: 1, status: 'refunded' })),
			transaction(loan({ id: 2, status: 'refunded', refundedDate: '2020-03-01' })),
			transaction(first),
		];
		expect(getMyFirstLoan(transactions)).toBe(first);
	});

	it('returns the earliest loan even when it is anonymous, so privacy can hide the card', () => {
		const anonymous = loan({ id: 1, anonymizationLevel: 'full' });
		const later = loan({ id: 2 });
		expect(getMyFirstLoan([transaction(anonymous), transaction(later)])).toBe(anonymous);
	});
});

describe('shouldShowFirstLoan', () => {
	it('is false without a loan', () => {
		expect(shouldShowFirstLoan(null)).toBe(false);
		expect(shouldShowFirstLoan(undefined)).toBe(false);
	});

	it('is true for a loan the borrower has not fully anonymized', () => {
		expect(shouldShowFirstLoan(loan({ anonymizationLevel: 'none' }))).toBe(true);
		expect(shouldShowFirstLoan(loan({ anonymizationLevel: 'public' }))).toBe(true);
		expect(shouldShowFirstLoan(loan({ anonymizationLevel: 'pii' }))).toBe(true);
	});

	it('is false for a fully anonymized loan, whatever later loans look like', () => {
		expect(shouldShowFirstLoan(loan({ anonymizationLevel: 'full' }))).toBe(false);
		expect(shouldShowFirstLoan(loan({ anonymizationLevel: 'FULL' }))).toBe(false);
	});
});