import { createApp, ref } from 'vue';
import useGoalSettingModal from '#src/composables/useGoalSettingModal';
import logFormatter from '#src/util/logFormatter';

vi.mock('#src/util/logFormatter');

describe('useGoalSettingModal', () => {
	const prefs = { category: 'women', target: 6 };
	let trackEvent;
	let apollo;
	let goalData;
	let modal;
	let app;

	beforeEach(() => {
		trackEvent = vi.fn();
		apollo = { mutate: vi.fn().mockResolvedValue({}) };
		goalData = {
			userGoal: ref({ category: 'women', target: 5 }),
			loadGoalData: vi.fn().mockResolvedValue(),
			storeGoalPreferences: vi.fn().mockResolvedValue(),
			updateCurrentGoal: vi.fn().mockResolvedValue(),
		};
		app = createApp({
			name: 'GoalSettingModalHarness',
			setup() {
				modal = useGoalSettingModal(goalData);
				return {};
			},
			template: '<div />',
		});
		app.provide('$kvTrackEvent', trackEvent);
		app.provide('apollo', apollo);
		app.mount(document.createElement('div'));
	});

	afterEach(() => {
		app.unmount();
		vi.useRealTimers();
		vi.clearAllMocks();
	});

	it('opens for a new goal without tracking', () => {
		modal.openGoalModal();

		expect(modal.showGoalModal.value).toBe(true);
		expect(modal.isUpdatingGoal.value).toBe(false);
		expect(trackEvent).not.toHaveBeenCalled();
	});

	it('opens for an edit and tracks the edit view', () => {
		modal.openGoalModal({ updating: true });

		expect(modal.isUpdatingGoal.value).toBe(true);
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'view', 'edit-goal-modal');
	});

	it('stores a new goal without updating local state', async () => {
		modal.openGoalModal();
		await modal.setGoal(prefs);

		expect(goalData.storeGoalPreferences).toHaveBeenCalledWith(prefs, false);
		expect(modal.isGoalSet.value).toBe(true);
	});

	it('updates an edited goal and tracks the confirmation', async () => {
		modal.openGoalModal({ updating: true });
		await modal.setGoal(prefs);

		expect(goalData.updateCurrentGoal).toHaveBeenCalledWith(goalData.userGoal.value, prefs);
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'confirm-edit-goal');
		expect(modal.isGoalSet.value).toBe(true);
	});

	it('reports a failed save and leaves the goal unset', async () => {
		const error = new Error('nope');
		goalData.storeGoalPreferences.mockRejectedValue(error);
		modal.openGoalModal();
		await modal.setGoal(prefs);

		expect(logFormatter).toHaveBeenCalledWith('useGoalSettingModal: failed to set up goal', 'error', { error });
		expect(apollo.mutate).toHaveBeenCalledWith(expect.objectContaining({
			variables: { message: 'There was a problem setting up your goal', type: 'error', persist: false },
		}));
		expect(modal.isGoalSet.value).toBe(false);
	});

	it('tracks a cancelled edit on close', async () => {
		modal.openGoalModal({ updating: true });
		await modal.closeGoalModal();

		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'cancel-goal-edit');
		expect(trackEvent).toHaveBeenCalledWith('portfolio', 'click', 'close-goals');
		expect(modal.showGoalModal.value).toBe(false);
		expect(goalData.loadGoalData).not.toHaveBeenCalled();
	});

	it('reloads after a new goal and resets the saved flag', async () => {
		vi.useFakeTimers();
		modal.openGoalModal();
		await modal.setGoal(prefs);
		await modal.closeGoalModal();

		expect(goalData.loadGoalData).toHaveBeenCalledTimes(1);
		expect(modal.isGoalSet.value).toBe(true);
		vi.advanceTimersByTime(300);
		expect(modal.isGoalSet.value).toBe(false);
	});

	it('does not reload after an edit', async () => {
		modal.openGoalModal({ updating: true });
		await modal.setGoal(prefs);
		await modal.closeGoalModal();

		expect(goalData.loadGoalData).not.toHaveBeenCalled();
		expect(trackEvent).not.toHaveBeenCalledWith('portfolio', 'click', 'cancel-goal-edit');
	});
});
