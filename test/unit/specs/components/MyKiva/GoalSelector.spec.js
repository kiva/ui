import { render } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { ref } from 'vue';
import { routerKey } from 'vue-router';
import GoalSelector from '#src/components/MyKiva/GoalSetting/GoalSelector';
import goalCopy from '#src/util/goalCopy';
import { GOAL_DEFAULT_CATEGORY_EXP_STATE } from '#src/util/goalSignupCopyVariant';
import {
	ID_BASIC_NEEDS,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_SUPPORT_ALL,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';
import { globalOptions } from '../../../specUtils';

const stripHtml = html => html.replace(/<[^>]*>/g, '');

const getExpectedGoalOptions = ({ lastYear = 0, ytd = 0, useDefault = false }) => {
	if (useDefault) {
		return [3, 4, 5];
	}

	let suggestion1;
	let suggestion2;
	let suggestion3;

	if (lastYear > ytd && lastYear > 2) {
		suggestion1 = lastYear;
		suggestion2 = Math.max(Math.ceil(suggestion1 * 1.25), suggestion1 + 1);
		suggestion3 = Math.max(suggestion1 * 2, suggestion2 + 1);
	} else if (ytd) {
		suggestion1 = ytd + 3;
		suggestion2 = Math.max(Math.ceil(suggestion1 * 1.25), suggestion1 + 1);
		suggestion3 = Math.max(suggestion1 * 2, suggestion2 + 1);
	}

	if (suggestion1 === undefined) {
		return [3, 4, 5];
	}

	return [suggestion1, suggestion2, suggestion3];
};

describe('GoalSelector', () => {
	const flushPromises = () => new Promise(resolve => {
		setTimeout(resolve, 0);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	const TestWrapper = {
		components: { GoalSelector },
		props: {
			tieredAchievements: {
				type: Array,
				default: () => [],
			},
			useDirectQuestionTitle: {
				type: Boolean,
				default: false,
			},
			compactNoGoalYetTitle: {
				type: Boolean,
				default: false,
			},
			compactLayout: {
				type: Boolean,
				default: false,
			},
			progressSubtitleBeforeOptions: {
				type: Boolean,
				default: false,
			},
			basePromptText: {
				type: Boolean,
				default: false,
			},
		},
		data() {
			return {
				selectedCategoryId: ID_WOMENS_EQUALITY,
				selectedCategoryName: 'Women',
			};
		},
		methods: {
			selectWomen() {
				this.selectedCategoryId = ID_WOMENS_EQUALITY;
				this.selectedCategoryName = 'Women';
			},
			selectRefugees() {
				this.selectedCategoryId = ID_REFUGEE_EQUALITY;
				this.selectedCategoryName = 'Refugees';
			},
			selectClimateAction() {
				this.selectedCategoryId = ID_CLIMATE_ACTION;
				this.selectedCategoryName = 'Climate Action';
			},
			selectUsEntrepreneurs() {
				this.selectedCategoryId = ID_US_ECONOMIC_EQUALITY;
				this.selectedCategoryName = 'U.S. Entrepreneurs';
			},
			selectBasicNeeds() {
				this.selectedCategoryId = ID_BASIC_NEEDS;
				this.selectedCategoryName = 'Basic Needs';
			},
			selectSupportAll() {
				this.selectedCategoryId = ID_SUPPORT_ALL;
				this.selectedCategoryName = 'Choose as I go';
			},
		},
		template: `
			<div>
				<button data-testid="category-women" @click="selectWomen">Women</button>
				<button data-testid="category-refugees" @click="selectRefugees">Refugees</button>
				<button data-testid="category-climate" @click="selectClimateAction">Climate Action</button>
				<button data-testid="category-us" @click="selectUsEntrepreneurs">U.S. Entrepreneurs</button>
				<button data-testid="category-basic-needs" @click="selectBasicNeeds">Basic Needs</button>
				<button data-testid="category-support-all" @click="selectSupportAll">Choose as I go</button>
				<GoalSelector
					:is-goal-set="false"
					:categories-loan-count="{}"
					tracking-category="post-checkout"
					:tiered-achievements="tieredAchievements"
					:selected-category-id="selectedCategoryId"
					:selected-category-name="selectedCategoryName"
					:use-direct-question-title="useDirectQuestionTitle"
					:compact-no-goal-yet-title="compactNoGoalYetTitle"
					:compact-layout="compactLayout"
					:progress-subtitle-before-options="progressSubtitleBeforeOptions"
					:base-prompt-text="basePromptText"
				/>
			</div>
		`,
	};

	it('updates loan number options when the user selects a different category', async () => {
		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 2,
			},
			{
				id: ID_REFUGEE_EQUALITY,
				progressForYear: 3,
			},
			{
				id: ID_CLIMATE_ACTION,
				progressForYear: 4,
			},
			{
				id: ID_US_ECONOMIC_EQUALITY,
				progressForYear: 5,
			},
			{
				id: ID_BASIC_NEEDS,
				progressForYear: 6,
			},
		];

		const user = userEvent.setup();
		const { container, getByTestId } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		const getLoanNumbers = () => Array.from(
			container.querySelectorAll('.loan-number-selector__number')
		).map(el => Number(el.textContent.trim())).filter(Number.isFinite);

		// Helper to click a category and assert expected goal options
		const expectCategoryOptions = async (testId, expected) => {
			await user.click(getByTestId(testId));
			await flushPromises();
			expect(getLoanNumbers()).toEqual(expected);
		};

		// Initial category: Women (base = 2)
		expect(getLoanNumbers()).toEqual(getExpectedGoalOptions({ lastYear: 2 }));

		// Refugees (base = 3)
		await expectCategoryOptions('category-refugees', getExpectedGoalOptions({ lastYear: 3 }));

		// Climate Action (base = 4)
		await expectCategoryOptions('category-climate', getExpectedGoalOptions({ lastYear: 4 }));

		// U.S. Entrepreneurs (base = 5)
		await expectCategoryOptions('category-us', getExpectedGoalOptions({ lastYear: 5 }));

		// Basic Needs (base = 6)
		await expectCategoryOptions('category-basic-needs', getExpectedGoalOptions({ lastYear: 6 }));

		// Choose as I go (support all) -> default options
		await expectCategoryOptions('category-support-all', getExpectedGoalOptions({ useDefault: true }));
	});

	it.each([false, true])('renders the goal illustration (compact layout: %s)', async compactLayout => {
		const { container } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { compactLayout },
		});
		await flushPromises();

		const svg = container.querySelector('svg.goal-selector__image');
		expect(svg.getAttribute('aria-hidden')).toBe('true');
		expect(svg.classList.contains('tw-h-auto')).toBe(true);
		expect(svg.classList.contains('lg:tw-w-16')).toBe(true);
	});

	describe('when last year\'s achievements arrive after mount', () => {
		const lastYearAchievements = [{ id: ID_WOMENS_EQUALITY, progressForYear: 40 }];

		const renderWithoutAchievements = () => render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements: [] },
		});

		const getLoanNumberEls = container => Array.from(container.querySelectorAll('.loan-number-selector__number'));
		const getLoanNumbers = container => getLoanNumberEls(container)
			.map(el => Number(el.textContent.trim())).filter(Number.isFinite);
		const getSelectedNumber = container => getLoanNumberEls(container)
			.find(el => el.closest('.\\!tw-border-eco-green-3'))?.textContent.trim();

		it('rebuilds the presets from last year\'s lending', async () => {
			const { container, rerender } = renderWithoutAchievements();
			await flushPromises();
			expect(getLoanNumbers(container)).toEqual([3, 4, 5]);

			await rerender({ tieredAchievements: lastYearAchievements });
			await flushPromises();

			expect(getLoanNumbers(container)).toEqual(getExpectedGoalOptions({ lastYear: 40 }));
		});

		it('keeps the option the lender already picked', async () => {
			const user = userEvent.setup();
			const { container, rerender } = renderWithoutAchievements();
			await flushPromises();
			const third = getLoanNumberEls(container).find(el => el.textContent.trim() === '5');
			await user.click(third);
			expect(getSelectedNumber(container)).toBe('5');

			await rerender({ tieredAchievements: lastYearAchievements });
			await flushPromises();

			expect(getSelectedNumber(container)).toBe(String(getExpectedGoalOptions({ lastYear: 40 })[2]));
		});
	});

	it('can render current-year progress copy before loan number options', async () => {
		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForCurrentYear: 1,
				progressForYear: 0,
			},
		];

		const { container } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: {
				tieredAchievements,
				progressSubtitleBeforeOptions: true,
			},
		});

		await flushPromises();

		const progressCopy = Array.from(container.querySelectorAll('p'))
			.find(el => el.textContent.includes('You’ve already made 1 loan that will count!'));
		const options = container.querySelector('.goal-selector__options');

		expect(progressCopy.compareDocumentPosition(options)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('renders the selected category name in the title when the user changes category', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-15T12:00:00'));
		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 2,
			},
			{
				id: ID_REFUGEE_EQUALITY,
				progressForYear: 3,
			},
		];

		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole, getByTestId } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await vi.runAllTimersAsync();

		const getTitleText = () => getByRole('heading', { level: 2 }).innerHTML;

		// Initial category is Women
		expect(getTitleText()).toContain('women');

		// Refugees
		await user.click(getByTestId('category-refugees'));
		await vi.runAllTimersAsync();
		expect(getTitleText()).toContain('refugees');

		// Climate Action
		await user.click(getByTestId('category-climate'));
		await vi.runAllTimersAsync();
		expect(getTitleText()).toContain('climate action');

		// U.S. Entrepreneurs
		await user.click(getByTestId('category-us'));
		await vi.runAllTimersAsync();
		expect(getTitleText()).toContain('U.S. entrepreneurs');

		// Basic Needs
		await user.click(getByTestId('category-basic-needs'));
		await vi.runAllTimersAsync();
		expect(getTitleText()).toContain('basic needs');

		// Choose as I go (support all)
		await user.click(getByTestId('category-support-all'));
		await vi.runAllTimersAsync();
		expect(getTitleText()).toBe(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
		vi.useRealTimers();
	});

	it('shows original last-year copy from January 1 through March 31', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-31T12:00:00'));

		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 2,
				progressForCurrentYear: 0,
			},
		];

		const { getByRole, queryByText } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await vi.runAllTimersAsync();

		expect(getByRole('heading', { level: 2 }).textContent)
			.toContain(stripHtml(goalCopy.titleLastYearForCategory(2, ID_WOMENS_EQUALITY, 'Women')));
		expect(queryByText(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT)).toBeNull();
	});

	it('keeps the selector question starting April 1', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-04-01T12:00:00'));

		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 0,
				progressForCurrentYear: 1,
			},
		];

		const { container, getByRole } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements, useDirectQuestionTitle: true },
		});

		await vi.runAllTimersAsync();

		expect(getByRole('heading', { level: 2 }).innerHTML)
			.toContain(goalCopy.titleLoanQuestionForCategory(ID_WOMENS_EQUALITY, 'Women', { splitQuestion: true }));
		expect(container.textContent).not.toContain(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		expect(container.textContent).not.toContain(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
		expect(container.textContent).toContain(stripHtml(goalCopy.subtitleLoansAlreadyMade(1)));
	});

	it('shows no-goal-yet entrypoint title and category question starting April 1', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-04-01T12:00:00'));

		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 0,
				progressForCurrentYear: 1,
			},
		];

		const NoGoalCopyWrapper = {
			components: { GoalSelector },
			props: {
				tieredAchievements: { type: Array, default: () => [] },
			},
			template: `
				<GoalSelector
					:is-goal-set="false"
					:categories-loan-count="{}"
					tracking-category="post-checkout"
					:tiered-achievements="tieredAchievements"
					selected-category-id="${ID_WOMENS_EQUALITY}"
					selected-category-name="Women"
				/>
			`,
		};

		const { container, getByRole } = render(NoGoalCopyWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await vi.runAllTimersAsync();

		expect(getByRole('heading', { level: 2 }).textContent)
			.toContain(stripHtml(goalCopy.titleNoGoalYetSelectorEntrypoint()));
		expect(container.textContent).toContain(stripHtml(
			goalCopy.titleLoanQuestionForCategory(ID_WOMENS_EQUALITY, 'Women')
		));
		expect(container.textContent).toContain(stripHtml(goalCopy.subtitleLoansAlreadyMade(1)));
	});

	it('can render a compact no-goal-yet intro line starting April 1', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-04-01T12:00:00'));

		const { container } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { compactNoGoalYetTitle: true },
		});

		await vi.runAllTimersAsync();

		const heading = container.querySelector('h2');
		expect(heading.innerHTML).toContain('tw-text-base');
		expect(heading.textContent).toContain(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		expect(heading.textContent).toContain(goalCopy.CARD_HABIT_PROMPT_SHORT);
	});

	it('can render the compact layout class for thank-you page spacing', async () => {
		const { container } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { compactLayout: true },
		});

		await flushPromises();

		expect(container.querySelector('.goal-selector--compact')).toBeTruthy();
	});

	it('can keep compact prompt copy at base text size', async () => {
		const { container } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: {
				compactLayout: true,
				basePromptText: true,
			},
		});

		await flushPromises();

		expect(container.querySelector('.goal-selector--base-prompt')).toBeTruthy();
	});

	it('shows current-year progress copy after the user selects a new category', async () => {
		const tieredAchievements = [
			{ id: ID_WOMENS_EQUALITY, progressForYear: 0, progressForCurrentYear: 1 },
			{ id: ID_BASIC_NEEDS, progressForYear: 0, progressForCurrentYear: 2 },
		];

		const EditCategoryWrapper = {
			components: { GoalSelector },
			props: {
				tieredAchievements: { type: Array, default: () => [] },
			},
			data() {
				return {
					selectedCategoryId: ID_WOMENS_EQUALITY,
					selectedCategoryName: 'Women',
				};
			},
			methods: {
				selectBasicNeeds() {
					this.selectedCategoryId = ID_BASIC_NEEDS;
					this.selectedCategoryName = 'Basic Needs';
				},
			},
			template: `
				<div>
					<button data-testid="category-basic-needs" @click="selectBasicNeeds">Basic Needs</button>
					<GoalSelector
						:is-goal-set="false"
						:categories-loan-count="{}"
						tracking-category="post-checkout"
						:tiered-achievements="tieredAchievements"
						:selected-category-id="selectedCategoryId"
						:selected-category-name="selectedCategoryName"
					/>
				</div>
			`,
		};

		const user = userEvent.setup();
		const { container, getByTestId, getByText } = render(EditCategoryWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		await user.click(getByText('Edit goal category'));
		await user.click(getByTestId('category-basic-needs'));
		await flushPromises();

		expect(container.textContent).toContain(stripHtml(goalCopy.subtitleLoansAlreadyMade(2)));
	});

	it('shows default goal options when user has 2 or fewer loans from last year and none this year', async () => {
		const tieredAchievements = [
			{
				id: ID_WOMENS_EQUALITY,
				progressForYear: 1,
			},
			{
				id: ID_REFUGEE_EQUALITY,
				progressForYear: 2,
			},
		];

		const user = userEvent.setup();
		const { container, getByTestId } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		const getLoanNumbers = () => Array.from(
			container.querySelectorAll('.loan-number-selector__number')
		).map(el => Number(el.textContent.trim())).filter(Number.isFinite);

		// Women category: 1 loan last year, 0 this year -> default options
		expect(getLoanNumbers()).toEqual([3, 4, 5]);

		// Refugees category: 2 loans last year, 0 this year -> default options
		await user.click(getByTestId('category-refugees'));
		await flushPromises();
		expect(getLoanNumbers()).toEqual([3, 4, 5]);
	});

	it('validates a custom goal amount entered by the user', async () => {
		// progressForCurrentYear drives loansThisYear (5) -> minCustomAmount = 6
		const tieredAchievements = [
			{ id: ID_WOMENS_EQUALITY, progressForYear: 2, progressForCurrentYear: 5 },
		];

		const CustomTestWrapper = {
			components: { GoalSelector },
			props: {
				tieredAchievements: { type: Array, default: () => [] },
			},
			template: `
				<GoalSelector
					:is-goal-set="false"
					:categories-loan-count="{}"
					tracking-category="post-checkout"
					:tiered-achievements="tieredAchievements"
					selected-category-id="${ID_WOMENS_EQUALITY}"
					selected-category-name="Women"
				/>
			`,
		};

		const user = userEvent.setup();
		const {
			container,
			getAllByPlaceholderText,
			getAllByText,
		} = render(CustomTestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		// Select the Custom option
		await user.click(getAllByText('Custom')[0]);
		await flushPromises();

		const [input] = getAllByPlaceholderText('Add number');

		// Invalid: below minCustomAmount (loansThisYear=5 -> min = 6)
		await user.type(input, '3');
		await flushPromises();
		expect(container.textContent).toContain(stripHtml(goalCopy.customAmountBelowYearProgress(5, 'loans')));
	});

	it('error when a custom goal amount entered by the user is invalid or 1', async () => {
		const tieredAchievements = [
			{ id: ID_WOMENS_EQUALITY, progressForYear: 0, progressForCurrentYear: 0 },
		];

		const CustomTestWrapper = {
			components: { GoalSelector },
			props: {
				tieredAchievements: { type: Array, default: () => [] },
			},
			template: `
				<GoalSelector
					:is-goal-set="false"
					:categories-loan-count="{}"
					tracking-category="post-checkout"
					:tiered-achievements="tieredAchievements"
					selected-category-id="${ID_WOMENS_EQUALITY}"
					selected-category-name="Women"
				/>
			`,
		};

		const user = userEvent.setup();
		const {
			container,
			getAllByPlaceholderText,
			getAllByText,
		} = render(CustomTestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		// Select the Custom option
		await user.click(getAllByText('Custom')[0]);
		await flushPromises();

		const [input] = getAllByPlaceholderText('Add number');

		// Valid: above minCustomAmount
		await user.clear(input);
		await user.type(input, '1');
		await flushPromises();
		expect(container.textContent).not.toContain(stripHtml(goalCopy.customAmountBelowYearProgress(0, 'loans')));
		expect(container.textContent).toContain(goalCopy.CUSTOM_AMOUNT_INVALID);

		// Invalid: cleared input (empty string)
		await user.clear(input);
		await flushPromises();
		expect(container.textContent).toContain(goalCopy.CUSTOM_AMOUNT_INVALID);
	});

	it('accepts a valid custom goal amount with no error shown', async () => {
		// progressForCurrentYear drives loansThisYear (5) -> minCustomAmount = 6
		const tieredAchievements = [
			{ id: ID_WOMENS_EQUALITY, progressForYear: 2, progressForCurrentYear: 5 },
		];

		const CustomTestWrapper = {
			components: { GoalSelector },
			props: {
				tieredAchievements: { type: Array, default: () => [] },
			},
			template: `
				<GoalSelector
					:is-goal-set="false"
					:categories-loan-count="{}"
					tracking-category="post-checkout"
					:tiered-achievements="tieredAchievements"
					selected-category-id="${ID_WOMENS_EQUALITY}"
					selected-category-name="Women"
				/>
			`,
		};

		const user = userEvent.setup();
		const {
			container,
			getAllByPlaceholderText,
			getAllByText,
		} = render(CustomTestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements },
		});

		await flushPromises();

		// Select the Custom option
		await user.click(getAllByText('Custom')[0]);
		await flushPromises();

		const [input] = getAllByPlaceholderText('Add number');

		// Valid: above minCustomAmount (6)
		await user.type(input, '10');
		await flushPromises();
		expect(container.textContent).not.toContain(stripHtml(goalCopy.customAmountBelowYearProgress(5, 'loans')));
		expect(container.textContent).not.toContain(goalCopy.CUSTOM_AMOUNT_INVALID);
	});

	it('fetches support-all loan count via apollo when selecting Choose as I go', async () => {
		const apolloQueryMock = vi.fn().mockResolvedValue({
			data: {
				my: {
					lendingStats: {
						loanStatsByYear: {
							count: 10,
							amount: 0,
						},
					},
				},
			},
		});

		const user = userEvent.setup();
		const { container, getByTestId } = render(TestWrapper, {
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					apollo: {
						...globalOptions.provide.apollo,
						query: apolloQueryMock,
					},
					$kvTrackEvent: vi.fn(),
				},
			},
			props: { tieredAchievements: [] },
		});

		await flushPromises();

		const getLoanNumbers = () => Array.from(
			container.querySelectorAll('.loan-number-selector__number')
		).map(el => Number(el.textContent.trim())).filter(Number.isFinite);

		// Initial category (Women) with no history falls back to default options
		expect(getLoanNumbers()).toEqual(getExpectedGoalOptions({ useDefault: true }));

		await user.click(getByTestId('category-support-all'));
		await flushPromises();

		expect(apolloQueryMock).toHaveBeenCalled();
		expect(getLoanNumbers()).toEqual(getExpectedGoalOptions({ lastYear: 0, ytd: 10 }));
	});

	describe('default category experiment exposure', () => {
		const renderSelector = (props = {}, { trackEvent = vi.fn(), provide = {} } = {}) => {
			const result = render(GoalSelector, {
				global: {
					...globalOptions,
					provide: {
						...globalOptions.provide,
						apollo: {
							...globalOptions.provide.apollo,
							readFragment: () => ({ id: 'goal_default_category', version: 'b' }),
						},
						$kvTrackEvent: trackEvent,
						...provide,
					},
					stubs: { GoalProgressRing: true },
				},
				props: {
					isGoalSet: false,
					categoriesLoanCount: {},
					selectedCategoryId: ID_WOMENS_EQUALITY,
					selectedCategoryName: 'Women',
					...props,
				},
			});
			const exposureCalls = () => trackEvent.mock.calls
				.filter(([category, action]) => category === 'event-tracking' && action === 'EXP-MP-3259-Jan2027');
			return { ...result, exposureCalls };
		};

		it('tracks exposure once for a new goal sign up', async () => {
			const { exposureCalls, rerender } = renderSelector();
			await flushPromises();

			expect(exposureCalls()).toEqual([['event-tracking', 'EXP-MP-3259-Jan2027', 'b', undefined]]);

			// Setting the goal and re-rendering must not track again
			await rerender({ isGoalSet: true });
			await rerender({ isGoalSet: false });
			await flushPromises();

			expect(exposureCalls()).toHaveLength(1);
		});

		it('tracks exposure once per page load when the selector remounts under a page flag', async () => {
			const trackEvent = vi.fn();
			const provide = { [GOAL_DEFAULT_CATEGORY_EXP_STATE]: { tracked: false, chooseAsIGoDefault: false } };

			// Opening and closing the goal modal twice mounts a new selector each time
			const first = renderSelector({}, { trackEvent, provide });
			await flushPromises();
			first.unmount();
			const { exposureCalls } = renderSelector({}, { trackEvent, provide });
			await flushPromises();

			expect(exposureCalls()).toHaveLength(1);
		});

		it('does not track exposure when a goal is already set', async () => {
			const { exposureCalls } = renderSelector({ isGoalSet: true });
			await flushPromises();

			expect(exposureCalls()).toHaveLength(0);
		});

		it('does not track exposure when updating an existing goal', async () => {
			const { exposureCalls } = renderSelector({ isUpdatingGoal: true });
			await flushPromises();

			expect(exposureCalls()).toHaveLength(0);
		});

		it('labels the CTA "Update my <year> goal" when updating an existing goal', async () => {
			const { getByText } = renderSelector({ isUpdatingGoal: true });
			await flushPromises();

			expect(getByText(goalCopy.buttonUpdateGoal(new Date().getFullYear()))).toBeTruthy();
		});
	});

	describe('thank-you title by category (January through March)', () => {
		const LOANS_LAST_YEAR = 18;
		const tieredAchievements = [
			{ id: ID_WOMENS_EQUALITY, progressForYear: LOANS_LAST_YEAR },
			{ id: ID_CLIMATE_ACTION, progressForYear: 3 },
			{ id: ID_US_ECONOMIC_EQUALITY, progressForYear: 2 },
		];

		const renderThanksSelector = async ({
			chooseAsIGoDefault = false,
			achievements = tieredAchievements,
			totalLoansLastYear = LOANS_LAST_YEAR,
		} = {}) => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-01-15T12:00:00'));
			const query = vi.fn(() => Promise.resolve({
				data: { my: { lendingStats: { loanStatsByYear: { count: totalLoansLastYear, amount: 0 } } } },
			}));
			const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
			const utils = render(TestWrapper, {
				global: {
					...globalOptions,
					provide: {
						...globalOptions.provide,
						apollo: { ...globalOptions.provide.apollo, query },
						$kvTrackEvent: vi.fn(),
						[GOAL_DEFAULT_CATEGORY_EXP_STATE]: { tracked: false, chooseAsIGoDefault },
					},
				},
				props: { tieredAchievements: achievements },
			});
			await vi.runAllTimersAsync();
			const selectCategory = async testId => {
				await user.click(utils.getByTestId(testId));
				await vi.runAllTimersAsync();
			};
			const getTitle = () => utils.getByRole('heading', { level: 2 }).textContent;
			const countQuestions = () => utils.queryAllByText(/will you make this year\?/).length;
			return {
				...utils, selectCategory, getTitle, countQuestions,
			};
		};

		it('shows last year\'s impact with the loan question on the default category', async () => {
			const { getTitle, getByText } = await renderThanksSelector();

			expect(getTitle()).toBe(`Last year, you helped ${LOANS_LAST_YEAR} women shape their futures`);
			expect(getByText('How many loans will you make this year?')).toBeTruthy();
		});

		it.each([
			['category-climate', 'How many loans to climate action will you make this year?'],
			['category-us', 'How many loans to U.S. entrepreneurs will you make this year?'],
			['category-support-all', 'How many loans will you make this year?'],
		])('asks the loan question once the lender picks %s', async (testId, question) => {
			const {
				getTitle, selectCategory, countQuestions, queryByText,
			} = await renderThanksSelector();
			await selectCategory(testId);

			expect(getTitle()).toBe(question);
			expect(queryByText(/Last year/)).toBeNull();
			expect(countQuestions()).toBe(1);
		});

		it('shows last year\'s impact again when the lender returns to the default category', async () => {
			const { getTitle, selectCategory } = await renderThanksSelector();
			await selectCategory('category-climate');
			await selectCategory('category-women');

			expect(getTitle()).toBe(`Last year, you helped ${LOANS_LAST_YEAR} women shape their futures`);
		});

		it('asks how many loans to women when choose as I go is the default (version b)', async () => {
			const {
				getTitle, selectCategory, countQuestions,
			} = await renderThanksSelector({ chooseAsIGoDefault: true });
			await selectCategory('category-support-all');
			expect(getTitle()).toBe(`Last year, you helped ${LOANS_LAST_YEAR} people shape their futures`);

			await selectCategory('category-women');
			expect(getTitle()).toBe('How many loans to women will you make this year?');
			expect(countQuestions()).toBe(1);
		});

		it('asks the loan question once on a category the lender has no history in', async () => {
			const { getTitle, selectCategory, countQuestions } = await renderThanksSelector();
			await selectCategory('category-refugees');

			expect(getTitle()).toBe('How many loans to refugees will you make this year?');
			expect(countQuestions()).toBe(1);
		});

		it('shows last year\'s single loan to women in the singular', async () => {
			const { getTitle } = await renderThanksSelector({
				achievements: [{ id: ID_WOMENS_EQUALITY, progressForYear: 1 }],
			});

			expect(getTitle()).toBe('Last year, you helped 1 woman shape her future');
		});

		it.each([
			[false, 'Lenders like you help 3 women a year'],
			[true, 'Lenders like you help 3 people a year'],
		])('shows the no-history title when choose as I go default is %s', async (chooseAsIGoDefault, title) => {
			const { getTitle, selectCategory, countQuestions } = await renderThanksSelector({
				chooseAsIGoDefault,
				achievements: [],
				totalLoansLastYear: 0,
			});
			if (chooseAsIGoDefault) await selectCategory('category-support-all');

			expect(getTitle()).toBe(title);
			expect(countQuestions()).toBe(1);
		});
	});

	describe('default category experiment tests (version b: choose as I go)', () => {
		const LOANS_LAST_YEAR = 8;

		// Last year as of the (possibly pinned) clock, or as of the route goalDate when given
		const renderChooseAsIGo = ({ routeQuery = {}, lastYear = new Date().getFullYear() - 1 } = {}) => {
			// Total loans per year, as useGoalData's loanStatsByYear query returns them
			const query = vi.fn(({ variables }) => {
				const count = variables?.year === lastYear ? LOANS_LAST_YEAR : 0;
				return Promise.resolve({ data: { my: { lendingStats: { loanStatsByYear: { count, amount: 0 } } } } });
			});
			return render(GoalSelector, {
				global: {
					...globalOptions,
					provide: {
						...globalOptions.provide,
						apollo: { ...globalOptions.provide.apollo, query },
						$kvTrackEvent: vi.fn(),
						[GOAL_DEFAULT_CATEGORY_EXP_STATE]: { tracked: false, chooseAsIGoDefault: true },
						[routerKey]: { currentRoute: ref({ path: '/mykiva', query: routeQuery }) },
					},
				},
				props: {
					isGoalSet: false,
					categoriesLoanCount: {},
					selectedCategoryId: ID_SUPPORT_ALL,
					selectedCategoryName: 'Choose as I go',
				},
			});
		};

		const getLoanNumbers = container => Array.from(container.querySelectorAll('.loan-number-selector__number'))
			.map(el => Number(el.textContent.trim()))
			.filter(Number.isFinite);

		it('shows total loans last year in the title from January 1 through March 31', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-02-01T12:00:00'));

			const { getByRole } = renderChooseAsIGo();
			await vi.runAllTimersAsync();

			expect(getByRole('heading', { level: 2 }).textContent)
				.toBe(`Last year, you helped ${LOANS_LAST_YEAR} people shape their futures`);
		});

		it('suggests goals from total loans last year on the first render', async () => {
			const { container } = renderChooseAsIGo();
			await flushPromises();

			expect(getLoanNumbers(container)).toEqual(getExpectedGoalOptions({ lastYear: LOANS_LAST_YEAR }));
		});

		it('reads last year and the January through March title from the route goalDate', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-01T12:00:00'));

			const { getByRole, getByText } = renderChooseAsIGo({
				routeQuery: { goalDate: '2031-02-01' },
				lastYear: 2030,
			});
			await vi.runAllTimersAsync();

			expect(getByRole('heading', { level: 2 }).textContent)
				.toBe(`Last year, you helped ${LOANS_LAST_YEAR} people shape their futures`);
			expect(getByText('Set my 2031 goal')).toBeTruthy();
		});

		it('saves a goal set under the route goalDate with that date and year', async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-06-01T12:00:00'));

			const { getByText, emitted } = renderChooseAsIGo({
				routeQuery: { goalDate: '2031-02-01' },
				lastYear: 2030,
			});
			await vi.runAllTimersAsync();
			await getByText('Set my 2031 goal').click();

			const [[goal]] = emitted()['set-goal'];
			expect(goal.goalName).toBe(`goal-${ID_SUPPORT_ALL}-2031`);
			expect(new Date(goal.dateStarted).toISOString().slice(0, 10)).toBe('2031-02-01');
		});
	});
});
