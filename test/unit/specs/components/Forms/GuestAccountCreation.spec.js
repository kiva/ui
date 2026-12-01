import { render, fireEvent, waitFor } from '@testing-library/vue';
import GuestAccountCreation from '#src/components/Forms/GuestAccountCreation';

const RESET_URL = 'https://login.kiva.org/lo/reset?ticket=abc&login_hint=isGuest';

const renderForm = ({ result, guestUsername = 'guest@example.org', reject } = {}) => {
	const mutate = reject
		? vi.fn().mockRejectedValue(reject)
		: vi.fn().mockResolvedValue(result);
	const push = vi.fn();
	const kvTrackEvent = vi.fn();
	const cookieStore = { get: vi.fn().mockReturnValue('visitor-123') };

	const utils = render(GuestAccountCreation, {
		props: {
			guestUsername,
		},
		global: {
			provide: { apollo: { mutate }, cookieStore },
			mocks: { $router: { push }, $kvTrackEvent: kvTrackEvent },
			stubs: {
				KvButton: { template: '<button type="submit"><slot /></button>' },
			},
		},
	});

	const submitWithNames = async () => {
		await fireEvent.update(utils.container.querySelector('input[name="firstName"]'), 'Ada');
		await fireEvent.update(utils.container.querySelector('input[name="lastName"]'), 'Lovelace');
		await fireEvent.submit(utils.container.querySelector('form'));
	};

	return {
		mutate,
		push,
		kvTrackEvent,
		submitWithNames,
		...utils,
	};
};

describe('GuestAccountCreation', () => {
	let originalLocation;

	beforeEach(() => {
		originalLocation = window.location;
		delete window.location;
		window.location = { href: '' };
	});

	afterEach(() => {
		window.location = originalLocation;
	});

	it('does not call the API until a first and last name are entered', async () => {
		const { mutate, container } = renderForm({ result: {} });
		await fireEvent.submit(container.querySelector('form'));
		expect(mutate).not.toHaveBeenCalled();
	});

	it('goes to the check-inbox page when the API says the email was sent', async () => {
		const { mutate, push, submitWithNames } = renderForm({
			result: { data: { general: { startGuestAccountClaim: 'EMAIL_SENT' } } },
		});
		await submitWithNames();
		await waitFor(() => {
			expect(push).toHaveBeenCalledWith({
				path: '/register/guest-check-inbox',
				state: {
					guestClaimEmail: 'guest@example.org',
					guestClaimFirstName: 'Ada',
					guestClaimLastName: 'Lovelace',
				},
			});
		});
		expect(mutate.mock.calls[0][0].variables).toEqual({
			firstName: 'Ada',
			lastName: 'Lovelace',
			visitorId: 'visitor-123',
		});
		expect(window.location).toEqual({ href: '' });
	});

	it('still follows a reset url returned by an API that has not been updated, adding the username', async () => {
		const { push, submitWithNames } = renderForm({
			result: { data: { general: { startGuestAccountClaim: RESET_URL } } },
		});
		await submitWithNames();
		await waitFor(() => {
			expect(window.location).toBe(`${RESET_URL}&username=guest%40example.org`);
		});
		expect(push).not.toHaveBeenCalled();
	});

	it('follows a reset url without a username when none is known', async () => {
		const { submitWithNames } = renderForm({
			guestUsername: '',
			result: { data: { general: { startGuestAccountClaim: RESET_URL } } },
		});
		await submitWithNames();
		await waitFor(() => {
			expect(window.location).toBe(RESET_URL);
		});
	});

	it('shows an error when the API returns nothing', async () => {
		const { push, submitWithNames, findByText } = renderForm({
			result: { data: { general: { startGuestAccountClaim: null } } },
		});
		await submitWithNames();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
		expect(window.location).toEqual({ href: '' });
	});

	it('shows an error when the API returns GraphQL errors', async () => {
		const { push, submitWithNames, findByText } = renderForm({ result: { errors: [{ message: 'nope' }] } });
		await submitWithNames();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
	});

	it('shows an error when the request rejects', async () => {
		const { push, submitWithNames, findByText } = renderForm({ reject: new Error('network') });
		await submitWithNames();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
	});
});
