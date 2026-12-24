/* eslint-disable no-script-url -- these tests pass script urls in to check they are refused */
import { render, fireEvent, waitFor } from '@testing-library/vue';
import JoinTeamForm from '#src/components/Forms/JoinTeamForm';

const renderForm = ({ doneUrl, joinError = false } = {}) => {
	const mutate = joinError
		? vi.fn().mockRejectedValue(new Error('join failed'))
		: vi.fn().mockResolvedValue({ data: {} });
	const query = vi.fn().mockResolvedValue({ data: { my: { teams: { values: [] } } } });
	const readQuery = vi.fn().mockReturnValue({ community: { team: { name: 'Test Team' } } });

	return render(JoinTeamForm, {
		global: {
			provide: { apollo: { mutate, query, readQuery }, cookieStore: {} },
			mocks: {
				$route: { query: { team_id: '123', doneUrl } },
				$kvTrackEvent: vi.fn(),
			},
			stubs: {
				KvButton: { template: '<button><slot /></button>' },
				KvLoadingOverlay: true,
			},
		},
	});
};

describe('JoinTeamForm', () => {
	let originalLocation;

	beforeEach(() => {
		originalLocation = window.location;
		delete window.location;
		window.location = { href: '' };
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	afterEach(() => {
		window.location = originalLocation;
		vi.restoreAllMocks();
	});

	const continueHref = async doneUrl => {
		const { getByTestId } = renderForm({ doneUrl });
		await fireEvent.click(getByTestId('join-team-button'));
		const link = await waitFor(() => getByTestId('join-team-continue-lnk'));
		return link.getAttribute('href');
	};

	it('links Continue to the doneUrl path after joining', async () => {
		expect(await continueHref('/lend/123?minimal=false')).toBe('/lend/123?minimal=false');
	});

	it('does not put a script url in the Continue link', async () => {
		expect(await continueHref('javascript:alert(1)')).toBe('/');
	});

	it('does not put a tab-split script url in the Continue link', async () => {
		expect(await continueHref('java\tscript:alert(1)')).toBe('/');
	});

	it('does not link Continue to another site', async () => {
		expect(await continueHref('https://evil.example/phish')).toBe('/phish');
		expect(await continueHref('//evil.example/phish')).toBe('/phish');
	});

	it('links Continue to the homepage when there is no doneUrl', async () => {
		expect(await continueHref(undefined)).toBe('/');
	});

	it('does not put a script url in the error link', async () => {
		const { getByTestId, findByText } = renderForm({ doneUrl: 'java\tscript:alert(1)', joinError: true });
		await fireEvent.click(getByTestId('join-team-button'));
		const link = await findByText('leave and come back later');
		expect(link.getAttribute('href')).toBe('/');
	});

	it('sends the final destination as an encoded path when the invitation is declined', async () => {
		const { getByTestId } = renderForm({ doneUrl: 'join-team?doneUrl=lend/123?a=1&b=2' });
		await fireEvent.click(getByTestId('no-thanks-button'));
		expect(window.location.href).toBe(
			`/declineInvitationToJoinTeam?team_id=123&doneUrl=${encodeURIComponent('/lend/123?a=1&b=2')}`
		);
	});

	it('declines to the homepage when the doneUrl is a script url', async () => {
		const { getByTestId } = renderForm({ doneUrl: 'java\tscript:alert(1)' });
		await fireEvent.click(getByTestId('no-thanks-button'));
		expect(window.location.href).toBe('/declineInvitationToJoinTeam?team_id=123&doneUrl=%2F');
	});
});
