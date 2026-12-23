import {
	DEFAULTED,
	ENDED,
	FUNDED,
	PAYING_BACK,
	RAISED,
} from '#src/api/fixtures/LoanStatusEnum';

const FUNDED_STATUSES = [FUNDED, RAISED, PAYING_BACK, ENDED, DEFAULTED];

/**
 * The lender's first purchase of a loan that went on to be funded and wasn't refunded.
 *
 * @param {Array<object>|null} [transactions] - Loan purchases, oldest first
 * @returns {object|null}
 */
export default function getFirstFundedTransaction(transactions) {
	return transactions?.find(transaction => {
		const loan = transaction?.loan;
		return FUNDED_STATUSES.includes(loan?.status) && !loan.refundedDate;
	}) ?? null;
}
