import { inject, ref } from 'vue';
import useTipMessage from '#src/composables/useTipMessage';
import logFormatter from '#src/util/logFormatter';

export default function useGoalSettingModal(goalData) {
	const {
		loadGoalData,
		storeGoalPreferences,
		updateCurrentGoal,
		userGoal,
	} = goalData;

	const $kvTrackEvent = inject('$kvTrackEvent');
	const { $showTipMsg } = useTipMessage(inject('apollo'));

	const showGoalModal = ref(false);
	const isGoalSet = ref(false);
	const isUpdatingGoal = ref(false);

	const openGoalModal = event => {
		isUpdatingGoal.value = event?.updating || false;
		showGoalModal.value = true;
		if (isUpdatingGoal.value) {
			$kvTrackEvent('portfolio', 'view', 'edit-goal-modal');
		}
	};

	const setGoal = async preferences => {
		if (isUpdatingGoal.value) {
			await updateCurrentGoal(userGoal.value, preferences);
			$kvTrackEvent('portfolio', 'click', 'confirm-edit-goal');
		} else {
			try {
				await storeGoalPreferences(preferences, false);
			} catch (error) {
				logFormatter('useGoalSettingModal: failed to set up goal', 'error', { error });
				$showTipMsg('There was a problem setting up your goal', 'error');
				return;
			}
		}
		isGoalSet.value = true;
	};

	const closeGoalModal = async () => {
		if (isUpdatingGoal.value && !isGoalSet.value) {
			$kvTrackEvent('portfolio', 'click', 'cancel-goal-edit');
		}

		if (showGoalModal.value) {
			showGoalModal.value = false;
			$kvTrackEvent('portfolio', 'click', 'close-goals');
		}

		if (isGoalSet.value) {
			if (!isUpdatingGoal.value) {
				await loadGoalData();
			}

			// Avoid showing category choice step when closing the modal
			setTimeout(() => {
				isGoalSet.value = false;
			}, 300);
		}
	};

	return {
		showGoalModal,
		isUpdatingGoal,
		isGoalSet,
		openGoalModal,
		setGoal,
		closeGoalModal,
	};
}
