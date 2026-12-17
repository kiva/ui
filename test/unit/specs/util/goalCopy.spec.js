import goalCopy, {
	GOAL_SIGNUP_COPY_LAST_YEAR,
	GOAL_SIGNUP_COPY_NO_GOAL_YET,
} from '#src/util/goalCopy';
import {
	ID_SUPPORT_ALL,
	ID_CLIMATE_ACTION,
	ID_REFUGEE_EQUALITY,
	ID_BASIC_NEEDS,
	ID_US_ECONOMIC_EQUALITY,
	ID_WOMENS_EQUALITY,
} from '#src/composables/useBadgeData';

const stripHtml = html => html.replace(/<[^>]*>/g, '');

// Not the real year, so a string that ignored its year argument would fail.
const GOAL_YEAR = 2031;

describe('goalCopy', () => {
	describe('titleNoHistoryWomensDefault', () => {
		it('uses eco-green-3 highlight by default', () => {
			const result = goalCopy.titleNoHistoryWomensDefault();
			expect(result).toContain('class="tw-text-eco-green-3"');
			expect(result).toContain('3 women');
			expect(result).toContain('a year');
		});

		it('accepts a custom CSS class', () => {
			const result = goalCopy.titleNoHistoryWomensDefault('tw-text-action');
			expect(result).toContain('class="tw-text-action"');
			expect(result).not.toContain('tw-text-eco-green-3');
		});
	});

	describe('titleNoGoalYetWomensDefault', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('uses original no-history copy from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			const result = goalCopy.titleNoGoalYetWomensDefault();
			expect(result).toContain('Lenders like you help');
			expect(result).toContain('3 women');
		});

		it('uses no-goal-yet copy starting April 1', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-04-01T12:00:00'));

			expect(goalCopy.titleNoGoalYetWomensDefault()).toBe(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		});
	});

	describe('subtitleNoGoalYetEntrypoint', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('uses the loan question from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(goalCopy.subtitleNoGoalYetEntrypoint()).toBe(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
		});

		it('uses the habit prompt starting April 1', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-04-01T12:00:00'));

			expect(goalCopy.subtitleNoGoalYetEntrypoint()).toBe(goalCopy.CARD_HABIT_PROMPT_SINGLE_LINE);
		});
	});

	describe('getGoalSignupCopyVariant', () => {
		it('uses last-year copy from January 1 through March 31', () => {
			expect(goalCopy.getGoalSignupCopyVariant(new Date('2026-01-01T12:00:00'))).toBe(GOAL_SIGNUP_COPY_LAST_YEAR);
			expect(goalCopy.getGoalSignupCopyVariant(new Date('2026-03-31T12:00:00'))).toBe(GOAL_SIGNUP_COPY_LAST_YEAR);
		});

		it('uses no-goal-yet copy starting April 1', () => {
			expect(goalCopy.getGoalSignupCopyVariant(new Date('2026-04-01T12:00:00')))
				.toBe(GOAL_SIGNUP_COPY_NO_GOAL_YET);
			expect(goalCopy.getGoalSignupCopyVariant(new Date('2026-12-31T12:00:00')))
				.toBe(GOAL_SIGNUP_COPY_NO_GOAL_YET);
		});
	});

	describe('titleGoalSignupWomensLastYear', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('uses last-year singular copy from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupWomensLastYear(1))).toContain(
				'Last year, you helped 1 woman shape her future'
			);
		});

		it('uses last-year plural copy from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupWomensLastYear(2))).toContain(
				'Last year, you helped 2 women shape their futures'
			);
		});

		it('uses no-goal-yet copy starting April 1 regardless of last-year loans', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-04-01T12:00:00'));

			expect(goalCopy.titleGoalSignupWomensLastYear(2)).toBe(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		});
	});

	describe('default category experiment tests (testing copy + titles)', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('uses last-year singular copy from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupPeopleLastYear(1))).toBe(
				'Last year, you helped 1 person shape their future'
			);
		});

		it('uses last-year plural copy from January 1 through March 31', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupPeopleLastYear(7))).toBe(
				'Last year, you helped 7 people shape their futures'
			);
		});

		it('uses the new lender copy when there were no loans last year', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-03-31T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupPeopleLastYear(0))).toBe('Lenders like you help 3 people a year');
		});

		it('uses no-goal-yet copy starting April 1 regardless of last-year loans', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-04-01T12:00:00'));

			expect(goalCopy.titleGoalSignupPeopleLastYear(7)).toBe(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT);
		});
	});

	describe('titleLastYearForCategory', () => {
		it('uses singular copy for 1 loan to Choose as I go', () => {
			expect(stripHtml(goalCopy.titleLastYearForCategory(1, 'support-all', 'Choose as I go')))
				.toBe('Last year, you helped 1 person shape their future');
		});

		it('uses singular copy for 1 loan to Women', () => {
			expect(stripHtml(goalCopy.titleLastYearForCategory(1, 'womens-equality', 'Women')))
				.toBe('Last year, you helped 1 woman shape her future');
		});
	});

	describe('titleGoalSignupLastYear', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('uses the people copy for the Choose as I go default and the women copy otherwise', () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date('2026-02-01T12:00:00'));

			expect(stripHtml(goalCopy.titleGoalSignupLastYear(3, { chooseAsIGoDefault: true })))
				.toBe('Last year, you helped 3 people shape their futures');
			expect(stripHtml(goalCopy.titleGoalSignupLastYear(3)))
				.toBe('Last year, you helped 3 women shape their futures');
		});
	});

	describe('titleLastYearSingleWoman', () => {
		it('formats singular woman copy with count and default class', () => {
			const result = goalCopy.titleLastYearSingleWoman(1);
			expect(result).toContain('1 woman');
			expect(result).toContain('shape her future');
			expect(result).toContain('class="tw-text-eco-green-3"');
		});

		it('accepts a custom CSS class', () => {
			const result = goalCopy.titleLastYearSingleWoman(1, 'tw-text-action');
			expect(result).toContain('class="tw-text-action"');
		});
	});

	describe('titleLastYearMultiplePeople', () => {
		it('formats plural copy with count, label, and default class', () => {
			const result = goalCopy.titleLastYearMultiplePeople(5, 'women');
			expect(result).toContain('5 women');
			expect(result).toContain('shape their futures');
			expect(result).toContain('class="tw-text-eco-green-3"');
		});

		it('supports category labels like "people" and "U.S. entrepreneurs"', () => {
			expect(goalCopy.titleLastYearMultiplePeople(3, 'people')).toContain('3 people');
			expect(goalCopy.titleLastYearMultiplePeople(2, 'U.S. entrepreneurs')).toContain('2 U.S. entrepreneurs');
		});

		it('accepts a custom CSS class', () => {
			const result = goalCopy.titleLastYearMultiplePeople(4, 'women', 'tw-text-action');
			expect(result).toContain('class="tw-text-action"');
		});
	});

	describe('titleCategoryHowManyLoans', () => {
		it('wraps the category name in an eco-green span', () => {
			const result = goalCopy.titleCategoryHowManyLoans('refugees');
			expect(result).toContain('<span class="tw-text-eco-green-3">refugees</span>');
			expect(result).toContain(' will you make this year?');
			expect(result).not.toContain('<br>');
		});

		it('can split the category question after the category name', () => {
			const result = goalCopy.titleCategoryHowManyLoans('women', { splitQuestion: true });

			expect(result).toContain('<span class="tw-text-eco-green-3">women</span><br>will you make this year?');
		});
	});

	describe('titleNoGoalYetSelectorEntrypoint', () => {
		it('combines the no-goal-yet title with the short habit prompt', () => {
			expect(stripHtml(goalCopy.titleNoGoalYetSelectorEntrypoint()))
				.toBe(`${goalCopy.CARD_NO_GOAL_YET_EXPERIMENT}${goalCopy.CARD_HABIT_PROMPT_SHORT}`);
		});

		it('can render a compact intro line', () => {
			const result = goalCopy.titleNoGoalYetSelectorEntrypoint({ compactIntro: true });

			expect(result).toContain(`>${goalCopy.CARD_NO_GOAL_YET_EXPERIMENT}</span>`);
			expect(result).toContain('tw-text-base');
			expect(result).toContain(goalCopy.CARD_HABIT_PROMPT_SHORT);
		});
	});

	describe('titleLoanQuestionForCategory', () => {
		it('uses generic copy for Support All', () => {
			expect(goalCopy.titleLoanQuestionForCategory(ID_SUPPORT_ALL, 'Choose as I go'))
				.toBe(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC);
		});

		it('uses the U.S. Entrepreneurs copy for US Economic Equality', () => {
			expect(goalCopy.titleLoanQuestionForCategory(ID_US_ECONOMIC_EQUALITY, 'U.S. Entrepreneurs'))
				.toBe(goalCopy.TITLE_US_ENTREPRENEURS_HOW_MANY_LOANS);
			expect(goalCopy.TITLE_US_ENTREPRENEURS_HOW_MANY_LOANS).toContain(' will you make this year?');
			expect(goalCopy.TITLE_US_ENTREPRENEURS_HOW_MANY_LOANS).not.toContain('<br>');
		});

		it('can split the U.S. Entrepreneurs copy after the category name', () => {
			const result = goalCopy.titleLoanQuestionForCategory(
				ID_US_ECONOMIC_EQUALITY,
				'U.S. Entrepreneurs',
				{ splitQuestion: true }
			);

			expect(result)
				.toContain('<span class="tw-text-eco-green-3">U.S. entrepreneurs</span><br>will you make this year?');
		});

		it('uses category-specific copy for other categories', () => {
			expect(stripHtml(goalCopy.titleLoanQuestionForCategory(ID_WOMENS_EQUALITY, 'Women')))
				.toBe(stripHtml(goalCopy.titleCategoryHowManyLoans('women')));
		});
	});

	describe('subtitleLoansAlreadyMade', () => {
		it('uses plural "loans" for counts above 1', () => {
			const result = goalCopy.subtitleLoansAlreadyMade(3);
			expect(result).toContain('3 loans');
			expect(result).toContain('that will count!');
		});

		it('uses singular "loan" for a count of 1', () => {
			const result = goalCopy.subtitleLoansAlreadyMade(1);
			expect(result).toContain('1 loan');
			expect(result).not.toContain('1 loans');
		});

		it('applies tw-font-medium when showBold is true (default)', () => {
			expect(goalCopy.subtitleLoansAlreadyMade(2)).toContain('class="tw-font-medium"');
		});

		it('omits tw-font-medium when showBold is false', () => {
			expect(goalCopy.subtitleLoansAlreadyMade(2, false)).not.toContain('tw-font-medium');
		});
	});

	describe('year-dependent strings', () => {
		it('buttonSetGoal names the year it is given', () => {
			expect(goalCopy.buttonSetGoal(GOAL_YEAR)).toBe(`Set my ${GOAL_YEAR} goal`);
		});

		it('buttonUpdateGoal names the year it is given', () => {
			expect(goalCopy.buttonUpdateGoal(GOAL_YEAR)).toBe(`Update my ${GOAL_YEAR} goal`);
		});

		it('ringTitleSupportAllCard names the year it is given', () => {
			expect(goalCopy.ringTitleSupportAllCard(GOAL_YEAR)).toContain(String(GOAL_YEAR));
		});

		it('ringTitleUsEntrepreneursCard names the year it is given', () => {
			expect(goalCopy.ringTitleUsEntrepreneursCard(GOAL_YEAR)).toContain(String(GOAL_YEAR));
		});
	});

	describe('ringTitleCategoryCard', () => {
		it('includes the year and the category name', () => {
			const result = goalCopy.ringTitleCategoryCard('basic needs', GOAL_YEAR);
			expect(result).toContain(String(GOAL_YEAR));
			expect(result).toContain('basic needs');
		});
	});

	describe('ringDescProgressCompleted', () => {
		it('includes the loan count and the year it is given', () => {
			const result = goalCopy.ringDescProgressCompleted(10, GOAL_YEAR);
			expect(result).toContain('10 lives');
			expect(result).toContain(String(GOAL_YEAR));
		});
	});

	describe('customAmountBelowYearProgress', () => {
		it('includes the count and loan word in bold', () => {
			const result = goalCopy.customAmountBelowYearProgress(3, 'loans');
			expect(result).toContain('<strong>3 loans</strong>');
			expect(result).toContain('already made this year');
		});
	});

	describe('CUSTOM_AMOUNT_INVALID', () => {
		it('is a non-empty string', () => {
			expect(goalCopy.CUSTOM_AMOUNT_INVALID).toBeTruthy();
		});
	});

	describe('static copy values', () => {
		it('TITLE_HOW_MANY_LOANS_GENERIC is defined', () => {
			expect(goalCopy.TITLE_HOW_MANY_LOANS_GENERIC).toBeTruthy();
		});

		it('TITLE_US_ENTREPRENEURS_HOW_MANY_LOANS includes the category label', () => {
			expect(goalCopy.TITLE_US_ENTREPRENEURS_HOW_MANY_LOANS).toContain('U.S. entrepreneurs');
		});

		it('experiment card copy is defined', () => {
			expect(goalCopy.CARD_NO_GOAL_YET_EXPERIMENT).toBeTruthy();
			expect(goalCopy.CARD_HABIT_PROMPT_EXPERIMENT).toBeTruthy();
		});

		it('ring title modal states are distinct', () => {
			expect(goalCopy.RING_TITLE_GOAL_COMPLETED).not.toBe(goalCopy.RING_TITLE_GOAL_UPDATED);
			expect(goalCopy.RING_TITLE_GOAL_UPDATED).not.toBe(goalCopy.RING_TITLE_GOAL_SET);
		});

		it('ring progress descriptions are all distinct', () => {
			const descs = [
				goalCopy.RING_DESC_NOT_STARTED,
				goalCopy.RING_DESC_PROGRESS_BEGUN,
				goalCopy.RING_DESC_PROGRESS_HALFWAY,
				goalCopy.RING_DESC_PROGRESS_ALMOST_DONE,
			];
			expect(new Set(descs).size).toBe(descs.length);
		});

		it('ring button copy values are all distinct', () => {
			const buttons = [
				goalCopy.RING_BUTTON_GOAL_COMPLETED,
				goalCopy.RING_BUTTON_HAS_PROGRESS_ON_MYKIVA,
				goalCopy.RING_BUTTON_NEW_GOAL,
				goalCopy.RING_BUTTON_CARD_GOAL_COMPLETED,
				goalCopy.RING_BUTTON_CARD_IN_PROGRESS,
			];
			expect(new Set(buttons).size).toBe(buttons.length);
		});
	});

	describe('modalDescriptionCompleted', () => {
		const cases = [
			[ID_WOMENS_EQUALITY, 'women'],
			[ID_SUPPORT_ALL, 'borrowers'],
			[ID_CLIMATE_ACTION, 'eco-friendly loans'],
			[ID_REFUGEE_EQUALITY, 'refugees'],
			[ID_BASIC_NEEDS, 'basic needs loans'],
			[ID_US_ECONOMIC_EQUALITY, 'U.S. entrepreneurs'],
		];

		it.each(cases)('includes correct noun for %s', (categoryId, noun) => {
			const result = stripHtml(goalCopy.modalDescriptionCompleted(5, categoryId));
			expect(result).toContain('5');
			expect(result).toContain(noun);
			expect(result).toContain('Thank you for supporting');
			expect(result).toContain('turning your commitment into impact');
		});

		it('wraps loans and noun in the given cssClass', () => {
			const result = goalCopy.modalDescriptionCompleted(3, ID_WOMENS_EQUALITY, 'tw-text-action');
			expect(result).toContain('class="tw-text-action"');
		});
	});

	describe('modalDescriptionInProgress', () => {
		it('support-all ends with loans count and no category noun', () => {
			const result = stripHtml(goalCopy.modalDescriptionInProgress(4, ID_SUPPORT_ALL));
			expect(result).toBe("You're already on your way to making 4 loans this year.");
		});

		it('climate action uses eco-friendly loans label', () => {
			const result = stripHtml(goalCopy.modalDescriptionInProgress(4, ID_CLIMATE_ACTION));
			expect(result).toBe("You're already on your way to making 4 eco-friendly loans this year.");
		});

		it('category-specific cases include "to [noun]"', () => {
			expect(stripHtml(goalCopy.modalDescriptionInProgress(4, ID_REFUGEE_EQUALITY))).toContain('to refugees');
			expect(stripHtml(goalCopy.modalDescriptionInProgress(4, ID_BASIC_NEEDS))).toContain('to basic needs');
			// eslint-disable-next-line max-len
			expect(stripHtml(goalCopy.modalDescriptionInProgress(4, ID_US_ECONOMIC_EQUALITY))).toContain('to U.S. entrepreneurs');
			expect(stripHtml(goalCopy.modalDescriptionInProgress(4, ID_WOMENS_EQUALITY))).toContain('to women');
		});

		it('wraps content in the given cssClass', () => {
			const result = goalCopy.modalDescriptionInProgress(3, ID_WOMENS_EQUALITY, 'tw-text-action');
			expect(result).toContain('class="tw-text-action"');
		});
	});

	describe('modalDescriptionJustSet', () => {
		it('support-all returns simple "begins here" without category', () => {
			const result = stripHtml(goalCopy.modalDescriptionJustSet(4, ID_SUPPORT_ALL, 'Choose as I go'));
			expect(result).toBe('Your support to 4 loans begins here.');
		});

		it('lowercases the category name for non-US-econ categories', () => {
			const result = stripHtml(goalCopy.modalDescriptionJustSet(4, ID_WOMENS_EQUALITY, 'Women'));
			expect(result).toBe('Your support to 4 loans for women begins here.');
		});

		it('preserves case for US economic equality', () => {
			// eslint-disable-next-line max-len
			const result = stripHtml(goalCopy.modalDescriptionJustSet(4, ID_US_ECONOMIC_EQUALITY, 'U.S. Entrepreneurs'));
			expect(result).toBe('Your support to 4 loans for U.S. Entrepreneurs begins here.');
		});

		it('wraps content in the given cssClass', () => {
			const result = goalCopy.modalDescriptionJustSet(3, ID_WOMENS_EQUALITY, 'Women', 'tw-text-action');
			expect(result).toContain('class="tw-text-action"');
		});
	});
});

