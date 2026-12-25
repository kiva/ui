const WWW_PREFIX = 'www.';

/**
 * Returns a doneUrl that is safe to redirect to, or the fallback if it leads outside of Kiva
 *
 * @param {string} doneUrl The requested url, which may come from a user
 * @param {Object} options
 * @param {string} options.host The www host for the current environment
 * @param {boolean} options.allowAdminHosts Whether to also allow the environment's admin and partners hosts
 * @param {string|null} options.fallback The value to return when the doneUrl is missing or not allowed
 * @returns {string|null} A path for the www host, a full url for the admin and partners hosts, or the fallback
 */
export function getSafeDoneUrl(doneUrl, { host, allowAdminHosts = false, fallback = '/' }) {
	if (!doneUrl || typeof doneUrl !== 'string') {
		return fallback;
	}

	let url;
	try {
		url = new URL(doneUrl, `https://${host}`);
	} catch {
		return fallback;
	}

	if (url.username || url.password) {
		return fallback;
	}

	if (url.host === host && ['http:', 'https:'].includes(url.protocol)) {
		// Browsers treat a path starting with // as another host
		return `${url.pathname.replace(/^\/+/, '/')}${url.search}${url.hash}`;
	}

	if (allowAdminHosts && url.protocol === 'https:' && host.startsWith(WWW_PREFIX)) {
		const domain = host.slice(WWW_PREFIX.length);
		if ([`admin.${domain}`, `partners.${domain}`].includes(url.host)) {
			return url.href;
		}
	}

	return fallback;
}
