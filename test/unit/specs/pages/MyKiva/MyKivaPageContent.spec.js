import MyKivaPageContent from '#src/pages/MyKiva/MyKivaPageContent';
import {
	ID_WOMENS_EQUALITY,
	ID_US_ECONOMIC_EQUALITY,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_BASIC_NEEDS,
	isTieredAchievementComplete,
} from '#src/composables/useBadgeData';

const makeBadge = (id, totalProgress, tierTargets) => ({
	id,
	challengeName: id,
	achievementData: {
		id,
		totalProgressToAchievement: totalProgress,
		tiers: tierTargets.map((target, i) => ({
			level: i + 1,
			target,
			completedDate: totalProgress >= target ? '2025-01-01' : null,
		})),
	},
	hasStarted: totalProgress > 0,
	level: tierTargets.reduce((lvl, t, i) => (totalProgress >= t ? i + 1 : lvl), 0),
});

const IN_PROGRESS_RELEASE = new Date('2026-11-15T00:00:00Z');

describe('MyKivaPageContent', () => {
	describe('fundraisersRowEnabled', () => {
		it('defaults to off so the row stays hidden until the experiment assigns b', () => {
			expect(MyKivaPageContent.props.fundraisersRowEnabled.default).toBe(false);
		});
	});

	describe('showNextStepsRow', () => {
		const callComputed = priorityContent => MyKivaPageContent.computed.showNextStepsRow.call({ priorityContent });

		it('shows the row when the lender has no priority content', () => {
			expect(callComputed(undefined)).toBe(true);
		});

		it('hides the row behind priority content', () => {
			expect(callComputed({ showNextStepsOverride: false })).toBe(false);
		});

		it('shows the row alongside priority content when overridden', () => {
			expect(callComputed({ showNextStepsOverride: true })).toBe(true);
		});
	});

	describe('showFeaturedSlot', () => {
		const callComputed = overrides => MyKivaPageContent.computed.showFeaturedSlot.call({
			goalsRowEnabled: true,
			shouldRenderFeaturedSlot: true,
			showNextStepsRow: true,
			...overrides,
		});

		it('shows the slot when the goals row is enabled and the slot should render', () => {
			expect(callComputed()).toBe(true);
		});

		it('hides the slot outside the goals row experiment', () => {
			expect(callComputed({ goalsRowEnabled: false })).toBe(false);
		});

		it('hides the slot when it has nothing to show', () => {
			expect(callComputed({ shouldRenderFeaturedSlot: false })).toBe(false);
		});

		it('hides the slot along with the next steps row', () => {
			expect(callComputed({ showNextStepsRow: false })).toBe(false);
		});
	});

	describe('allBadgesCompleted', () => {
		const callComputed = heroBadgeData => {
			const context = {
				heroBadgeData,
				isTieredAchievementComplete,
			};
			return MyKivaPageContent.computed.allBadgesCompleted.call(context);
		};

		it('returns true when all 5 default badges have completed all tiers', () => {
			const badges = [
				makeBadge(ID_WOMENS_EQUALITY, 10, [5, 10]),
				makeBadge(ID_US_ECONOMIC_EQUALITY, 10, [5, 10]),
				makeBadge(ID_CLIMATE_ACTION, 10, [5, 10]),
				makeBadge(ID_REFUGEE_EQUALITY, 10, [5, 10]),
				makeBadge(ID_BASIC_NEEDS, 10, [5, 10]),
			];
			expect(callComputed(badges)).toBe(true);
		});

		it('returns false when at least one badge has incomplete tiers', () => {
			const badges = [
				makeBadge(ID_WOMENS_EQUALITY, 10, [5, 10]),
				makeBadge(ID_US_ECONOMIC_EQUALITY, 10, [5, 10]),
				makeBadge(ID_CLIMATE_ACTION, 3, [5, 10]), // incomplete
				makeBadge(ID_REFUGEE_EQUALITY, 10, [5, 10]),
				makeBadge(ID_BASIC_NEEDS, 10, [5, 10]),
			];
			expect(callComputed(badges)).toBe(false);
		});

		it('returns true when heroBadgeData is empty (vacuous truth from .every)', () => {
			expect(callComputed([])).toBe(true);
		});

		it('ignores non-default badge ids in heroBadgeData', () => {
			const badges = [
				makeBadge(ID_WOMENS_EQUALITY, 10, [5, 10]),
				makeBadge(ID_US_ECONOMIC_EQUALITY, 10, [5, 10]),
				makeBadge(ID_CLIMATE_ACTION, 10, [5, 10]),
				makeBadge(ID_REFUGEE_EQUALITY, 10, [5, 10]),
				makeBadge(ID_BASIC_NEEDS, 10, [5, 10]),
				makeBadge('custom-badge', 1, [5, 10]), // not in defaultBadges, incomplete but irrelevant
			];
			expect(callComputed(badges)).toBe(true);
		});

		it('returns undefined when heroBadgeData is undefined (optional chaining)', () => {
			expect(callComputed(undefined)).toBeUndefined();
		});
	});

	describe('addGoalRecommendedLoanToBasket', () => {
		it('forwards the payload to addToBasket with skipAddedToBasketModal: true', () => {
			const addToBasket = vi.fn();
			const context = { addToBasket };

			MyKivaPageContent.methods.addGoalRecommendedLoanToBasket.call(context, {
				loanId: 123,
				lendAmount: 25,
				loan: { id: 123 },
				onError: undefined,
			});

			expect(addToBasket).toHaveBeenCalledWith({
				loanId: 123,
				lendAmount: 25,
				loan: { id: 123 },
				onError: undefined,
				skipAddedToBasketModal: true,
			});
		});
	});

	describe('handleGoToDeepLink', () => {
		const makeContext = overrides => ({
			goalInReviewEnable: true,
			loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: true, year: 2026 }),
			loadGoalPreferences: vi.fn().mockResolvedValue({}),
			hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(false),
			showGoalInReviewModal: false,
			goalInReviewFeedbackSubmitted: false,
			smoothScrollTo: vi.fn(),
			...overrides,
		});

		it('opens the goal recap for eligible users', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).toHaveBeenCalledTimes(1);
			expect(context.loadGoalInReview).toHaveBeenCalledWith({ fetchPolicy: 'cache-first' });
			expect(context.loadGoalPreferences).not.toHaveBeenCalled();
			expect(context.hasSubmittedGoalFeedbackForYear).toHaveBeenCalledWith(2026);
			expect(context.goalInReviewFeedbackSubmitted).toBe(false);
			expect(context.showGoalInReviewModal).toBe(true);
		});

		it('asks again from the browser when the prefetched recap has nothing to show', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn()
					.mockResolvedValueOnce({ isEligible: false })
					.mockResolvedValueOnce({ isEligible: true, year: 2026 }),
			});

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalPreferences).toHaveBeenCalledWith('network-only');
			expect(context.loadGoalInReview).toHaveBeenLastCalledWith({});
			expect(context.showGoalInReviewModal).toBe(true);
		});

		it('snapshots the already-submitted flag when opening the recap', async () => {
			const context = makeContext({
				hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(true),
			});

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.goalInReviewFeedbackSubmitted).toBe(true);
			expect(context.showGoalInReviewModal).toBe(true);
		});

		it('does not open or fetch the goal recap when the flag is off', async () => {
			const context = makeContext({ goalInReviewEnable: false });

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).not.toHaveBeenCalled();
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('does not open the goal recap for ineligible users', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: false }),
			});

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).toHaveBeenCalledTimes(2);
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('opens the year named by the link, so an email can point at a past recap', async () => {
			const context = makeContext({ $route: { query: { recapYear: '2026' } } });

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).toHaveBeenCalledWith({ year: 2026, fetchPolicy: 'cache-first' });
		});

		it('falls back to the current recap year when the link names none', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).toHaveBeenCalledWith({ fetchPolicy: 'cache-first' });
		});

		it('ignores a recapYear that is not a number', async () => {
			const context = makeContext({ $route: { query: { recapYear: 'last-year' } } });

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'goal-recap');

			expect(context.loadGoalInReview).toHaveBeenCalledWith({ fetchPolicy: 'cache-first' });
		});

		it('keeps normal goTo section scrolling for non-recap deep links', async () => {
			const querySelector = vi.spyOn(document, 'querySelector').mockReturnValue({ offsetTop: 230 });
			const context = makeContext();

			await MyKivaPageContent.methods.handleGoToDeepLink.call(context, 'mykiva-achievements');

			expect(context.loadGoalInReview).not.toHaveBeenCalled();
			expect(querySelector).toHaveBeenCalledWith('#mykiva-achievements');
			expect(context.smoothScrollTo).toHaveBeenCalledWith({ yPosition: 200, millisecondsToAnimate: 750 });

			querySelector.mockRestore();
		});
	});

	describe('openGoalRecapIfDue', () => {
		const makeContext = overrides => ({
			goalInReviewEnable: true,
			goalInReviewInProgressStart: IN_PROGRESS_RELEASE,
			loadAutoOpenRecap: vi.fn().mockResolvedValue({ year: 2026 }),
			loadGoalPreferences: vi.fn().mockResolvedValue({}),
			hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(false),
			showGoalInReviewModal: false,
			goalInReviewFeedbackSubmitted: false,
			...overrides,
		});

		it('opens the recap when the composable says it is due', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.openGoalRecapIfDue.call(context);

			expect(context.loadAutoOpenRecap).toHaveBeenCalledWith({
				enabled: true,
				inProgressStartDate: IN_PROGRESS_RELEASE,
			});
			expect(context.showGoalInReviewModal).toBe(true);
		});

		it('stays shut when the composable declines', async () => {
			const context = makeContext({ loadAutoOpenRecap: vi.fn().mockResolvedValue(null) });

			await MyKivaPageContent.methods.openGoalRecapIfDue.call(context);

			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('passes the flag through, so the composable can decline before fetching', async () => {
			const context = makeContext({
				goalInReviewEnable: false,
				loadAutoOpenRecap: vi.fn().mockResolvedValue(null),
			});

			await MyKivaPageContent.methods.openGoalRecapIfDue.call(context);

			expect(context.loadAutoOpenRecap).toHaveBeenCalledWith({
				enabled: false,
				inProgressStartDate: IN_PROGRESS_RELEASE,
			});
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('snapshots the already-submitted feedback flag, without a second preferences fetch', async () => {
			const context = makeContext({ hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(true) });

			await MyKivaPageContent.methods.openGoalRecapIfDue.call(context);

			expect(context.loadGoalPreferences).not.toHaveBeenCalled();
			expect(context.goalInReviewFeedbackSubmitted).toBe(true);
		});
	});

	describe('openGoalRecapFromCard', () => {
		const makeContext = overrides => {
			// Fakes useGoalInReview, where marking a year seen counts it as opened.
			const openedYears = new Set();
			return {
				goalInReviewEnable: true,
				loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: true, year: 2026 }),
				loadGoalPreferences: vi.fn().mockResolvedValue({}),
				hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(false),
				hasOpenedRecap: vi.fn(year => openedYears.has(year)),
				markRecapViewed: vi.fn(async year => { openedYears.add(year); }),
				closeGoalInReviewModal: MyKivaPageContent.methods.closeGoalInReviewModal,
				$kvTrackEvent: vi.fn(),
				$showTipMsg: vi.fn(),
				showGoalInReviewModal: false,
				goalInReviewLoading: false,
				goalRecapRequestId: 0,
				goalInReviewFeedbackSubmitted: false,
				...overrides,
			};
		};

		it('opens the recap for the year the card asked for', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: true, year: 2026 }),
			});

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.loadGoalInReview).toHaveBeenCalledWith({ year: 2026 });
			expect(context.showGoalInReviewModal).toBe(true);
		});

		it('shows the recap while the seen flag is still saving', async () => {
			const context = makeContext({ markRecapViewed: vi.fn(() => new Promise(() => {})) });

			MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			await vi.waitFor(() => expect(context.showGoalInReviewModal).toBe(true));
		});

		it('asks for the feedback flag while the recap is still loading', () => {
			const context = makeContext({ loadGoalInReview: vi.fn(() => new Promise(() => {})) });

			MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.loadGoalPreferences).toHaveBeenCalledWith('network-only');
		});

		it('opens the recap in its loading state on the click', () => {
			const context = makeContext({ loadGoalInReview: vi.fn(() => new Promise(() => {})) });

			MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.showGoalInReviewModal).toBe(true);
			expect(context.goalInReviewLoading).toBe(true);
		});

		it('closes the recap with a message when the load throws', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn().mockRejectedValue(new Error('network')),
			});

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.showGoalInReviewModal).toBe(false);
			expect(context.$showTipMsg).toHaveBeenCalledWith(expect.stringContaining('goal recap'), 'error');
		});

		it('stays closed when the lender closes it before the recap has loaded', async () => {
			let finishLoading;
			const context = makeContext({
				loadGoalInReview: vi.fn(() => new Promise(resolve => { finishLoading = resolve; })),
			});

			const opening = MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);
			context.closeGoalInReviewModal();
			finishLoading({ isEligible: true, year: 2026 });
			await opening;

			expect(context.showGoalInReviewModal).toBe(false);
			expect(context.markRecapViewed).not.toHaveBeenCalled();
		});

		it('drops a recap the lender moved on from to another year', async () => {
			const loads = {};
			const context = makeContext({
				loadGoalInReview: vi.fn(({ year }) => new Promise(resolve => { loads[year] = resolve; })),
			});

			const first = MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2025);
			const second = MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);
			loads[2025]({ isEligible: true, year: 2025 });
			await first;

			expect(context.markRecapViewed).not.toHaveBeenCalled();
			expect(context.goalInReviewLoading).toBe(true);

			loads[2026]({ isEligible: true, year: 2026 });
			await second;

			expect(context.markRecapViewed).toHaveBeenCalledWith(2026);
		});

		it('marks the recap seen, so the auto-open does not follow later', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.markRecapViewed).toHaveBeenCalledWith(2026);
		});

		it('snapshots the already-submitted feedback flag', async () => {
			const context = makeContext({ hasSubmittedGoalFeedbackForYear: vi.fn().mockReturnValue(true) });

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.goalInReviewFeedbackSubmitted).toBe(true);
		});

		it('does nothing when the flag is off', async () => {
			const context = makeContext({ goalInReviewEnable: false });

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.loadGoalInReview).not.toHaveBeenCalled();
			expect(context.markRecapViewed).not.toHaveBeenCalled();
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('tracks the click for both goal cards, from one place', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.$kvTrackEvent).toHaveBeenCalledWith('portfolio', 'click', 'view-goal-recap');
		});

		it('tracks a click that cannot open, so failures are visible', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: false, year: 2026 }),
			});

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.$kvTrackEvent).toHaveBeenCalledWith('portfolio', 'click', 'view-goal-recap');
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('does not open or mark seen for an ineligible goal', async () => {
			const context = makeContext({
				loadGoalInReview: vi.fn().mockResolvedValue({ isEligible: false, year: 2026 }),
			});

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.markRecapViewed).not.toHaveBeenCalled();
			expect(context.showGoalInReviewModal).toBe(false);
		});

		it('reads fresh preferences on the first opening', async () => {
			const context = makeContext();

			await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

			expect(context.loadGoalPreferences).toHaveBeenCalledWith('network-only');
		});

		describe('reopened in the same page load', () => {
			it('reads the cached preferences', async () => {
				const context = makeContext();
				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);
				context.showGoalInReviewModal = false;
				context.loadGoalPreferences.mockClear();

				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

				expect(context.loadGoalPreferences).toHaveBeenCalledWith('cache-first');
				expect(context.showGoalInReviewModal).toBe(true);
			});

			it('reads the cached preferences after the recap opened by itself', async () => {
				const context = makeContext({ hasOpenedRecap: vi.fn(year => year === 2026) });

				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

				expect(context.loadGoalPreferences).toHaveBeenCalledWith('cache-first');
			});

			it('picks up feedback submitted during the first opening', async () => {
				const context = makeContext();
				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);
				context.hasSubmittedGoalFeedbackForYear.mockReturnValue(true);

				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);

				expect(context.goalInReviewFeedbackSubmitted).toBe(true);
			});

			it('treats a different year as a first opening', async () => {
				const context = makeContext({
					loadGoalInReview: vi.fn(({ year }) => Promise.resolve({ isEligible: true, year })),
				});
				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2026);
				context.loadGoalPreferences.mockClear();

				await MyKivaPageContent.methods.openGoalRecapFromCard.call(context, 2025);

				expect(context.loadGoalPreferences).toHaveBeenCalledWith('network-only');
				expect(context.markRecapViewed).toHaveBeenCalledWith(2025);
			});
		});
	});

	describe('handleGoalInReviewFeedbackSubmitted', () => {
		it('persists the feedback-submitted preference for the recap year', async () => {
			const setGoalFeedbackSubmittedPreference = vi.fn().mockResolvedValue();
			const context = {
				goalInReviewData: { year: 2026 },
				setGoalFeedbackSubmittedPreference,
			};

			await MyKivaPageContent.methods.handleGoalInReviewFeedbackSubmitted.call(context);

			expect(setGoalFeedbackSubmittedPreference).toHaveBeenCalledWith(2026);
		});
	});
});
