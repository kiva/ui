import { getSafeDoneUrl } from '#src/util/safeDoneUrl';

const host = 'www.kiva.org';
const safe = (url, options) => getSafeDoneUrl(url, {
	host,
	allowAdminHosts: true,
	fallback: '/fallback',
	...options,
});

it.each([
	['/withdraw', '/withdraw'],
	['withdraw', '/withdraw'],
	['settings/security/mfa', '/settings/security/mfa'],
	['/lend/filter?a=1&b=2#top', '/lend/filter?a=1&b=2#top'],
	['https://www.kiva.org/withdraw?a=1', '/withdraw?a=1'],
	['https://www.kiva.org//other-site.test', '/other-site.test'],
	['https://admin.kiva.org/admin/home', 'https://admin.kiva.org/admin/home'],
	['https://partners.kiva.org/pa2', 'https://partners.kiva.org/pa2'],
])('allows %s', (url, expected) => {
	expect(safe(url)).toBe(expected);
});

it.each([
	['https://www.staging.kiva.org/lend/filter?a=1#top', '/lend/filter?a=1#top'],
	['https://kiva.org/withdraw', '/withdraw'],
	['https://admin.staging.kiva.org/admin/home', '/admin/home'],
	['http://admin.kiva.org/', '/'],
	['https://admin.kiva.org:8443/', '/'],
	['https://other-site.test/x', '/x'],
	['https://other-site.test//other-site.test/x', '/other-site.test/x'],
	['https://www.kiva.org.other-site.test/x', '/x'],
	['//other-site.test', '/'],
	['//other-site.test/x', '/x'],
	['/\\other-site.test/x', '/x'],
	['/\t/other-site.test/x', '/x'],
	['https://other-site.test\\@www.kiva.org/', '/@www.kiva.org/'],
	['https://other-site.test\\.kiva.org/', '/.kiva.org/'],
])('moves %j to the current host', (url, expected) => {
	expect(safe(url)).toBe(expected);
});

it.each([
	'https://user:pass@www.kiva.org/',
	// eslint-disable-next-line no-script-url
	'javascript:void(0)',
	'java\tscript:void(0)',
	'data:text/html,x',
	'https://',
	'',
	undefined,
	null,
	['/a', '/b'],
])('rejects %j', url => {
	expect(safe(url)).toBe('/fallback');
});

it.each([
	'kiva.org',
	'staging.kiva.org',
	'development.kiva.org',
])('allows the admin and partners hosts of %s', domain => {
	const options = { host: `www.${domain}` };
	expect(safe(`https://admin.${domain}/admin`, options)).toBe(`https://admin.${domain}/admin`);
	expect(safe(`https://partners.${domain}/pa2`, options)).toBe(`https://partners.${domain}/pa2`);
	expect(safe(`https://www.${domain}/lend`, options)).toBe('/lend');
});

it('allows only the www host by default', () => {
	expect(getSafeDoneUrl('https://admin.kiva.org/', { host })).toBe('/');
});

it.each(['monolith.kiva.local', 'localhost'])('allows only itself when the host is %s', local => {
	expect(safe(`https://${local}/lend`, { host: local })).toBe('/lend');
	expect(safe('/lend', { host: local })).toBe('/lend');
	expect(safe(`https://admin.${local}/lend`, { host: local })).toBe('/lend');
});
