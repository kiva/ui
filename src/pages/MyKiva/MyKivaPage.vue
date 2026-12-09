<template>
	<www-page main-class="tw-bg-secondary tw-overflow-hidden tw-relative" class="tw-relative">
		<MyKivaNextStepsContent
			v-if="isNextStepsRoute"
			:user-info="userInfo"
			:lender="lender"
			:loans="loans"
			:total-loans="totalLoans"
			:hero-slides="heroSlides"
			:hero-badge-data="heroBadgeData"
			:hero-tiered-achievements="heroTieredAchievements"
			:regions-data="regionsData"
			:latest-loan="latestLoan"
			:goal-refresh-key="goalRefreshKey"
			:user-lent-to-all-regions="userLentToAllRegions"
			:goal-recommended-loan-enable="goalRecommendedLoanEnable"
			:goals-row-enabled="goalsRowEnabled"
			:goal-in-review-in-progress-start="goalInReviewInProgressStart"
			:should-render-featured-slot="shouldRenderFeaturedSlot"
			:show-co-recovery-fund-card="showCoRecoveryFundCard"
			:show-holiday-fundraiser-card="holidayFundraiserCardEnabled"
			:parents-entrypoint-enabled="parentsEntrypointEnabled"
		/>
		<my-kiva-page-content
			v-else
			:user-info="userInfo"
			:lender="lender"
			:loans="loans"
			:total-loans="totalLoans"
			:hero-slides="heroSlides"
			:hero-badge-data="heroBadgeData"
			:hero-tiered-achievements="heroTieredAchievements"
			:lending-stats="lendingStats"
			:transactions="transactions"
			:sidesheet-loan="sidesheetLoan"
			:latest-loan="latestLoan"
			:goal-refresh-key="goalRefreshKey"
			:owned-giving-funds="ownedGivingFunds"
			:fundraisers-row-enabled="fundraisersRowEnabled"
			:goal-recommended-loan-enable="goalRecommendedLoanEnable"
			:goal-in-review-enable="goalInReviewEnable"
			:goal-in-review-in-progress-start="goalInReviewInProgressStart"
			:goals-row-enabled="goalsRowEnabled"
			:should-render-featured-slot="shouldRenderFeaturedSlot"
			:show-co-recovery-fund-card="showCoRecoveryFundCard"
			:show-holiday-fundraiser-card="holidayFundraiserCardEnabled"
			:parents-entrypoint-enabled="parentsEntrypointEnabled"
		/>
		<GoalRenewalToast ref="goalRenewalToast" />
	</www-page>
</template>

<script>
import logReadQueryError from '#src/util/logReadQueryError';
import { CONTENTFUL_CAROUSEL_KEY, getRecentTransactionLoans } from '#src/util/myKivaUtils';
import myKivaQuery from '#src/graphql/query/myKiva.graphql';
import myKivaLendingStatsQuery from '#src/graphql/query/myKivaLendingStats.graphql';
import countryListQuery from '#src/graphql/query/countryList.graphql';
import useGoalDataQuery from '#src/graphql/query/useGoalData.graphql';
import contentfulEntriesQuery from '#src/graphql/query/contentfulEntries.graphql';
import WwwPage from '#src/components/WwwFrame/WwwPage';
import MyKivaPageContent from '#src/pages/MyKiva/MyKivaPageContent';
import MyKivaNextStepsContent from '#src/pages/MyKiva/MyKivaNextStepsContent';
import GoalRenewalToast from '#src/components/MyKiva/GoalRenewalToast';
import userAchievementProgressQuery from '#src/graphql/query/userAchievementProgress.graphql';
import { gql } from 'graphql-tag';
import borrowerProfileSideSheetQuery from '#src/graphql/query/borrowerProfileSideSheet.graphql';
import experimentAssignmentQuery from '#src/graphql/query/experimentAssignment.graphql';
import { initializeExperiment } from '#src/util/experiment/experimentUtils';
import loanStatsByYearQuery from '#src/graphql/query/loanStatsByYear.graphql';
import {
	GOAL_DEFAULT_CATEGORY_EXP_KEY,
	GOAL_DEFAULT_CATEGORY_EXP_STATE,
	createGoalDefaultCategoryExp,
	setupGoalDefaultCategoryExp,
} from '#src/util/goalSignupCopyVariant';
import { readBoolSetting, readDateSetting } from '#src/util/settingsUtils';
import useGoalData from '#src/composables/useGoalData';
import { GOAL_RECAP_DEEP_LINK, preFetchGoalInReview } from '#src/composables/useGoalInReview';
import { shouldHideGoalSignup } from '#src/util/goalInReview';
import useGoalNow from '#src/composables/useGoalNow';
import { getCurrentGoalYear } from '#src/util/goalDate';
import {
	hasSupportedColombiaReliefFund,
	isColombiaReliefNextStepActive,
} from '#src/util/givingFundUtils';
import useBadgeData, {
	applyFreshProgressToAchievements,
	FRESH_PROGRESS_LOAN_PURCHASE_LIMIT,
	getContentfulLevelData
} from '#src/composables/useBadgeData';
import { inject, provide } from 'vue';
import { getContentfulEntries } from '#src/util/contentfulUtils';
import { PARENTS_ENTRYPOINT_EXP_KEY, PARENTS_ENTRYPOINT_EXP_ACTION } from '#src/util/parentsEntrypointExp';

