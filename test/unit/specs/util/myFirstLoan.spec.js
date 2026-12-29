import getFirstFundedTransaction from '#src/util/myFirstLoan';

const transaction = (id, status = 'ended', loan = {}) => ({
	createTime: `2020-01-0${id}T00:00:00Z`,
	loan: {
		id, status, refundedDate: null, ...loan
	},
});

describe('getFirstFundedTransaction', () => {
	it.each([[[]], [null], [undefined]])('returns null for %o', transactions => {
		expect(getFirstFundedTransaction(transactions)).toBe(null);
	});

	it.each(['funded', 'raised', 'payingBack', 'ended', 'defaulted'])('accepts a %s loan', status => {
		const first = transaction(1, status);

		expect(getFirstFundedTransaction([first, transaction(2)])).toBe(first);
	});

	it.each([
		'refunded', 'expired', 'inactiveExpired', 'inactive', 'deleted', 'fundraising', 'reviewed', 'issue',
	])('passes over a %s loan', status => {
		const second = transaction(2);

		expect(getFirstFundedTransaction([transaction(1, status), second])).toBe(second);
	});

	it('passes over a loan with a refunded date whatever its status', () => {
		const second = transaction(2);

		expect(getFirstFundedTransaction([transaction(1, 'ended', { refundedDate: '2021-05-04' }), second]))
			.toBe(second);
	});

	it('passes over transactions with no loan', () => {
		const second = transaction(2);

		expect(getFirstFundedTransaction([null, { loan: null }, second])).toBe(second);
	});

	it('returns null when no loan was funded', () => {
		expect(getFirstFundedTransaction([transaction(1, 'refunded'), transaction(2, 'expired')])).toBe(null);
	});
});
