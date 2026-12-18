export const NEW_USERS_CHECKOUT_EXP_KEY = 'new_users_checkout';
export const NEW_USERS_CHECKOUT_EXP_EVENT_ACTION = 'EXP-MP-3655-Jan2027';

// Provides a boolean to checkout components: true when the visitor sees the new users checkout version
export const NEW_USERS_CHECKOUT_EXP_INJECT_KEY = 'isNewUsersCheckoutVariant';

/**
 * Whether the visitor is a logged in user with no loans, or a logged out visitor who never logged in on this browser.
 *
 * Reads the checkout query, not page login state: that also turns true for guest checkout and after a popup login
 * that doesn't reload the loan count. A missing loan count keeps the user out rather than reading as 0.
 *
 * @param {object} data The checkout query data
 * @returns {boolean}
 */
export function isNewUsersCheckoutEligible(data) {
	if (data?.my?.userAccount?.id) {
		return data.my.loans?.totalCount === 0;
	}
	return data?.hasEverLoggedIn === false;
}
