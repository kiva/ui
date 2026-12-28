import { render, fireEvent } from '@testing-library/vue';
import JoinTeamForm from '#src/components/Forms/JoinTeamForm';

const renderForm = (doneUrl, { mutate = vi.fn().mockResolvedValue({}) } = {}) => render(JoinTeamForm, {
	global: {
		provide: {
			apollo: {
				mutate,
				query: vi.fn().mockResolvedValue({ data: { my: { teams: { values: [{ id: 1 }] } } } }),
				readQuery: () => ({ community: { team: { name: 'Test Team' } } }),
			},
			cookieStore: {},
		},
		mocks: {
			$appConfig: { host: 'www.kiva.org' },
			$kvTrackEvent: vi.fn(),
			$route: { query: { team_id: '1', doneUrl } },
		},
	},
});

const linkCases = [
	['/lend?a=1&b=2', '/lend?a=1&b=2'],
	['https://www.kiva.org/authenticate/redirect', '/authenticate/redirect'],
	['java\tscript:void(0)', '/'],
	['//other-site.test/x', '/x'],
	[undefined, '/'],
];

describe('JoinTeamForm', () => {
	it.each(linkCases)('links to a safe page after joining with doneUrl %j', async (doneUrl, expected) => {
		const { getByTestId, findByTestId } = renderForm(doneUrl);
		await fireEvent.click(getByTestId('join-team-button'));

		expect((await findByTestId('join-team-continue-lnk')).getAttribute('href')).toBe(expected);
	});

	it.each(linkCases)('links to a safe page when joining fails with doneUrl %j', async (doneUrl, expected) => {
		const { getByTestId, findByText } = renderForm(doneUrl, { mutate: vi.fn().mockRejectedValue(new Error()) });
		await fireEvent.click(getByTestId('join-team-button'));

		expect((await findByText('leave and come back later')).getAttribute('href')).toBe(expected);
	});

	describe('when declining', () => {
		const originalLocation = window.location;

		beforeEach(() => {
			Object.defineProperty(window, 'location', { configurable: true, writable: true, value: { href: '' } });
		});

		afterEach(() => {
			Object.defineProperty(window, 'location', { configurable: true, writable: true, value: originalLocation });
		});

		it.each([
			...linkCases,
			['join-team?doneUrl=lend', '/lend'],
			['/join-team?doneUrl=/other-site.test/x', '/x'],
		])('sends the full url of a safe page for doneUrl %j', async (doneUrl, expected) => {
			const { getByTestId } = renderForm(doneUrl);
			await fireEvent.click(getByTestId('no-thanks-button'));

			const declineUrl = new URL(window.location.href, 'https://www.kiva.org');
			expect(declineUrl.pathname).toBe('/declineInvitationToJoinTeam');
			expect(declineUrl.searchParams.get('team_id')).toBe('1');
			expect(declineUrl.searchParams.get('doneUrl')).toBe(`https://www.kiva.org${expected}`);
		});
	});
});
