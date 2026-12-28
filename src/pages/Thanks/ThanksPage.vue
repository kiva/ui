<template>
	<www-page data-testid="thanks-page">
		<template v-if="activeView === SINGLE_VERSION_VIEW">
			<ThanksPageSingleVersion
				:is-guest="isGuest"
				:is-opted-in="optedIn"
				:lender="lender"
				:loans="loans"
				:receipt="receipt"
				:monthly-donation-amount="monthlyDonationAmount"
				:badges-achieved="badgesAchieved"
				:guest-username="guestUsername"
				:achievements-completed="achievementsCompleted"
				:total-loans="totalLoanCount"
				:tiered-achievements="achievements"
				:goal-recommended-loan-enable="goalRecommendedLoanEnable"
				:goal-in-review-in-progress-start="goalInReviewInProgressStart"
				:recent-loan-ids="recentLoanIds"
				:is-express-checkout-modal-enabled="isExpressCheckoutModalEnabled"
			/>
		</template>
		<template v-if="activeView === DONATION_ONLY_VIEW">
			<thanks-page-donation-only
				:monthly-donation-amount="monthlyDonationAmount"
				:show-daf-thanks="showDafThanks"
			/>
		</template>
		<div v-if="challengeHeaderVisible" class="tw-bg-secondary">
			<challenge-header :goal="goal" :team-public-id="teamPublicId" />
		</div>
		<template v-if="activeView === LOGIN_REQUIRED_VIEW">
			<div class="page-content tw-flex tw-flex-col tw-items-center tw-text-center">
				<h2 class="tw-text-headline tw-m-4">
					Please log in to see your receipt.
				</h2>
				<kv-button
					:href="`/ui-login?force=true&doneUrl=${
						($route.query.kiva_transaction_id && $route.query.kiva_transaction_id !== null)
							? encodeURIComponent($route.fullPath)
							: encodeURIComponent('/portfolio')
					}`"
				>
					Log in to continue
				</kv-button>
			</div>
		</template>
	</www-page>
</template>

<script>
import { computed } from 'vue';
import numeral from 'numeral';
import logReadQueryError from '#src/util/logReadQueryError';
import WwwPage from '#src/components/WwwFrame/WwwPage';
import ThanksPageDonationOnly from '#src/components/Thanks/ThanksPageDonationOnly';
import thanksPageQuery from '#src/graphql/query/thanksPage.graphql';
import thanksPageReceiptQuery from '#src/graphql/query/thanksPageReceipt.graphql';
import { recordTransactorSignals } from '#src/util/optimizelyUserMetrics';
import { setHotJarUserAttributes } from '#src/util/hotJarUtils';
import logFormatter from '#src/util/logFormatter';
import ChallengeHeader from '#src/components/Thanks/ChallengeHeader';
import postCheckoutAchievementsQuery from '#src/graphql/query/postCheckoutAchievements.graphql';
import { KvButton } from '@kiva/kv-components';
import { fetchGoals } from '#src/util/teamsUtil';
import teamsGoalsQuery from '#src/graphql/query/teamsGoals.graphql';
import { fetchPostCheckoutAchievements } from '#src/util/myKivaUtils';
import ThanksPageSingleVersion from '#src/components/Thanks/ThanksPageSingleVersion';
import userAchievementProgressQuery from '#src/graphql/query/userAchievementProgress.graphql';
import useBadgeData, { ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
import { getCurrentGoalYear, getLastGoalYear } from '#src/util/goalDate';
import useGoalNow from '#src/composables/useGoalNow';
import userYearlyProgressQuery from '#src/graphql/query/userYearlyProgress.graphql';
import {
	clearPromoCreditBannerCookie,
	getPromoCreditBannerCookie,
	clearCustomUpcBannerCookie,
} from '#src/util/promoCreditCookie';
import { readBoolSetting, readDateSetting } from '#src/util/settingsUtils';
import borrowerProfileExpMixin from '#src/plugins/borrower-profile-exp-mixin';
import experimentAssignmentQuery from '#src/graphql/query/experimentAssignment.graphql';
import { initializeExperiment } from '#src/util/experiment/experimentUtils';
import { EXPRESS_CHECKOUT_EXP_KEY } from '#src/util/thanksPage/expressCheckoutUtils';
import {
	GOAL_DEFAULT_CATEGORY_EXP_KEY,
	GOAL_DEFAULT_CATEGORY_EXP_STATE,
	createGoalDefaultCategoryExp,
	setupGoalDefaultCategoryExp,
} from '#src/util/goalSignupCopyVariant';

// Thanks views
const DONATION_ONLY_VIEW = 'donation_only';
const LOGIN_REQUIRED_VIEW = 'login_required';
const SINGLE_VERSION_VIEW = 'thanks_single_version';

const getLoans = receipt => {
	const loansResponse = receipt?.items?.values ?? [];
	const loans = loansResponse
		.filter(item => item.basketItemType === 'loan_reservation')
		.map(item => {
			return {
				...item.loan,
				team: item.team,
			};
		});

	return loans;
};

const getTeamId = loans => {
	const teamsIds = loans.filter(loan => !!loan?.team?.id)
		.map(loan => loan.team.id) ?? [];
	return teamsIds?.[0] ?? null;
};

const getLoanIds = loans => (loans ?? []).map(l => l.id).filter(id => !!id);

export default {
	name: 'ThanksPage',
	components: {
		KvButton,
		WwwPage,
		ThanksPageDonationOnly,
		ChallengeHeader,
		ThanksPageSingleVersion,
	},
	mixins: [borrowerProfileExpMixin],
	inject: ['apollo', 'cookieStore'],
	// Bridge the mixin's basket primitives down to ThanksPageSingleVersion (and
	// `useExpressCheckoutModal` inside it). The mixin remains the single
	// source of truth for basket state.
	provide() {
		return {
			thanksPageBasket: {
				addToBasket: (...args) => this.addToBasket(...args),
				loadInitialBasketItems: () => this.loadInitialBasketItems(),
				basketItems: computed(() => this.basketItems),
				isAdding: computed(() => this.isAdding),
				resetIsAdding: () => { this.isAdding = false; },
			},
			// One state per page load, so reopening the goal modal does not log the exposure again
			[GOAL_DEFAULT_CATEGORY_EXP_STATE]: this.goalDefaultCategoryExp,
		};
	},
	head() {
		return {
			title: 'Thank you!'
		};
	},
	data() {
		return {
			lender: {},
			loans: [],
			receipt: null,
			isGuest: false,
			monthlyDonationAmount: '',
			goal: null,
			showChallengeHeader: false,
			optedIn: false,
			DONATION_ONLY_VIEW,
			LOGIN_REQUIRED_VIEW,
			badgesAchieved: [],
			SINGLE_VERSION_VIEW,
			guestUsername: '',
			achievementsCompleted: false,
			totalLoanCount: 0,
			recentLoanIds: [],
			achievements: [],
			goalRecommendedLoanEnable: false,
			goalInReviewInProgressStart: null,
			expressCheckoutExpVersion: null,
			goalDefaultCategoryExp: createGoalDefaultCategoryExp(),
		};
	},
	apollo: {
		preFetch(_config, client, { cookieStore, route }) {
			return Promise.all([
				client.query({ query: thanksPageQuery }),
				// Query returns both progressForYear (for specified year) and totalProgressToAchievement (all-time)
				client.query({
					query: userAchievementProgressQuery,
					variables: { year: getLastGoalYear(route?.query, cookieStore) },
					fetchPolicy: 'network-only',
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: EXPRESS_CHECKOUT_EXP_KEY },
				}),
				client.query({
					query: experimentAssignmentQuery,
					variables: { id: GOAL_DEFAULT_CATEGORY_EXP_KEY },
				}),
			]).then(() => {
				const transactionId = route?.query?.kiva_transaction_id
					? numeral(route?.query.kiva_transaction_id).value()
					: null;
				// Check if transactionId is null, resolve the promise if missing
				if (!transactionId) {
					logFormatter(
						'Thanks page preFetch skipped due to missing transaction_id.',
						'warn',
					);
					return Promise.resolve();
				}

				return client.query({
					query: thanksPageReceiptQuery,
					variables: {
						checkoutId: transactionId,
						visitorId: cookieStore.get('uiv') || null,
					}
				}).then(({ data }) => {
					// Get teamId from receipt
					let teamId = null;
					const receipt = data?.shop?.receipt ?? null;
					const loans = getLoans(receipt);
					teamId = getTeamId(loans);

					const filters = {
						teamId,
					};
					const limit = 1;
					const loanIds = getLoanIds(loans);

					return Promise.all([
						teamId ? fetchGoals(client, limit, filters) : null,
						fetchPostCheckoutAchievements(client, loanIds),
						client.query({
							query: userYearlyProgressQuery,
							variables: { loanIds, year: getCurrentGoalYear(route?.query, cookieStore) },
						}),
					]);
				}).catch(errorResponse => {
					logFormatter(
						`Receipt thanks page preFetch failed: (transaction_id: ${transactionId})`,
						'error',
						{ errorResponse }
					);
				});
			}).catch(errorResponse => {
				logFormatter(
					'Thanks page preFetch failed',
					'error',
					{ errorResponse }
				);
			});
		}
	},
	computed: {
		showDafThanks() {
			return !!this.$route?.query?.show_daf_thanks;
		},
		isExpressCheckoutModalEnabled() {
			return this.expressCheckoutExpVersion === 'b';
		},
		teamId() {
			return getTeamId(this.loans);
		},
		teamPublicId() {
			return this.loans?.[0]?.team?.teamPublicId;
		},
		challengeHeaderVisible() {
			return this.showChallengeHeader
				&& this.teamPublicId
				&& this.activeView !== DONATION_ONLY_VIEW;
		},
		activeView() {
			// Show the donation only view if the user has only subscribed to a donation
			if (this.showDafThanks || this.monthlyDonationAmount) {
				return DONATION_ONLY_VIEW;
			}
			// Show the login required view if we couldn't get the receipt
			if (!this.receipt) {
				return LOGIN_REQUIRED_VIEW;
			}
			return SINGLE_VERSION_VIEW;
		},
	},
	setup() {
		const { allAchievementsCompleted } = useBadgeData();
		const { goalYear } = useGoalNow();

		return {
			allAchievementsCompleted,
			goalYear,
		};
	},
	created() {
		// Retrieve and apply Page level data + experiment state
		let data = {};
		let receiptData = {};
		let userAchievements = {};

		try {
			data = this.apollo.readQuery({
				query: thanksPageQuery,
			});

			// Query with last year returns progressForYear for last year (goal suggestions)
			// and tiers.completedDate for all-time achievement completion check
			userAchievements = this.apollo.readQuery({
				query: userAchievementProgressQuery,
				variables: { year: this.goalYear - 1 },
			});

			this.achievements = userAchievements?.userAchievementProgress?.tieredLendingAchievements ?? [];
			this.achievementsCompleted = this.allAchievementsCompleted(this.achievements);
		} catch (e) {
			logReadQueryError(e, 'Thanks page readQuery failed');
		}

		const hasEverLoggedIn = data?.hasEverLoggedIn;
		this.lender = {
			...(data?.my?.userAccount ?? {}),
			publicName: data?.my?.lender?.name ?? '',
			teams: data?.my?.teams?.values?.map(value => value.team) ?? [],
			imageUrl: data?.my?.lender?.image?.url ?? '',
			publicId: data?.my?.lender?.publicId ?? '',
		};

		this.goalRecommendedLoanEnable = readBoolSetting(data, 'general.goal_recommended_loan_enable.value') ?? false;
		this.goalInReviewInProgressStart = readDateSetting(data, 'general.goal_in_review_in_progress_start.value');

		initializeExperiment(
			this.cookieStore,
			this.apollo,
			this.$route,
			EXPRESS_CHECKOUT_EXP_KEY,
			version => {
				this.expressCheckoutExpVersion = version ?? null;
			},
		);

		// The goal entrypoint's sign up copy changes on load, so the exposure is tracked within the page
		setupGoalDefaultCategoryExp(this.cookieStore, this.apollo, this.$route, this.goalDefaultCategoryExp);

		if (this.goalRecommendedLoanEnable) {
			this.loadInitialBasketItems();
		}

		this.optedIn = (data?.my?.communicationSettings?.lenderNews && data?.my?.communicationSettings?.loanUpdates)
			|| this.$route.query?.optedIn === 'true';

		this.guestUsername = this.$route.query?.username ?? '';

		this.monthlyDonationAmount = this.$route.query?.monthly_donation_amount ?? null;
		const transactionId = this.$route.query?.kiva_transaction_id
			? numeral(this.$route.query?.kiva_transaction_id).value()
			: null;

		// Check if transactionId is null, exit if missing
		if (!transactionId) {
			logFormatter(
				'Thanks page readQuery skipped due to missing transaction_id.',
				'warn',
			);
			return false;
		}

		try {
			receiptData = this.apollo.readQuery({
				query: thanksPageReceiptQuery,
				variables: {
					checkoutId: transactionId,
					visitorId: this.cookieStore.get('uiv') || null,
				}
			});
		} catch (e) {
			logReadQueryError(e, `Receipt thanks page readQuery failed: (transaction_id: ${transactionId})`);
		}

		// The default empty object and the v-if will prevent the
		// receipt from rendering in the rare cases this query fails.
		// But it will not throw a server error.
		this.receipt = receiptData?.shop?.receipt ?? null;
		this.isGuest = this.receipt && !data?.my?.userAccount;

		this.loans = getLoans(this.receipt);

		// It is likely that achievement service have some loan count delay.
		// This ensures loan count is correct for women category
		const loanIds = getLoanIds(this.loans);
		try {
			const response = this.apollo.readQuery({
				query: userYearlyProgressQuery,
				variables: { loanIds, year: this.goalYear },
			});
			const progress = response?.postCheckoutAchievements?.yearlyProgress || [];
			const womenProgress = progress.find(p => p.achievementId === ID_WOMENS_EQUALITY);

			if (womenProgress) {
				this.achievements = this.achievements.map(achievement => {
					if (achievement.id === ID_WOMENS_EQUALITY && womenProgress) {
						return {
							...achievement,
							// Store current year progress separately to preserve last year's progressForYear
							progressForCurrentYear: womenProgress.totalProgress,
						};
					}
					return achievement;
				});
			}
		} catch (e) {
			logReadQueryError(e, 'User yearly progress readQuery failed');
		}

		// Fetch Goal Information
		try {
			if (this.teamId) {
				const filters = {
					teamId: this.teamId,
				};
				const limit = 1;

				const response = this.apollo.readQuery({
					query: teamsGoalsQuery,
					variables: { ...filters, limit },
				});

				this.goal = response.goals?.values.length ? response?.goals?.values[0] : null;

				const loansIds = this.loans.map(loan => loan.id) ?? [];
				this.showChallengeHeader = this.goal && this.goal?.targets?.values
					.findIndex(target => loansIds.includes(target.loanId)) !== -1;
			}
		} catch (e) {
			logReadQueryError(e, `Teams Goal readQuery failed: (team_id: ${this.teamId})`);
		}

		// MARS-194-User metrics A/B Optimizely experiment
		const depositTotal = this.receipt?.totals?.depositTotals?.depositTotal;

		const { hasLentBefore, hasDepositBefore } = recordTransactorSignals(this.cookieStore, {
			hasLoans: this.loans.length > 0,
			hasDeposit: parseFloat(depositTotal) > 0,
		});

		this.totalLoanCount = data?.my?.loans?.totalCount ?? 0;
		// Exclude the user's most recent loans from the recommended-loan fetch.
		this.recentLoanIds = (data?.my?.loans?.values ?? []).map(loan => loan?.id).filter(Boolean);
		const isFirstLoan = this.loans.length && this.totalLoanCount === this.loans.length;
		const hasDirectLoan = this.loans.findIndex(loan => loan.distributionModel === 'direct') > -1;
		const hasCoreLoan = this.loans.findIndex(loan => loan.distributionModel === 'fieldPartner') > -1;

		// MARS-246 Hotjar user attributes
		setHotJarUserAttributes({
			userId: data?.my?.userAccountId?.id,
			hasEverLoggedIn,
			hasLentBefore,
			hasDepositBefore,
			isFirstLoan,
			hasDirectLoan,
			hasCoreLoan
		});

		if (!this.isGuest && !data?.my?.userAccount) {
			logFormatter(
				`Failed to get lender for transaction id: ${transactionId}`,
				'info',
				{ ...data, ...receiptData }
			);
		}
		if (!this.receipt) {
			logFormatter(
				`Failed to get receipt for transaction id: ${transactionId}`,
				'info',
				{ ...data, ...receiptData }
			);
		}

		try {
			const response = this.apollo.readQuery({
				query: postCheckoutAchievementsQuery,
				variables: { loanIds: getLoanIds(this.loans) },
			});
			this.badgesAchieved = response?.postCheckoutAchievements?.overallProgress ?? [];
			// Don't show badges without a new tier achieved
			this.badgesAchieved = this.badgesAchieved.filter(b => {
				// The equality badge doesn't have tiers
				return b.preCheckoutTier === null || b.preCheckoutTier !== b.postCheckoutTier;
			});
		} catch (e) {
			logReadQueryError(e, 'ThanksPage postCheckoutAchievementsQuery');
		}

		// Track login required view
		if (this.activeView === LOGIN_REQUIRED_VIEW) {
			this.$kvTrackEvent('post-checkout', 'show', 'need-to-login-view', this.isGuest ? 'guest' : 'signed-in');
		}

		this.$kvTrackEvent(
			'post-checkout',
			'show',
			`active-view-${this.activeView}`,
			this.isGuest ? 'guest' : 'signed-in'
		);

		// If bonus was applied and showPromoCreditPill cookie exists, remove promo credit pill
		if (typeof window !== 'undefined'
				&& this.receipt?.total?.bonusAvailableTotal > 0 && getPromoCreditBannerCookie(this.cookieStore)) {
			clearPromoCreditBannerCookie(this.cookieStore);
		}

		// A universal code spent here no longer needs the way back to its landing page
		if (typeof window !== 'undefined' && this.receipt?.total?.universalCodeAppliedTotal > 0) {
			clearCustomUpcBannerCookie(this.cookieStore);
		}
	},
};

</script>

<style lang="scss" scoped>
@use '#src/assets/scss/settings' as *;

.page-content {
	padding: 1.625rem 0 0;

	@media print {
		padding: 0;
	}

	&:last-child {
		padding-bottom: 5rem;
	}
}
</style>
