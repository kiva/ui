import _get from 'lodash/get';
import numeral from 'numeral';
import * as Sentry from '@sentry/vue';
import shopBasketUpdate from '#src/graphql/query/checkout/shopBasketUpdate.graphql';
import shopValidateGuestBasket from '#src/graphql/mutation/shopValidateGuestPreCheckout.graphql';
import validateLenderEmailForPromo from '#src/graphql/mutation/checkout/validateLenderEmailForPromo.graphql';
import shopCheckout from '#src/graphql/mutation/shopCheckout.graphql';
import shopCheckoutAsync from '#src/graphql/mutation/shopCheckoutAsync.graphql';
import showVerificationLightbox from '#src/graphql/mutation/checkout/showVerificationLightbox.graphql';
import logFormatter from '#src/util/logFormatter';
import checkInjections from '#src/util/injectionCheck';
import { validatePreCheckoutBasket } from '#src/util/checkout/checkoutValidationUtils';
import { CHECKOUT_IN_PROGRESS_MESSAGE, isCheckoutInProgress } from '#src/util/basketUtils';

const injections = ['apollo', 'cookieStore'];

export default {
	methods: {
		/**
		 * Call the shop validateCheckout graphql query
		 * - This validates the current basket returning any errors that need to be addressed
		 *
		 * @returns {Promise}
		 */
		validateBasket() {
			checkInjections(this, injections);

			return validatePreCheckoutBasket({
				apollo: this.apollo,
				kvTrackEvent: this.$kvTrackEvent
			}).catch(errorResponse => {
				logFormatter(errorResponse, 'error');
				Sentry.captureException(errorResponse);
				throw errorResponse;
			});
		},

		/**
		 * Compare the basket total on screen with the server's right before a credit checkout
		 * - Credit can cover a changed basket, so the amount due alone would not show the change
		 *
		 * @param {String|Number} renderedTotal
		 * @returns {Promise<Boolean>} false after telling the lender why
		 */
		confirmBasketTotal(renderedTotal) {
			checkInjections(this, injections);

			// Formatted before the refetch: its cache write can update the caller's prop
			const expectedTotal = numeral(renderedTotal).format('0.00');
			return this.apollo.query({
				query: shopBasketUpdate,
				fetchPolicy: 'network-only',
			})
				.then(({ data }) => data?.shop?.basket?.totals?.itemTotal ?? null)
				.catch(errorResponse => {
					logFormatter(errorResponse, 'error');
					Sentry.captureException(errorResponse);
					return null;
				})
				.then(currentTotal => {
					if (currentTotal !== null && numeral(currentTotal).format('0.00') === expectedTotal) {
						return true;
					}
					this.$showTipMsg(
						currentTotal === null
							? 'We couldn\'t confirm your order total. Please try again.'
							: 'Your order total changed. Please review it and try again.',
						'error'
					);
					return false;
				});
		},

		/**
		 * Call the shop validateCheckout graphql query, using a guest email
		 * - This validates the current basket for a guest checkout, returning any errors that need to be addressed
		 *
		 * @returns {Promise}
		 */
		validateGuestBasket(guestEmail, emailUpdates) {
			checkInjections(this, injections);

			return new Promise((resolve, reject) => {
				this.apollo.mutate({
					mutation: shopValidateGuestBasket,
					variables: {
						email: guestEmail,
						emailOptIn: emailUpdates,
						visitorId: this.cookieStore.get('uiv') || null
					}
				}).then(data => {
					const validationResult = _get(data, 'data.shop.validatePreCheckout');
					if (typeof validationResult !== 'undefined' && validationResult.length === 0) {
						this.$kvTrackEvent('basket', 'Validate Guest Basket', 'Validation Success');
						resolve(true);
					} else {
						this.$kvTrackEvent('basket', 'Validate Guest Basket', 'Validation Failure');
						resolve(validationResult);
					}
				}).catch(errorResponse => {
					logFormatter(errorResponse, 'error');
					Sentry.captureException(errorResponse);
					reject(errorResponse);
				});
			});
		},
		/**
		 * Call the shop validateCheckout graphql query, using a guest email, a promo fund id and managed account id
		 * - This validates the current basket for a promo basket guest checkout,
		 * returning any errors that need to be addressed
		 *
		 * @returns {Promise}
		 */
		validateGuestPromoBasket(guestEmail, emailUpdates, promoFundId, managedAccountId) {
			checkInjections(this, injections);

			return new Promise((resolve, reject) => {
				this.apollo.mutate({
					mutation: validateLenderEmailForPromo,
					variables: {
						lenderEmailAddress: guestEmail,
						promoFundId: Number(promoFundId),
						managedAccountId: Number(managedAccountId),
					}
				}).then(() => {
					resolve(this.validateGuestBasket(guestEmail, emailUpdates));
				}).catch(errorResponse => {
					logFormatter(errorResponse, 'error');
					Sentry.captureException(errorResponse);
					reject(errorResponse);
				});
			});
		},
		/**
		 * Call the shop checkout graphql mutation
		 * - This checks out the basket using Kiva credit
		 * @param {Boolean} promoGuestBasketEnabled
		 * @param {Boolean} useAsync - This can become default after initial rollout
		 * @returns {Promise}
		 */
		checkoutBasket(promoGuestBasketEnabled = false, useAsync = false) {
			checkInjections(this, injections);
			let mutObj = {
				mutation: useAsync ? shopCheckoutAsync : shopCheckout
			};
			// Promo guest basket call to checkout graphql endpoint requires a visitor id.
			if (promoGuestBasketEnabled) {
				mutObj = {
					mutation: useAsync ? shopCheckoutAsync : shopCheckout,
					variables: {
						visitorId: this.cookieStore.get('uiv') || null
					}
				};
			}
			return new Promise((resolve, reject) => {
				this.apollo.mutate(mutObj).then(data => {
					const transactionId = useAsync ? data?.data?.shop?.checkoutAsync : data?.data?.shop?.checkout;
					if (transactionId !== null) {
						// succesful transaction;
						resolve(transactionId);
					}
					// checkout failed
					resolve(data);
				}).catch(errorResponse => {
					logFormatter(errorResponse, 'error');
					Sentry.captureException(errorResponse);
					reject(errorResponse);
				});
			});
		},

		/* Handle Various errors from GraphQL
		 * @param {Object} errorResponse contains errors node with array of errors
		 */
		showCheckoutError(errorResponse = [], ignoreAuth = false) {
			checkInjections(this, injections);

			// const errors = _get(errorResponse, 'errors');
			let errorMessages = '';
			// When validation or checkout fails and errors object is returned along with the data
			errorResponse.forEach(({
				error,
				value,
				extension,
				message
			}) => {
				let errorMessage = value || message;
				const errorType = error || extension?.code;

				/* eslint-disable max-len */
				// update error messages for new checkout context (Original messages reference a different user flow)
				if (errorType === 'ERROR_OWN_LOAN') {
					// Original Message: As a Kiva borrower, you cannot support your own fundraising loan on Kiva.  Please go back to the basket to remove your loan.
					errorMessage = 'As a Kiva borrower, you cannot support your own fundraising loan on Kiva. Please remove your loan before completing checkout.';
				}
				if (errorType === 'ERROR_OVER_DAILY_LIMIT') {
					// Original Message: You can not purchase more than $2,000 of Kiva Codes per day. Please click the back button amd remove Kiva Card(s)
					errorMessage = 'You can not purchase more than $2,000 of Kiva Codes per day. Please remove the Kiva Card(s) from your basket.';
				}
				if (isCheckoutInProgress(errorType)) {
					// Original message is an engineer-written placeholder
					errorMessage = CHECKOUT_IN_PROGRESS_MESSAGE;
				}
				/* eslint-enable max-len */

				if (errorType === 'api.authenticationRequired' && ignoreAuth) {
					return;
				}

				// Log validation errors. Checkout contention is expected, not a defect.
				if (!isCheckoutInProgress(errorType)) {
					Sentry.captureException(`${errorType}:${errorMessage}`);
				}

				// Show the verification lightbox if basket is not verified, and don't show a tip message
				if (errorType === 'basket_requires_verification') {
					this.apollo.mutate({ mutation: showVerificationLightbox });
					return;
				}

				// Handle multiple errors
				if (errorMessages !== '') {
					errorMessages = `${errorMessages} | ${errorMessage}`;
				} else {
					errorMessages = errorMessage;
				}
			});

			if (errorMessages) {
				this.$showTipMsg(errorMessages, 'error');
				this.$kvTrackEvent('basket', 'error-checkout-cta', errorMessages);
			}
		},

		/* Format checkoutStatus Error into standard error message array
		 * @param {Object} checkoutStatus contains errorCode and errorMessage fields on the object
		 * @returns {Array} array of formatted error objects
		 */
		formatCheckoutStatusError(checkoutStatus = {}) {
			return [{
				error: checkoutStatus?.errorCode,
				message: `${checkoutStatus?.errorMessage}, Status: ${checkoutStatus?.status}`,
			}];
		},

		/* Redirect to the thanks
		 * @param transactionId
		 */
		redirectToThanks(transactionId, additionalQueryParams) {
			checkInjections(this, injections);
			if (transactionId) {
				this.cookieStore.remove('kvbskt', { path: '/', secure: true });
				// eslint-disable-next-line max-len
				window.location = `/checkout/post-purchase?kiva_transaction_id=${transactionId}${additionalQueryParams}`;
			}
		}
	}
};
