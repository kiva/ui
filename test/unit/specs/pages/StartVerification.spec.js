import { render, fireEvent, waitFor } from '@testing-library/vue';
import StartVerification from '#src/pages/StartVerification';

const appConfig = { host: 'www.kiva.org' };

const redirectFor = doneUrl => {
	const client = { query: vi.fn().mockResolvedValue({ data: { my: { emailVerifiedRecently: true } } }) };
	return StartVerification.apollo.preFetch({}, client, {
		appConfig,
		kvAuth0: { isMfaAuthenticated: () => false },
		route: { query: { doneUrl } },
	});
};

const sentDoneUrl = async query => {
	const mutate = vi.fn().mockResolvedValue({});
	const { getByTestId } = render(StartVerification, {
		global: {
			provide: {
				apollo: {
					mutate,
					query: vi.fn().mockResolvedValue({ data: {} }),
					readQuery: vi.fn(),
					watchQuery: () => ({ subscribe: vi.fn() }),
				},
				cookieStore: {},
			},
			mocks: { $appConfig: appConfig, $route: { query }, $showTipMsg: vi.fn() },
			stubs: { WwwPage: { template: '<div><slot /></div>' }, RouterLink: true },
		},
	});
	await fireEvent.click(getByTestId('withdraw-send-verification'));
	await waitFor(() => expect(mutate).toHaveBeenCalled());
	return mutate.mock.calls[0][0].variables.doneUrl;
};

describe('StartVerification', () => {
	it.each([
		['/withdraw', '/withdraw'],
		['https://www.kiva.org/settings/data?a=1', '/settings/data?a=1'],
		['https://www.kiva.org//other-site.test', '/other-site.test'],
		['//other-site.test/x', '/x'],
		['/\\other-site.test/x', '/x'],
		['https://admin.kiva.org/', '/'],
		[undefined, '/'],
	])('sends a verified visitor with doneUrl %s to %s', async (doneUrl, path) => {
		await expect(redirectFor(doneUrl)).rejects.toEqual({ path });
	});

	it.each([
		['/withdraw', '/withdraw'],
		['//other-site.test/x', '/x'],
	])('sends doneUrl %s to the verification email as %s', async (doneUrl, expected) => {
		expect(await sentDoneUrl({ doneUrl })).toBe(expected);
	});

	it('leaves the verification email destination empty when there is no doneUrl', async () => {
		expect(await sentDoneUrl({})).toBe('');
	});
});
