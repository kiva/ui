// Route for the "check your inbox" page shown after a guest starts claiming their account.
export const GUEST_CLAIM_ROUTE = {
	CHECK_INBOX: '/register/guest-check-inbox',
};

// Keys used to carry the claim request through history.state (kept out of the URL so PII never lands in
// query strings/logs). The page that sets them and the page that reads them share this one list, since a
// mismatch would silently drop the request.
export const GUEST_CLAIM_STATE_KEY = {
	EMAIL: 'guestClaimEmail',
	FIRST_NAME: 'guestClaimFirstName',
	LAST_NAME: 'guestClaimLastName',
};

// What startGuestAccountClaim returns once Auth0 has been asked to email the guest a password-reset link.
// Until the API change ships it returns the reset URL itself instead, which the form still follows.
export const GUEST_CLAIM_EMAIL_SENT = 'EMAIL_SENT';
