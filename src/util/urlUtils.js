function matchRoute(route, pattern) {
	// Match specific urls
	if (pattern === route) {
		return true;
	}
	// Match wildcard urls
	const fragment = pattern.replace('/*', '');
	if (pattern.includes('/*') && route.includes(fragment)) {
		return true;
	}
	return false;
}

/**
 * Check the current route against a list of restricted url fragments
 *
 * @param denyUrls Array of Url path fragments to exclude
 * @param allowUrls Array of Url path fragments to include
 * @param route Target url to check against
 * @returns Whether the URL is excluded
 */
export function isExcludedUrl(denyUrls, allowUrls, route) {
	if (allowUrls.length) {
		return !allowUrls.some(url => matchRoute(route, url));
	}
	return denyUrls.some(url => matchRoute(route, url));
}

/**
 * Given a base url and query params in the form of object key value pair, return a fully formed url
 *
 * @param {string} base - The base url string
 * @param {string} args - query params in the form of object key value pairs
 * @returns {string}
 */
export function getFullUrl(base, args) {
	if (!args || Object.keys(args).length === 0) return base;

	// remove hash portion of url if present
	const baseUrlWithoutHash = base.split('#')[0];
	// remove params portion of url if present
	const baseUrl = baseUrlWithoutHash.split('?')[0];
	const hashParams = base.split('#')[1] ? `#${base.split('#')[1]}` : '';
	const baseParams = base.split('?')[1] ? base.split('?')[1] : '';
	let querystring = Object.keys(args)
		.filter(key => {
			return !!args[key];
		})
		.map(key => {
			return `${key}=${encodeURIComponent(args[key])}`;
		})
		.join('&');

	// append base params if present
	if (baseParams) {
		querystring += `&${baseParams}`;
	}
	return `${baseUrl}${querystring ? `?${querystring}` : ''}${hashParams}`;
}

/**
 * checks and compares on if the page is a Corporate Campaign Page
 *
 * @param {Object}
 * @returns {String}
 */

export function isCCPage(
	route = {}
) {
	// Fetch route path
	return route.path?.substring(0, 4) === '/cc/';
}

// Only used to resolve relative values; it never appears in the returned path
const SAFE_PATH_BASE = 'https://www.kiva.org';
const WEB_PROTOCOLS = ['http:', 'https:'];

/**
 * Turn a url taken from user input (e.g. a doneUrl query param) into a path on this site,
 * so it is safe to use as a link href or redirect target.
 *
 * Relative values resolve from the site root. Absolute web urls keep only their path, query
 * and hash, whatever host they name. Anything else returns the fallback, including
 * javascript: and data: urls, however they are disguised (the URL parser drops the tabs
 * and newlines that browsers ignore).
 *
 * @param {*} url - The untrusted url
 * @param {string} fallback - Returned when the url is missing or unusable
 * @returns {string} A path that starts with a single /
 */
export function getSafePath(url, fallback = '/') {
	if (typeof url !== 'string' || !url.trim()) {
		return fallback;
	}
	let parsed;
	try {
		parsed = new URL(url, SAFE_PATH_BASE);
	} catch (e) {
		return fallback;
	}
	if (!WEB_PROTOCOLS.includes(parsed.protocol)) {
		return fallback;
	}
	// A path that starts with // would be read as another host
	const path = parsed.pathname.replace(/^\/+/, '/');
	return `${path}${parsed.search}${parsed.hash}`;
}