describe('goalInReviewShareMessage', () => {
	it('says "women" for the women category', () => {
		const result = goalCopy.goalInReviewShareMessage({
			target: 12, categoryId: ID_WOMENS_EQUALITY, countryCount: 3, sectorCount: 2,
		});
		expect(result).toBe('This year, I set a goal to help 12 women on Kiva.org. I met my goal, and in the '
			+ 'process, reached people in 3 countries across 2 sectors. Kiva supports people around the world '
			+ 'who have a dream without financial opportunity to achieve it. Try it out!');
	});

	it.each([ID_SUPPORT_ALL, ID_BASIC_NEEDS, ID_CLIMATE_ACTION, undefined])('says "people" for %s', categoryId => {
		expect(goalCopy.goalInReviewShareMessage({ target: 5, categoryId })).toContain('help 5 people on Kiva.org');
	});

	it('singularizes counts of one', () => {
		const result = goalCopy.goalInReviewShareMessage({
			target: 1, categoryId: ID_BASIC_NEEDS, countryCount: 1, sectorCount: 1,
		});
		expect(result).toContain('help 1 person on Kiva.org');
		expect(result).toContain('in 1 country across 1 sector.');
	});

	it('singularizes one woman', () => {
		expect(goalCopy.goalInReviewShareMessage({ target: 1, categoryId: ID_WOMENS_EQUALITY }))
			.toContain('help 1 woman on Kiva.org');
	});
});

describe('daysLeftInGoalYear', () => {
	it('uses the plural copy for more than one day', () => {
		expect(goalCopy.daysLeftInGoalYear(47)).toBe('47 days left!');
		expect(goalCopy.daysLeftInGoalYear(2)).toBe('2 days left!');
	});

	it('uses the singular copy on the last day', () => {
		expect(goalCopy.daysLeftInGoalYear(1)).toBe('1 day left!');
	});
});
