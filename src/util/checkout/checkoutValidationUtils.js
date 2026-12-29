import numeral from 'numeral';
import shopValidatePreCheckout from '#src/graphql/mutation/shopValidatePreCheckout.graphql';

const DEFAULT_VALIDATION_ERROR_MESSAGE = 'Pre-checkout validation failed';
export const BASKET_TOTAL_UNCONFIRMED_MESSAGE = 'We couldn\'t confirm your order total. Please try again.';

export async function validatePreCheckoutBasket({ apollo, kvTrackEvent } = {}) {
	const { data } = await apollo.mutate({
		mutation: shopValidatePreCheckout,
	});
	const validationResult = data?.shop?.validatePreCheckout;

	if (typeof validationResult !== 'undefined' && validationResult.length === 0) {
		kvTrackEvent?.('basket', 'Validate Basket', 'Validation Success');
		return true;
	}

	kvTrackEvent?.('basket', 'Validate Basket', 'Validation Failure');
	return validationResult;
}

// Resolves true or the message to show; credit can hide a change in the amount due, so item totals are compared
export async function confirmBasketTotal({
	apollo,
	query,
	variables,
	renderedTotal,
} = {}) {
	// Formatted before the refetch: its cache write can update the caller's value
	const expectedTotal = numeral(renderedTotal).format('0.00');
	const { data } = await apollo.query({ query, variables, fetchPolicy: 'network-only' });
	const currentTotal = data?.shop?.basket?.totals?.itemTotal ?? null;

	if (currentTotal === null) {
		return BASKET_TOTAL_UNCONFIRMED_MESSAGE;
	}
	if (numeral(currentTotal).format('0.00') !== expectedTotal) {
		return 'Your order total changed. Please review it and try again.';
	}
	return true;
}

export function formatPreCheckoutValidationErrors(errors = []) {
	if (!Array.isArray(errors)) {
		return DEFAULT_VALIDATION_ERROR_MESSAGE;
	}

	return errors
		.map(({
			error,
			extension,
			message,
			success,
			value,
		}) => (
			value || error || message || extension?.code || (success === false ? DEFAULT_VALIDATION_ERROR_MESSAGE : '')
		))
		.filter(Boolean)
		.join(' | ') || DEFAULT_VALIDATION_ERROR_MESSAGE;
}
