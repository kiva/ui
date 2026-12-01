import { render, fireEvent, waitFor } from '@testing-library/vue';
import GuestAccountCheckInbox from '#src/pages/LoginAndRegister/GuestAccountCheckInbox';

const CLAIM_STATE = {
	guestClaimEmail: 'guest@example.org',
	guestClaimFirstName: 'Ada',
	guestClaimLastName: 'Lovelace',
};

// Collapses the template's incidental whitespace so assertions read like the copy
const normalize = text => text.replace(/\s+/g, ' ').trim();

const renderPage = ({ state = CLAIM_STATE, mutate } = {}) => {
	// The claim is carried in history state (not the URL), so set it before mount.
	window.history.replaceState(state, '');
	const mutateFn = mutate
		?? vi.fn().mockResolvedValue({ data: { general: { startGuestAccountClaim: 'EMAIL_SENT' } } });
	const replace = vi.fn();
	const kvTrackEvent = vi.fn();
	const cookieStore = { get: vi.fn().mockReturnValue('visitor-123') };

	return {
		mutate: mutateFn,
		replace,
		kvTrackEvent,
		...render(GuestAccountCheckInbox, {
			global: {
				provide: { apollo: { mutate: mutateFn }, cookieStore },
				mocks: { $router: { replace }, $kvTrackEvent: kvTrackEvent },
				stubs: {
					KivaLogo: { template: '<svg />' },
					KvMaterialIcon: { template: '<i />' },
					KvButton: {
						props: ['state', 'variant'],
						template: '<button :disabled="state === \'loading\'"><slot /></button>',
					},
				},
			},
		}),
	};
};

describe('GuestAccountCheckInbox', () => {
	it('shows the email the link was sent to', async () => {
		const { getByTestId } = renderPage();
		// The claim is read from history state after mount, so the email appears on the next render
		await waitFor(() => {
			expect(normalize(getByTestId('guest-claim-check-inbox').textContent)).toContain('guest@example.org.');
		});
		const text = normalize(getByTestId('guest-claim-check-inbox').textContent);
		expect(text).toContain('Check your inbox to verify your email');
		expect(text).toContain('We sent a link to guest@example.org. Please open the email and click the link');
		expect(text).toContain('Didn\'t receive the email?');
		expect(text).toContain('Check your spam folder or request a new link.');
	});

	it('falls back to generic copy when the email is not known', () => {
		const { getByTestId } = renderPage({ state: { ...CLAIM_STATE, guestClaimEmail: '' } });
		expect(normalize(getByTestId('guest-claim-check-inbox').textContent))
			.toContain('We sent a link to your email address. Please open the email');
	});

	it('sends the visitor home when arrived without a claim', () => {
		const { replace } = renderPage({ state: {} });
		expect(replace).toHaveBeenCalledWith({ path: '/' });
	});

	it('does not redirect when arrived with a claim', () => {
		const { replace } = renderPage();
		expect(replace).not.toHaveBeenCalled();
	});

	it('shows no banner before anything is resent', () => {
		const { queryByTestId } = renderPage();
		expect(queryByTestId('guest-claim-resend-success')).toBeNull();
		expect(queryByTestId('guest-claim-resend-error')).toBeNull();
	});

	it('resends the claim with the original names and the visitor id, then confirms', async () => {
		const { getByTestId, mutate, kvTrackEvent } = renderPage();
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => {
			expect(getByTestId('guest-claim-resend-success').textContent).toContain('New email sent');
		});
		expect(mutate).toHaveBeenCalledTimes(1);
		expect(mutate.mock.calls[0][0].variables).toEqual({
			firstName: 'Ada',
			lastName: 'Lovelace',
			visitorId: 'visitor-123',
		});
		expect(kvTrackEvent).toHaveBeenCalledWith('post-checkout', 'click', 'resend-guest-account-claim-email');
	});

	it('shows the error banner when the resend returns GraphQL errors', async () => {
		const mutate = vi.fn().mockResolvedValue({ errors: [{ message: 'nope' }] });
		const { getByTestId, queryByTestId } = renderPage({ mutate });
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => {
			expect(getByTestId('guest-claim-resend-error').textContent)
				.toContain('The verification email couldn\'t be sent. Please try again.');
		});
		expect(queryByTestId('guest-claim-resend-success')).toBeNull();
	});

	it('shows the error banner when the resend request rejects', async () => {
		const mutate = vi.fn().mockRejectedValue(new Error('network'));
		const { getByTestId } = renderPage({ mutate });
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => {
			expect(getByTestId('guest-claim-resend-error')).toBeTruthy();
		});
	});

	it('shows the error banner when the API does not confirm the email was sent', async () => {
		const mutate = vi.fn().mockResolvedValue({ data: { general: { startGuestAccountClaim: null } } });
		const { getByTestId, queryByTestId } = renderPage({ mutate });
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => {
			expect(getByTestId('guest-claim-resend-error')).toBeTruthy();
		});
		expect(queryByTestId('guest-claim-resend-success')).toBeNull();
	});

	it('replaces the error banner with the success banner after a later successful resend', async () => {
		const mutate = vi.fn()
			.mockRejectedValueOnce(new Error('network'))
			.mockResolvedValueOnce({ data: { general: { startGuestAccountClaim: 'EMAIL_SENT' } } });
		const { getByTestId, queryByTestId } = renderPage({ mutate });
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => getByTestId('guest-claim-resend-error'));
		await fireEvent.click(getByTestId('guest-claim-resend'));
		await waitFor(() => getByTestId('guest-claim-resend-success'));
		expect(queryByTestId('guest-claim-resend-error')).toBeNull();
	});
});
