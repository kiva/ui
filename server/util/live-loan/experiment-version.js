import { parseCookie, stringifySetCookie } from 'cookie';
import { ADS_LANDING_PAGE_EXPERIMENT_COOKIE } from '../../../src/util/experiment/adsLandingPageExperiment.js';
import assignVersionForLoginId from '../../../src/util/experiment/assignVersionForLoginId.js';
import fetchGraphQL from '../fetchGraphQL.js';
import { error } from '../log.js';
import { getFromCache, setToCache } from '../memJsUtils.js';

const SETUIAB_QUERY_PARAM = 'setuiab';
const VISITOR_ID_HEADER = 'fastly-kv-uiv';
const VISITOR_ID_COOKIE = 'uiv';
const LOGIN_COOKIE = 'kvu';
const EXPERIMENT_SETTING_CACHE_SECONDS = 5 * 60;

const experimentSettingQuery = `query liveLoanExperimentSetting($key: String!) {
	general {
		activeExperiments: uiConfigSetting(key: "active_experiments") {
			key
			value
		}
		uiExperimentSetting(key: $key) {
			key
			value
		}
	}
}`;

async function fetchActiveExperimentSetting(experimentKey) {
	const general = await fetchGraphQL(
		{ query: experimentSettingQuery, variables: { key: experimentKey } },
		'data.general',
	);
	// A failed read must not be cached as an experiment that is off
	if (!general) throw new Error('No experiment settings returned');
	try {
		const activeExperiments = JSON.parse(general.activeExperiments.value).split(',');
		if (!activeExperiments.includes(experimentKey)) return null;
		// Setting values are serialized twice
		return JSON.parse(JSON.parse(general.uiExperimentSetting.value));
	} catch {
		return null;
	}
}

async function getActiveExperimentSetting(experimentKey, cache) {
	const cachedName = `live-loan-experiment-setting-${experimentKey}`;
	const cachedSetting = await getFromCache(cachedName, cache);
	if (cachedSetting) return JSON.parse(cachedSetting);

	const setting = await fetchActiveExperimentSetting(experimentKey);
	setToCache(cachedName, JSON.stringify(setting), EXPERIMENT_SETTING_CACHE_SECONDS, cache).catch(err => {
		error(`Error setting experiment setting to cache, ${err}`, { error: err, experimentKey });
	});
	return setting;
}

function getForcedVersion(experimentKey, queryParams) {
	const forcedAssignment = queryParams.getAll(SETUIAB_QUERY_PARAM)
		.find(assignment => assignment.startsWith(`${experimentKey}.`));
	return forcedAssignment?.slice(experimentKey.length + 1);
}

export async function getExperimentVersionForRequest(experimentKey, req, queryParams, cache) {
	const setting = await getActiveExperimentSetting(experimentKey, cache);
	if (!setting?.distribution) return undefined;

	const forcedVersion = getForcedVersion(experimentKey, queryParams);
	if (forcedVersion && Object.hasOwn(setting.distribution, forcedVersion)) return forcedVersion;

	const cookies = parseCookie(req.headers.cookie || '');
	// Same order as getLoginId in experimentUtils, so a logged-in visitor gets the version the app would give.
	// Fastly sends the visitor ID in a header on a first visit, before the cookie exists.
	const loginId = cookies[LOGIN_COOKIE]?.split('.')?.[3]
		|| cookies[VISITOR_ID_COOKIE]
		|| req.headers[VISITOR_ID_HEADER];
	return assignVersionForLoginId(experimentKey, setting, loginId);
}

// The version travels in a cookie so the forcing parameter never shows in the landing page URL
export function setLandingExperimentCookie(res, experimentKey, version) {
	res.append('Set-Cookie', stringifySetCookie(ADS_LANDING_PAGE_EXPERIMENT_COOKIE, `${experimentKey}.${version}`, {
		path: '/',
		maxAge: 60,
		sameSite: 'lax',
		secure: true,
	}));
}

export function removeExperimentVersionFromQuery(queryParams, experimentKey) {
	const otherAssignments = queryParams.getAll(SETUIAB_QUERY_PARAM)
		.filter(assignment => !assignment.startsWith(`${experimentKey}.`));
	queryParams.delete(SETUIAB_QUERY_PARAM);
	otherAssignments.forEach(assignment => queryParams.append(SETUIAB_QUERY_PARAM, assignment));
}
