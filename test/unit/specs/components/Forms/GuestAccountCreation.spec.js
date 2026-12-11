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

	const submit = () => fireEvent.submit(utils.container.querySelector('form'));

	return {
		mutate,
		push,
		kvTrackEvent,
		submit,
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

	it('has no name fields', () => {
		const { container } = renderForm({ result: {} });
		expect(container.querySelector('input')).toBeNull();
	});

	it('goes to the check-inbox page when the API says the email was sent', async () => {
		const { mutate, push, submit } = renderForm({
			result: { data: { general: { startGuestAccountClaim: 'EMAIL_SENT' } } },
		});
		await submit();
		await waitFor(() => {
			expect(push).toHaveBeenCalledWith({
				path: '/register/guest-check-inbox',
				state: {
					guestClaimStarted: true,
					guestClaimEmail: 'guest@example.org',
				},
			});
		});
		expect(mutate.mock.calls[0][0].variables).toEqual({ visitorId: 'visitor-123' });
		expect(window.location).toEqual({ href: '' });
	});

	it('never follows a url the API returns, it shows an error instead', async () => {
		const { push, submit, findByText } = renderForm({
			result: { data: { general: { startGuestAccountClaim: RESET_URL } } },
		});
		await submit();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
		expect(window.location).toEqual({ href: '' });
	});

	it('shows an error when the API returns nothing', async () => {
		const { push, submit, findByText } = renderForm({
			result: { data: { general: { startGuestAccountClaim: null } } },
		});
		await submit();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
		expect(window.location).toEqual({ href: '' });
	});

	it('shows an error when the API returns GraphQL errors', async () => {
		const { push, submit, findByText } = renderForm({ result: { errors: [{ message: 'nope' }] } });
		await submit();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
	});

	it('shows an error when the request rejects', async () => {
		const { push, submit, findByText } = renderForm({ reject: new Error('network') });
		await submit();
		expect(await findByText(/There was a problem when trying to create your account/)).toBeTruthy();
		expect(push).not.toHaveBeenCalled();
	});
});
