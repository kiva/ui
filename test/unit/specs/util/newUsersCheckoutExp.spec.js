import { isNewUsersCheckoutEligible } from '#src/util/newUsersCheckoutExp';

const loggedIn = loans => ({ my: { userAccount: { id: 1 }, loans }, hasEverLoggedIn: true });

describe('newUsersCheckoutExp', () => {
	describe('isNewUsersCheckoutEligible', () => {
		it.each([
			['a logged out visitor who never logged in on this browser', { my: null, hasEverLoggedIn: false }, true],
			['a logged out visitor who logged in before on this browser', { my: null, hasEverLoggedIn: true }, false],
			['a logged in user with no loans', loggedIn({ totalCount: 0 }), true],
			['a logged in user with loans', loggedIn({ totalCount: 3 }), false],
			['a logged in user whose loan count did not load', loggedIn(null), false],
			['missing checkout data', undefined, false],
		])('handles %s', (label, data, expected) => {
			expect(isNewUsersCheckoutEligible(data)).toBe(expected);
		});
	});
});
