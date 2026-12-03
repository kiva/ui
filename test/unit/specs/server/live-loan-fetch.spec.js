// @vitest-environment node
import fetch from '#server/util/fetch';
import fetchLoansByType from '#server/util/live-loan/live-loan-fetch';

// mock out the fetch module so that no real requests are made
vi.mock('#server/util/fetch');

// mock out the argv module to prevent command line arguments for jest from being read by the code under test
vi.mock('#server/util/argv', () => ({ default: {} }));

describe('live-loan-fetch', () => {
	describe('fetchRecommendationsByFilter', () => {
		// Extract the variables used in the graphql query performed by fetchLoansByType when given inputString
		async function readParsedVariable(inputString) {
			// Reset fetch mock and make it return a resolved promise when called
			fetch.mockClear();
			fetch.mockResolvedValue({ json: () => { } });

			// Run the filter parsing
			await fetchLoansByType('filter', inputString);

			// Extract the grahpql query variables
			const { variables } = JSON.parse(fetch.mock.calls[0][1].body);
			return variables;
		}

		// Test that expectedFilters are used for the graphql query that's based on the inputString
		async function testFilterParsing(inputString, expectedFilters) {
			const { filters } = await readParsedVariable(inputString);
			expect(filters).toEqual(expectedFilters);
		}

		// Test that expectedSort is used for the graphql query that's based on the inputString
		async function testSortParsingLegacy(inputString, expectedSort) {
			const { sort } = await readParsedVariable(inputString);
			expect(sort).toEqual(expectedSort);
		}
		async function testSortParsing(inputString, expectedSort) {
			const { sortBy } = await readParsedVariable(inputString);
			expect(sortBy).toEqual(expectedSort);
		}

		beforeEach(async () => {
			// Suppress console warnings
			vi.spyOn(console, 'warn').mockImplementation(vi.fn());
		});

		it('converts input strings to valid LoanSearchFiltersInput objects', async () => {
			// Using sort_random forces using the legacy loan search
			await testFilterParsing('sort_random,gender_male,sector_education', { gender: 'male', sector: [15] });
			await testFilterParsing('sort_random,sector_retail', { sector: [7] });
			await testFilterParsing('sort_random,gender_female', { gender: 'female' });
			await testFilterParsing('sort_random,country_us,country_pr', { country: ['us', 'pr'] });
			await testFilterParsing('sort_random,country_co,country_ke', { country: ['co', 'ke'] });
			await testFilterParsing('sort_random,gender_female,country_us', { gender: 'female', country: ['us'] });
			await testFilterParsing(
				'sort_random,gender_male,sector_arts,sector_agriculture',
				{ gender: 'male', sector: [9, 1] }
			);
			await testFilterParsing('sort_random,sector_personal use', { sector: [16] });
			await testFilterParsing('sort_random,gender_female', { gender: 'female' });
			await testFilterParsing('sort_random,theme_green', { theme: ['Green'] });
			await testFilterParsing('sort_random,theme_disaster recovery', { theme: ['Disaster recovery'] });
			await testFilterParsing('sort_random,theme_refugees/displaced', { theme: ['Refugees/Displaced'] });
			await testFilterParsing('sort_random,theme_start-up', { theme: ['Start-Up'] });
			await testFilterParsing('sort_random,theme_youth,theme_green', { theme: ['Youth', 'Green'] });
			await testFilterParsing('sort_random,tag_u.s. black-owned businesses', { loanTags: [43] });
			await testFilterParsing(
				'sort_random,tag_u.s. black-owned businesses,theme_green',
				{ loanTags: [43], theme: ['Green'] }
			);
			await testFilterParsing(
				'sort_random,tag_latinx/hispanic owned business,tag_u.s. black-owned businesses',
				{ loanTags: [45, 43] }
			);
			await testFilterParsing('sort_random,notafilter_value', {});
			await testFilterParsing('sort_random,sector_notasector', {});
			await testFilterParsing('sort_random,theme_notatheme', {});
			await testFilterParsing('sort_random,tag_notatag', {});
			await testFilterParsing('sort_random', {});
			await testFilterParsing('sort_random,1234', {});
		});

		it('converts input strings to valid LoanSearchSortByEnum values', async () => {
			await testSortParsingLegacy('sort_random', 'random');
			await testSortParsingLegacy('sort_random,gender_female', 'random');
		});

		// The token is skipped without an "unsupported filter" warning
		async function testRandomTokenSkipped(inputString, expectedFilters) {
			const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
			await testFilterParsing(inputString, expectedFilters);
			expect(consoleWarn.mock.calls.flat().join('\n')).not.toMatch(/filter \\"random\\"/);
			consoleWarn.mockRestore();
		}

		it('does not send the random token to FLSS as a filter', async () => {
			await testRandomTokenSkipped('gender_female,random_10', [{ gender: { any: ['female'] } }]);
		});

		it('does not send the random token to legacy search as a filter', async () => {
			await testRandomTokenSkipped('sort_random,gender_female,random_10', { gender: 'female' });
		});

		it('converts input strings to valid [FundraisingLoanSearchFilterInput!] arrays', async () => {
			await testFilterParsing('sector_retail', [{ sector: { any: ['retail'] } }]);
			await testFilterParsing('gender_female', [{ gender: { any: ['female'] } }]);
			await testFilterParsing('country_us,country_pr', [{ countryIsoCode: { any: ['us', 'pr'] } }]);
			await testFilterParsing('country_co,country_ke', [{ countryIsoCode: { any: ['co', 'ke'] } }]);
			await testFilterParsing('sector_personal use', [{ sector: { any: ['personal use'] } }]);
			await testFilterParsing('sort_expiringSoon,gender_female', [{ gender: { any: ['female'] } }]);
			await testFilterParsing('theme_green', [{ theme: { any: ['green'] } }]);
			await testFilterParsing('theme_disaster recovery', [{ theme: { any: ['disaster recovery'] } }]);
			await testFilterParsing('theme_refugees/displaced', [{ theme: { any: ['refugees/displaced'] } }]);
			await testFilterParsing('theme_start-up', [{ theme: { any: ['start-up'] } }]);
			await testFilterParsing('theme_youth,theme_green', [{ theme: { any: ['youth', 'green'] } }]);
			await testFilterParsing('tag_u.s. black-owned businesses', [{ tagId: { any: [43] } }]);
			await testFilterParsing(
				'tag_latinx/hispanic owned business,tag_u.s. black-owned businesses',
				[{ tagId: { any: [45, 43] } }]
			);
			await testFilterParsing('notafilter_value', null);
			await testFilterParsing('tag_notatag', null);
			await testFilterParsing('', null);
			await testFilterParsing('1234', null);
			await testFilterParsing('amountleft_gte100', [{ amountLeft: { range: { gte: 100 } } }]);
			await testFilterParsing('amountleft_gte200', [{ amountLeft: { range: { gte: 200 } } }]);
			await testFilterParsing('amountleft_gte300', [{ amountLeft: { range: { gte: 300 } } }]);
			await testFilterParsing('loanamount_lte40000', [{ loanAmount: { range: { lte: 40000 } } }]);
			await testFilterParsing('loanamount_40000', null);
			await testFilterParsing('loanamount_lte', null);
		});

		// FLSS ORs the entries of the filters array together, so combining filters means emitting a
		// single entry that holds all of them.
		it('combines different filters into one AND-ed FundraisingLoanSearchFilterInput', async () => {
			await testFilterParsing(
				'gender_male,sector_education',
				[{ gender: { any: ['male'] }, sector: { any: ['education'] } }]
			);
			await testFilterParsing(
				'gender_female,country_us',
				[{ gender: { any: ['female'] }, countryIsoCode: { any: ['us'] } }]
			);
			await testFilterParsing(
				'gender_male,sector_arts,sector_agriculture',
				[{ gender: { any: ['male'] }, sector: { any: ['arts', 'agriculture'] } }]
			);
			await testFilterParsing(
				'tag_u.s. black-owned businesses,theme_green',
				[{ tagId: { any: [43] }, theme: { any: ['green'] } }]
			);
			await testFilterParsing(
				'gender_female,amountleft_gte100',
				[{ gender: { any: ['female'] }, amountLeft: { range: { gte: 100 } } }]
			);
			await testFilterParsing(
				'sort_expiringSoon,gender_female,theme_green',
				[{ gender: { any: ['female'] }, theme: { any: ['green'] } }]
			);
			// An unsupported filter name is dropped instead of widening the search. FLSS validates the
			// values themselves, so an unknown sector/theme value is still forwarded and simply matches
			// nothing, which falls back to /lend-by-category/ rather than serving an unrelated loan.
			await testFilterParsing(
				'gender_female,notafilter_value',
				[{ gender: { any: ['female'] } }]
			);
			await testFilterParsing(
				'gender_female,sector_notasector',
				[{ gender: { any: ['female'] }, sector: { any: ['notasector'] } }]
			);
		});

		it('converts input strings to valid SortEnum values', async () => {
			await testSortParsing('sort_expiringSoon', 'expiringSoon');
			await testSortParsing('sort_mostRecent,gender_female', 'mostRecent');
			await testSortParsing('sort_researchScore', 'researchScore');

			await testSortParsing('sort_notasort', null);
			await testSortParsing('gender_female', null);
			await testSortParsing('', null);
			await testSortParsing('1234', null);
		});
	});

	describe('lse_exclude filter', () => {
		function mockFundraisingLoans(values) {
			fetch.mockResolvedValue({ json: () => ({ data: { fundraisingLoans: { values } } }) });
		}

		beforeEach(() => {
			fetch.mockReset();
		});

		it('drops LSE loans in any letter case and returns only the requested count', async () => {
			mockFundraisingLoans([
				{ id: 1, partnerName: 'Partner One' },
				{ id: 2, partnerName: 'N/A, direct to Business Two' },
				{ id: 3, partnerName: 'n/a, direct to Business Three' },
				{ id: 4 },
				{ id: 5, partnerName: 'Partner Five' },
			]);

			const loans = await fetchLoansByType('filter', 'lse_exclude', 'default', 2);

			expect(loans.map(loan => loan.id)).toEqual([1, 4]);
		});

		it('queries fundraisingLoans for 5 extra loans and their partner names', async () => {
			mockFundraisingLoans([]);

			await fetchLoansByType('filter', 'lse_exclude', 'default', 4);

			const { query } = JSON.parse(fetch.mock.calls[0][1].body);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*limit\s*:\s*9\b/);
			expect(query).toMatch(/\.\.\. on LoanPartner\s*{[^}]*partnerName/);
		});

		it('returns fewer loans than requested when too few are left', async () => {
			mockFundraisingLoans([
				{ id: 1, partnerName: 'Partner One' },
				{ id: 2, partnerName: 'N/A, direct to Business Two' },
			]);

			const loans = await fetchLoansByType('filter', 'lse_exclude', 'default', 2);

			expect(loans.map(loan => loan.id)).toEqual([1]);
		});

		it('returns LSE loans when every loan found is LSE', async () => {
			mockFundraisingLoans([
				{ id: 1, partnerName: 'N/A, direct to Business One' },
				{ id: 2, partnerName: 'N/A, direct to Business Two' },
				{ id: 3, partnerName: 'N/A, direct to Business Three' },
			]);

			const loans = await fetchLoansByType('filter', 'lse_exclude', 'default', 2);

			expect(loans.map(loan => loan.id)).toEqual([1, 2]);
		});
	});

	describe('fetchRecommendationsByLoginId (default)', () => {
		const tags = [{ id: 1, name: 'tag', vocabularyId: 2 }];

		function mockGraphQLResponses(fundraisingLoans) {
			fetch.mockImplementation((url, { body }) => {
				const { query } = JSON.parse(body);
				const data = query.includes('fundraisingLoans')
					? { fundraisingLoans }
					: { lend: { tag: tags } };
				return Promise.resolve({ json: () => ({ data }) });
			});
		}

		beforeEach(() => {
			fetch.mockReset();
		});

		it('queries fundraisingLoans with personalized sort and the user id as a variable', async () => {
			mockGraphQLResponses({ values: [] });

			await fetchLoansByType('user', '1234');

			const { variables, query } = JSON.parse(fetch.mock.calls[0][1].body);
			expect(variables).toEqual({ userId: 1234 });
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*sortBy\s*:\s*personalized/);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*userId\s*:\s*\$userId/);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*origin\s*:\s*"email:live-loans"/);
			expect(query).not.toContain('recommendationsByLoginId');
			expect(query).not.toMatch(/\bml\s*{/);
		});

		it('returns the fundraisingLoans values with tag data attached', async () => {
			mockGraphQLResponses({ values: [{ id: 1 }, null, { id: 2 }] });

			const loans = await fetchLoansByType('user', '1234');

			expect(loans).toEqual([
				{ id: 1, tagsData: tags },
				{ id: 2, tagsData: tags },
			]);
		});

		it('returns an empty array when no loans are returned', async () => {
			mockGraphQLResponses({ values: [] });

			const loans = await fetchLoansByType('user', '1234');

			expect(loans).toEqual([]);
		});

		it('logs and returns undefined when the request fails', async () => {
			const consoleError = vi.spyOn(console, 'error').mockImplementation(vi.fn());
			fetch.mockRejectedValue(new Error('Network error'));

			const loans = await fetchLoansByType('user', '1234');

			expect(loans).toBeUndefined();
			expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('Network error'));
			consoleError.mockRestore();
		});
	});

	describe('fetchRecommendationsByLoanRecs', () => {
		it('should make recommendations call with correct parameters', async () => {
			fetch.mockClear();
			fetch.mockResolvedValue({ json: () => { } });

			await fetchLoansByType('user', '1234', 'recommendations');

			const { variables, query } = JSON.parse(fetch.mock.calls[0][1].body);
			expect(fetch).toBeDefined();
			expect(variables.userId).toEqual(1234);
			expect(query).toBeDefined();
			expect(query).toContain('loanRecommendations');
			expect(fetch.mock.results[0].value).toBeDefined();
		});
	});

	describe('count parameter threading', () => {
		beforeEach(() => {
			fetch.mockClear();
			fetch.mockResolvedValue({ json: () => ({}) });
		});

		async function queryForCall(callIndex) {
			return JSON.parse(fetch.mock.calls[callIndex][1].body).query;
		}

		it('passes count into fundraisingLoans (DEFAULT) limit', async () => {
			await fetchLoansByType('user', 42, 'default', 6);
			const query = await queryForCall(0);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*limit\s*:\s*6/);
		});

		it('passes count into loanRecommendations limit', async () => {
			await fetchLoansByType('user', 42, 'recommendations', 5);
			const query = await queryForCall(0);
			expect(query).toMatch(/loanRecommendations\s*\([^)]*limit\s*:\s*5/);
		});

		it('defaults count to 4 when not provided (DEFAULT)', async () => {
			await fetchLoansByType('user', 42);
			const query = await queryForCall(0);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*limit\s*:\s*4/);
		});

		it('passes count into filter (FLSS fundraisingLoans with filters) limit', async () => {
			await fetchLoansByType('filter', 'sector_arts', 'default', 6);
			const query = await queryForCall(0);
			expect(query).toMatch(/fundraisingLoans\s*\([^)]*limit\s*:\s*6/);
		});

		it('passes count into legacy filter (lend.loans) limit', async () => {
			// Using sort_random forces legacy loan search
			await fetchLoansByType('filter', 'sort_random,sector_arts', 'default', 2);
			const query = await queryForCall(0);
			expect(query).toMatch(/loans\s*\([^)]*limit\s*:\s*2/);
		});
	});
});