const GOALS_ROW_EXP_KEY = 'mykiva_goals_row';
const FUNDRAISERS_ROW_EXP_KEY = 'mykiva_fundraisers_row';
const HOLIDAY_FUNDRAISER_CARD_EXP_KEY = 'holiday_fundraiser_card';

/**
 * Options API parent needed to ensure WWwPage children options API preFetch works,
 * specifically for header component data preFetch
 */
export default {
	name: 'MyKivaPage',
	inject: ['apollo', 'cookieStore'],
	components: {
		GoalRenewalToast,
		MyKivaPageContent,
		MyKivaNextStepsContent,
		WwwPage,
	},
	setup() {
		const apollo = inject('apollo');

		const goalDataComposable = useGoalData({ apollo });
		const {
			goalNow,
			goalYear,
			lastGoalYear,
		} = useGoalNow();
		const { combineBadgeData } = useBadgeData();
		provide('goalData', goalDataComposable);
		// One state per page load, so reopening the goal modal does not log the exposure again
		const goalDefaultCategoryExp = createGoalDefaultCategoryExp();
		provide(GOAL_DEFAULT_CATEGORY_EXP_STATE, goalDefaultCategoryExp);

		return {
			combineBadgeData,
			goalDefaultCategoryExp,
			goalNow,
			goalYear,
			lastGoalYear,
			userHasGoal: goalDataComposable.userHasGoal,
			fixIncorrectlyCompletedGoals: goalDataComposable.fixIncorrectlyCompletedGoals,
			hydrateGoalDataFromCache: goalDataComposable.hydrateFromCache,
			// TESTING ONLY (remove later).
			getGoalSummary: goalDataComposable.getGoalSummary,
			loadGoalData: goalDataComposable.loadGoalData,
			renewAnnualGoal: goalDataComposable.renewAnnualGoal,
			setHideGoalCardPreference: goalDataComposable.setHideGoalCardPreference,
		};
	},
	data() {
		return {
			heroBadgeContentfulData: [],
			heroSlides: [],
			heroTieredAchievements: [],
			currentYearTieredAchievements: [],
			lender: null,
			lendingStats: {},
			loans: [],
			totalLoans: 0,
			transactions: [],
			userInfo: {},
			userLentToAllRegions: false,
			sidesheetLoan: {},
			latestLoan: null,
			goalRefreshKey: 0,
			ownedGivingFunds: [],
			recentTransactionLoans: [],
			goalRecommendedLoanEnable: false,
			goalInReviewEnable: false,
			goalInReviewInProgressStart: null,
			goalsRowEnabled: false,
			fundraisersRowEnabled: false,
			holidayFundraiserCardEnabled: false,
			parentsEntrypointEnabled: false,
			shouldRenderFeaturedSlot: true,
		};
	},
	computed: {
		isNextStepsRoute() {
			return this.$route.path === '/mykiva/next-steps';
		},
		heroBadgeData() {
			return this.combineBadgeData(this.heroTieredAchievements, this.heroBadgeContentfulData);
		},
		regionsData() {
			return this.lendingStats.regionsData ?? [];
		},
		userOptedIn() {
			return this.userInfo?.communicationSettings?.loanUpdates
				&& this.userInfo?.communicationSettings?.lenderNews;
		},
		/**
		 * Promotes the Colombia earthquake recovery fund as a next step to every MyKiva
		 * lender until the promo window closes, skipping anyone who already gave.
		 */
		showCoRecoveryFundCard() {
			// reliefFundParticipation is always requested by myKivaQuery, so waiting for it keeps
			// the card from flashing in for a lender who turns out to have already donated.
			return isColombiaReliefNextStepActive()
				&& !!this.userInfo?.reliefFundParticipation
				&& !hasSupportedColombiaReliefFund(this.userInfo);
		},
	},
	watch: {
		'$route.path': {
			async handler() {
				// No need to fetch communication settings if user has already opted in
				if (!this.isNextStepsRoute || this.userOptedIn) return;
				const { data } = await this.apollo.query({
					query: gql`
						query UserCommunicationSettings {
							my {
								id
								communicationSettings {
									lenderNews
									loanUpdates
								}
							}
						}
					`,
					fetchPolicy: 'network-only',
				});
				this.userInfo = { ...this.userInfo, communicationSettings: data?.my?.communicationSettings };
			}
		}
	},
	apollo: {
		preFetch(_, client, { cookieStore, route }) {
			const loanId = route?.query?.loanId ?? null;
			const goalYear = getCurrentGoalYear(route?.query, cookieStore);
			const lastGoalYear = goalYear - 1;

			return Promise.all([
				client.query({ query: myKivaQuery }),
				// Carries loanStatsByYear for the current year: same LendingStats entity, so
				// useGoalData reads it back out of the normalized cache without its own request.
				client.query({
					query: myKivaLendingStatsQuery,
					variables: { year: goalYear },
				}),
				client.query({ query: countryListQuery }),
				// Prefetch user preferences so MyKivaFeaturedSlot can decide
				// synchronously whether to mount
				// If Goal is completed-and-viewed, slot stays hidden
				route?.query?.goTo === GOAL_RECAP_DEEP_LINK
					? preFetchGoalInReview(client, Number(route.query.recapYear) || goalYear)
					: client.query({ query: useGoalDataQuery }),
				client.query({
					query: userAchievementProgressQuery,
					variables: {
						year: lastGoalYear,
						loanPurchasesLimit: FRESH_PROGRESS_LOAN_PURCHASE_LIMIT,
					},
					fetchPolicy: 'network-only',
				}),
				client.query({
					query: userAchievementProgressQuery,
					variables: {
						year: goalYear,
						loanPurchasesLimit: FRESH_PROGRESS_LOAN_PURCHASE_LIMIT,
					},
					fetchPolicy: 'network-only',
				}),
				loanId
					? client.query({ query: borrowerProfileSideSheetQuery, variables: { loanId: Number(loanId) } })
					: Promise.resolve(null),
				client.query({
					query: contentfulEntriesQuery,
					variables: { contentType: 'carousel', contentKey: CONTENTFUL_CAROUSEL_KEY },
				}),
				client.query({
					query: contentfulEntriesQuery,
					variables: { contentType: 'challenge', limit: 200 }
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: GOALS_ROW_EXP_KEY },
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: FUNDRAISERS_ROW_EXP_KEY },
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: HOLIDAY_FUNDRAISER_CARD_EXP_KEY },
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: PARENTS_ENTRYPOINT_EXP_KEY },
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: GOAL_DEFAULT_CATEGORY_EXP_KEY },
				}),
				client.query({
					query: loanStatsByYearQuery,
					variables: { year: lastGoalYear },
				}),
			]).catch(error => {
				logReadQueryError(error, 'myKivaPage Prefetch');
			});
		},
	},
	methods: {
		setupGoalDefaultCategoryExpIfShown() {
			if (this.goalDefaultCategoryExp.tracked || this.userHasGoal) return;
			const hideGoalSignup = shouldHideGoalSignup({
				recapStartDate: this.goalInReviewInProgressStart,
				now: this.goalNow,
			});
			if (hideGoalSignup) return;
			// eslint-disable-next-line max-len
			setupGoalDefaultCategoryExp(this.cookieStore, this.apollo, this.$route, this.goalDefaultCategoryExp, this.$kvTrackEvent);
		},
		applyMyKivaFreshProgress() {
			this.recentTransactionLoans = getRecentTransactionLoans(this.transactions);
			const achievements = applyFreshProgressToAchievements({
				achievements: this.heroTieredAchievements,
				freshProgressLoans: this.recentTransactionLoans,
			});
			this.heroTieredAchievements = achievements;
		},
		readTieredAchievementsFromCache(year) {
			try {
				const queryResult = this.apollo.readQuery({
					query: userAchievementProgressQuery,
					variables: { year, loanPurchasesLimit: FRESH_PROGRESS_LOAN_PURCHASE_LIMIT },
				});
				return queryResult?.userAchievementProgress?.tieredLendingAchievements ?? [];
			} catch (error) {
				return [];
			}
		},
		readCountryFacets() {
			try {
				const result = this.apollo.readQuery({ query: countryListQuery });
				return result?.lend?.countryFacets ?? [];
			} catch (e) {
				logReadQueryError(e, 'MyKivaPage readCountryFacets');
				return [];
			}
		},
		readContentfulSlides() {
			try {
				const slidesResult = this.apollo.readQuery({
					query: contentfulEntriesQuery,
					variables: {
						contentType: 'carousel',
						contentKey: CONTENTFUL_CAROUSEL_KEY,
					}
				});
				return getContentfulEntries(slidesResult)?.[0]?.fields?.slides ?? [];
			} catch (e) {
				logReadQueryError(e, 'MyKivaPage readContentfulSlides');
				return [];
			}
		},
		readContentfulBadgeData() {
			try {
				const contentfulChallengeResult = this.apollo.readQuery({
					query: contentfulEntriesQuery,
					variables: { contentType: 'challenge', limit: 200 }
				});
				return (getContentfulEntries(contentfulChallengeResult) ?? [])
					.map(entry => getContentfulLevelData(entry));
			} catch (e) {
				logReadQueryError(e, 'MyKivaPage readContentfulBadgeData');
				return [];
			}
		},
		readShouldRenderFeaturedSlot() {
			// The viewedGoalComplete[currentYear] flag is set only after a user has
			// already seen and persisted the completed-goal celebration.
			// If it's true, the slot would only render to hide itself
			try {
				const goalDataResult = this.apollo.readQuery({ query: useGoalDataQuery });
				const prefsString = goalDataResult?.my?.userPreferences?.preferences;
				if (!prefsString) return true;
				const parsed = JSON.parse(prefsString);
				return !parsed.viewedGoalComplete?.[this.goalYear];
			} catch (e) {
				// Fall through to default: render the slot.
				return true;
			}
		},
		fetchMyKivaData() {
			try {
				this.shouldRenderFeaturedSlot = this.readShouldRenderFeaturedSlot();
				const myKivaQueryResult = this.apollo.readQuery({ query: myKivaQuery });
				const lendingStatsQueryResult = this.apollo.readQuery({
					query: myKivaLendingStatsQuery,
					variables: { year: this.goalYear },
				});
				const loanId = this.$router.currentRoute?.value?.query?.loanId ?? null;
				const bpSidesheetLoan = loanId ? this.apollo.readQuery({
					query: borrowerProfileSideSheetQuery,
					variables: { loanId: Number(loanId) }
				}) : null;
				this.userInfo = myKivaQueryResult.my ?? {};
				this.lender = myKivaQueryResult.my?.lender ?? null;
				this.lender = {
					...this.lender,
					public: this.userInfo.userAccount?.public ?? false,
					inviterName: this.userInfo.userAccount?.inviterName ?? null,
				};
				this.ownedGivingFunds = this.userInfo?.givingFunds?.values ?? [];
				this.loans = myKivaQueryResult.my?.loans?.values ?? [];
				this.sidesheetLoan = bpSidesheetLoan?.lend?.loan ?? { id: 0 };
				const isSideSheetLoanInLoans = this.loans.some(loan => loan?.id === this.sidesheetLoan.id);
				if (!isSideSheetLoanInLoans && this.sidesheetLoan.id) {
					this.loans = [this.sidesheetLoan, ...this.loans];
				} else if (this.sidesheetLoan.id) {
					// Ensure sidesheet loan is first in the list if already present
					const loanIndex = this.loans.findIndex(item => item.id === this.sidesheetLoan.id);
					const processedLoans = [...this.loans];
					const [removedLoan] = processedLoans.splice(loanIndex, 1);
					if (removedLoan) {
						processedLoans.unshift(removedLoan);
					}
					this.loans = processedLoans;
				}

				this.totalLoans = myKivaQueryResult.my?.loans?.totalCount ?? 0;
				const countryFacets = this.readCountryFacets();
				const regionCounts = new Map();
				const regionCountries = new Map();
				countryFacets.forEach(facet => {
					const region = facet.country?.region;
					const isoCode = facet.country?.isoCode;
					if (region) {
						regionCounts.set(region, (regionCounts.get(region) || 0) + (facet.count || 0));
						if (isoCode) {
							const currentCountries = regionCountries.get(region) || [];
							regionCountries.set(region, [...currentCountries, isoCode]);
						}
					}
				});
				const allRegions = [...regionCounts.keys()];
				const countriesLentTo = lendingStatsQueryResult.my?.lendingStats?.countriesLentTo ?? [];
				const regionsData = allRegions.map(region => ({
					name: region,
					hasLoans: countriesLentTo.some(item => item?.region === region),
					count: regionCounts.get(region) || 0,
					countries: regionCountries.get(region) || []
				}));
				this.userLentToAllRegions = regionsData.map(region => region.hasLoans).every(Boolean) || false;
				this.lendingStats = {
					...lendingStatsQueryResult.my?.lendingStats,
					...lendingStatsQueryResult.my?.userStats,
					regionsData,
				};
				this.transactions = myKivaQueryResult.my?.transactions?.values ?? [];

				this.goalRecommendedLoanEnable = readBoolSetting(myKivaQueryResult, 'general.goal_recommended_loan_enable.value') ?? false; // eslint-disable-line max-len

				const goalInReviewFlag = readBoolSetting(myKivaQueryResult, 'general.goal_in_review_enable.value') ?? false; // eslint-disable-line max-len
				this.goalInReviewEnable = goalInReviewFlag;
				this.goalInReviewInProgressStart = readDateSetting(myKivaQueryResult, 'general.goal_in_review_in_progress_start.value'); // eslint-disable-line max-len

				this.latestLoan = myKivaQueryResult.my?.latestLoan?.values?.[0]?.loan ? {
					...myKivaQueryResult.my.latestLoan.values[0].loan,
					amount: myKivaQueryResult.my.latestLoan.values[0]?.amount || null,
					/* totalAmountPurchased includes both the lender amount and any lending credit */
					totalAmountPurchased: myKivaQueryResult.my.latestLoan.values[0].loan
						?.userProperties?.loanBalance?.totalAmountPurchased || null,
					/* there is an edge case where an user have a promo credit in his/her account and purchase a loan,
					the final transaction is split out. As each item share the same transaction id we include the others
					items to sum their amounts and get the total amount lent */
					// eslint-disable-next-line max-len
					...(myKivaQueryResult.my?.latestLoan?.values?.length > 1 ? { otherLoans: myKivaQueryResult.my.latestLoan.values.slice(1) } : {})
				} : null;
			} catch (e) {
				logReadQueryError(e, 'MyKivaPage myKivaQuery');
			}
		},
	},
	created() {
		try {
			this.fetchMyKivaData();
			this.heroTieredAchievements = this.readTieredAchievementsFromCache(this.lastGoalYear);
			this.currentYearTieredAchievements = this.readTieredAchievementsFromCache(this.goalYear);
			// Apply centralized fresh progress during creation to avoid initial stale render.
			this.applyMyKivaFreshProgress();
			// Populate goal state from the prefetched cache so the featured goal card, the
			// next-steps carousel and the impact-progress row server-render real content
			// instead of skeletons. Runs before mounted()'s reconcile pass, which no longer
			// resets `loading` once this has succeeded.
			this.hydrateGoalDataFromCache({
				tieredAchievements: this.currentYearTieredAchievements,
				freshProgressLoans: this.recentTransactionLoans,
				transactions: this.transactions,
				year: this.goalYear,
			});
			this.heroSlides = this.readContentfulSlides();
			this.heroBadgeContentfulData = this.readContentfulBadgeData();
		} catch (e) {
			logReadQueryError(e, 'MyKivaPage created');
		}

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			GOALS_ROW_EXP_KEY,
			version => {
				this.goalsRowEnabled = version === 'b';
			},
			this.$kvTrackEvent,
			'EXP-MP-2856-May2026'
		);

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			FUNDRAISERS_ROW_EXP_KEY,
			version => {
				this.fundraisersRowEnabled = version === 'b';
			},
			this.$kvTrackEvent,
			'EXP-CIT-5265-Sep2026'
		);

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			HOLIDAY_FUNDRAISER_CARD_EXP_KEY,
			version => {
				this.holidayFundraiserCardEnabled = version === 'b';
			},
			this.$kvTrackEvent,
			'EXP-CIT-5522-Nov2026'
		);

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			PARENTS_ENTRYPOINT_EXP_KEY,
			version => {
				this.parentsEntrypointEnabled = version === 'b';
			},
			this.$kvTrackEvent,
			PARENTS_ENTRYPOINT_EXP_ACTION
		);

		this.setupGoalDefaultCategoryExpIfShown();
		try {
			const stats = this.apollo.readQuery({
				query: loanStatsByYearQuery,
				variables: { year: this.lastGoalYear },
			});
			this.goalDefaultCategoryExp.peopleLoansLastYear = stats?.my?.lendingStats?.loanStatsByYear?.count ?? 0;
		} catch (e) {
			logReadQueryError(e, 'MyKivaPage loanStatsByYear');
		}
	},
	async mounted() {
		try {
			// TESTING ONLY (remove later): fire goalSummary timing via ?goalSummaryTiming.
			if (new URLSearchParams(window.location.search).has('goalSummaryTiming')) {
				this.getGoalSummary();
			}

			this.apollo.watchQuery({
				query: gql`
					query UserPreferences {
						my {
							id
							userPreferences {
								preferences
								id
							}
						}
					}
				`,
			}).subscribe({
				next: ({ data }) => {
					this.userInfo = { ...this.userInfo, userPreferences: data?.my?.userPreferences };
				},
			});

			// Renews for the goal year the ?goalDate override sets, when there is one
			const { showRenewedAnnualGoalToast, expiredGoals } = await this.renewAnnualGoal();

			// Fix goals incorrectly marked as completed due to progress double-counting bug
			const { wasFixed } = await this.fixIncorrectlyCompletedGoals({
				freshProgressLoans: this.recentTransactionLoans,
				tieredAchievements: this.currentYearTieredAchievements,
				transactions: this.transactions,
			});

			if (showRenewedAnnualGoalToast) {
				this.$refs.goalRenewalToast?.show(
					'<strong class="tw-block tw-mb-0.5">It\'s time for a new goal!</strong>'
					+ `Your ${this.lastGoalYear} goal is complete. `
					+ `Set one for ${this.goalYear} to keep growing your impact.`,
				);
			}

			if (expiredGoals.length || wasFixed) {
				// Ensure goal card is shown again after renewal or fix
				await this.setHideGoalCardPreference(false);
				// Trigger goal data refresh in child components
				this.goalRefreshKey += 1;
			}
		} catch (error) {
			this.$showTipMsg('There was a problem loading your preferences', 'error');
			logReadQueryError(error, 'MyKivaPage userPreferences watchQuery');
		}

		await this.loadGoalData({
			year: this.goalYear,
			freshProgressLoans: this.recentTransactionLoans,
			tieredAchievements: this.currentYearTieredAchievements,
			transactions: this.transactions,
			checkMyKivaCompletedGoalAfterLoad: true,
		});

		this.setupGoalDefaultCategoryExpIfShown();
	},
};
</script>
