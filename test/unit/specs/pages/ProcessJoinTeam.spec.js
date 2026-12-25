import { render } from '@testing-library/vue';
import ProcessJoinTeam from '#src/pages/ProcessJoinTeam';

const memberData = {
	community: {
		team: { id: 1, name: 'Test Team', userProperties: { membershipStatus: 'member' } },
	},
};

const renderAsMember = doneUrl => render(ProcessJoinTeam, {
	props: { teamPublicId: 'test-team', doneUrl },
	global: {
		provide: {
			apollo: {
				query: vi.fn().mockResolvedValue({ data: memberData }),
				readQuery: () => memberData,
				watchQuery: () => ({ subscribe: vi.fn() }),
			},
			cookieStore: {},
		},
		mocks: {
			$appConfig: { host: 'www.kiva.org' },
			$route: { query: { teamPublicId: 'test-team' } },
			$showTipMsg: vi.fn(),
		},
		stubs: { WwwPage: { template: '<div><slot /></div>' } },
	},
});

describe('ProcessJoinTeam', () => {
	const originalLocation = window.location;

	beforeEach(() => {
		Object.defineProperty(window, 'location', { configurable: true, writable: true, value: '' });
	});

	afterEach(() => {
		Object.defineProperty(window, 'location', { configurable: true, writable: true, value: originalLocation });
	});

	it.each([
		['/lend', '/lend'],
		['https://www.kiva.org/lend', '/lend'],
		['//other-site.test', '/team/test-team'],
		// eslint-disable-next-line no-script-url
		['javascript:void(0)', '/team/test-team'],
		[undefined, '/team/test-team'],
	])('sends a team member with doneUrl %s to %s', (doneUrl, expected) => {
		renderAsMember(doneUrl);

		expect(window.location).toBe(expected);
	});
});
