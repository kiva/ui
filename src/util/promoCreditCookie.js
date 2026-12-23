export const BANNER_COOKIE_NAME = 'showPromoCreditPill';
export const KIVA_LENDING_CREDIT_COOKIE_NAME = 'kiva_lending_credit';
export const CUSTOM_UPC_BANNER_COOKIE_NAME = 'kvupcbanner';
// Copy the bar can show: a non-empty string. Anything else reads as none
const copyOrNull = copy => (typeof copy === 'string' && copy.length > 0 ? copy : null);

// A path on this site: one leading slash, so `//host`, `https:` and `javascript:` never pass
const isSameSitePath = link => typeof link === 'string' && link.startsWith('/') && !link.startsWith('//');

export const setPromoCreditBannerCookie = cookieStore => {
	cookieStore.set(BANNER_COOKIE_NAME, 'true', { path: '/' });
};

export const clearPromoCreditBannerCookie = cookieStore => {
	cookieStore.remove(BANNER_COOKIE_NAME, { path: '/' });
};

export const getPromoCreditBannerCookie = cookieStore => {
	return cookieStore.get(BANNER_COOKIE_NAME);
};

export const getKivaLendingCreditCookie = cookieStore => {
	const value = cookieStore.get(KIVA_LENDING_CREDIT_COOKIE_NAME);
	if (!value) return 0;

	try {
		// Cookie value is URL-encoded JSON set by monolith: {"amount":25,"campaign_id":null}
		// Used to display promo credit banner to logged-out users (they must login to actually use credits)
		const decoded = decodeURIComponent(value);
		const parsed = JSON.parse(decoded);

		// If parsed result is an object with amount field, use that
		if (parsed && typeof parsed === 'object' && 'amount' in parsed) {
			const amount = parseFloat(parsed.amount);
			return !Number.isNaN(amount) && amount > 0 ? amount : 0;
		}

		// If parsed result is a plain number (backwards compatibility)
		const numValue = parseFloat(parsed);
		return !Number.isNaN(numValue) && numValue > 0 ? numValue : 0;
	} catch (error) {
		// If JSON parsing fails entirely, try treating value as plain number
		const numValue = parseFloat(value);
		return !Number.isNaN(numValue) && numValue > 0 ? numValue : 0;
	}
};

export const clearKivaLendingCreditCookie = cookieStore => {
	cookieStore.remove(KIVA_LENDING_CREDIT_COOKIE_NAME, { path: '/' });
};

/**
 * The raw `kvupcbanner` cookie, written by the landing page when a universal code
 * was redeemed on a campaign that opted its header bar in. This app only reads it.
 */
export const getCustomUpcBannerCookie = cookieStore => cookieStore.get(CUSTOM_UPC_BANNER_COOKIE_NAME);

/** Forgets the way back to the landing page once the code has been spent at checkout. */
export const clearCustomUpcBannerCookie = cookieStore => {
	cookieStore.remove(CUSTOM_UPC_BANNER_COOKIE_NAME, { path: '/' });
};

/**
 * A cookie's JSON payload: the value as is when the store already parsed it, else the string parsed
 * as plain JSON or, failing that, URL-decoded first. Null when it holds no JSON at all.
 *
 * @param {unknown} raw
 * @returns {unknown}
 */
const parseStoredJson = raw => {
	if (typeof raw !== 'string') return raw;
	try {
		return JSON.parse(raw);
	} catch (error) {
		try {
			return JSON.parse(decodeURIComponent(raw));
		} catch (encodedError) {
			return null;
		}
	}
};

/**
 * The link and copy stored for `code`, or null when the cookie is absent, unparsable, written for
 * another code, or carries anything but a same-site path. The value is URL-encoded JSON
 * `{"c":code,"l":link,"t":copy}`; an already parsed object is accepted too.
 */
export const parseCustomUpcBanner = (raw, code) => {
	if (!code || !raw) return null;
	const stored = parseStoredJson(raw);
	if (typeof stored !== 'object' || stored === null) return null;
	if (typeof stored.c !== 'string' || stored.c.toLowerCase() !== code.toLowerCase()) return null;
	if (!isSameSitePath(stored.l)) return null;
	return { link: stored.l, copy: copyOrNull(stored.t) };
};
