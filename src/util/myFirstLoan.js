import { isLoanAnonymous } from '#src/util/myKiva/myKivaJourneyCardUtils';

/**
 * Whether a loan transaction's loan no longer counts as a loan this lender has.
 * `status` is the API's verdict; `refundedDate` catches loans whose status has not caught up.
 *
 * @param {object|null} loan - the `loan` of a `Transaction`
 * @returns {boolean}
 */
const isRefunded = loan => loan.status === 'refunded' || !!loan.refundedDate;

/**
 * The loan behind this lender's first loan transaction, the one the "Your first loan on Kiva"
 * card tells the story of.
 *
 * Transactions arrive oldest first. Refunded loans are passed over, but an anonymous loan is
 * returned: the card hides rather than reaching past it for a later, public loan
 * (CIT-5655 requirement 3).
 *
 * @param {Array<{loan: object|null}>|null|undefined} transactions - `my.transactions.values`
 * @returns {object|null} the earliest non-refunded loan, or null when there is none
 */
export function getMyFirstLoan(transactions) {
	const first = (transactions ?? [])
		.filter(transaction => !!transaction?.loan)
		.find(transaction => !isRefunded(transaction.loan));

	return first?.loan ?? null;
}

/**
 * Whether the card may name a borrower for this loan.
 *
 * @param {object|null} loan - the result of `getMyFirstLoan`
 * @returns {boolean}
 */
export function shouldShowFirstLoan(loan) {
	return !!loan && !isLoanAnonymous(loan);
}