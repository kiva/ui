<template>
	<KvAtbModalContainer
		:added-loan="addedLoan"
	/>
	<MyKivaContainer class="page-container">
		<section>
			<h1 class="tw-mt-4 !tw-text-title">
				<u>{{ lenderPossessiveName }}</u> impact overview
			</h1>
			<MyKivaStats
				class="tw-mt-2"
				:user-balance="userBalance"
				:lending-stats="lendingStats"
			/>
		</section>
		<MyKivaFeaturedSlot
			v-if="showFeaturedSlot"
			:key="`featured-slot-${goalRefreshKey}`"
			:user-first-name="userInfo?.userAccount?.firstName"
			:hero-tiered-achievements="heroTieredAchievements"
			:goal-in-review-enable="goalInReviewEnable"
			:goal-in-review-in-progress-start="goalInReviewInProgressStart"
			@set-goal-click="openGoalSettingModal"
			@edit-click="openEditGoalSettingModal"
			@view-goal-recap="openGoalRecapFromCard"
		/>
		<ForYourFamilySection
			v-if="priorityContent"
			class="!tw-mt-2 !tw-mb-2"
			:bday-card-name="priorityContent.bdayCardName"
			:bday-card-link-override="priorityContent.bdayCardLinkOverride"
			:lend-link-override="priorityContent.lendLinkOverride"
			:impact-link-override="priorityContent.impactLinkOverride"
			:hide-bday-card="priorityContent.hideBdayCard"
		/>
		<section v-if="showNextStepsRow" class="!tw-mt-2">
			<LendingStats
				ref="lendingStatsRef"
				:hero-slides="heroSlides"
				:loans="loans"
				:lender="lender"
				:hero-badge-data="heroBadgeData"
				:hero-tiered-achievements="heroTieredAchievements"
				:total-loans="totalLoans"
				:latest-loan="latestLoan"
				:goal-refresh-key="goalRefreshKey"
				:user-info="userInfo"
				:goal-recommended-loan-enable="goalRecommendedLoanEnable"
				:goals-row-enabled="goalsRowEnabled"
				:goal-in-review-enable="goalInReviewEnable"
				:goal-in-review-in-progress-start="goalInReviewInProgressStart"
				:show-co-recovery-fund-card="showCoRecoveryFundCard"
				:show-holiday-fundraiser-card="showHolidayFundraiserCard"
				:parents-entrypoint-enabled="parentsEntrypointEnabled"
				:basket-items="basketItems"
				:is-adding="isAdding"
				@add-to-basket="addGoalRecommendedLoanToBasket"
				@view-goal-recap="openGoalRecapFromCard"
			/>
		</section>
		<section v-if="fundraisersRowEnabled" class="tw-mt-4" id="mykiva-fundraisers">
			<FundraisersSection :funds="ownedGivingFunds" />
		</section>
		<section class="tw-mt-4" id="mykiva-achievements">
			<div class="tw-flex tw-items-center tw-gap-1 tw-z-tooltip tw-pb-6">
				<h2 id="my-achievements" class="tw-min-h-4 !tw-text-title">
					Impact progress
				</h2>
				<div>
					<div class="tw-relative">
						<KvMaterialIcon
							@click="toggleTooltip"
							class="tw-text-secondary tw-h-2 tw-w-2 tw-shrink-0"
							:icon="mdiInformationOutline"
						/>
						<span
							id="impact-progress-tooltip"
							class="tw-sr-only tw-absolute tw--mt-2 tw-inset-x-1
							md:tw-inset-x-4 md:tw-mt-1 tw-text-stone-3"
						>Tooltip controller</span>
					</div>
					<kv-tooltip
						controller="impact-progress-tooltip"
						:show-tooltip="tooltipVisible"
						:placement="isMobile ? 'top' : 'right'"
						@tool-tip-visible="handleToolTipVisible"
					>
						<template #title>
							<p class="tw-text-label">
								Annual goals and achievements
							</p>
						</template>
						<p class="tw-text-small">
							<!-- eslint-disable-next-line max-len -->
							Loans you make automatically build toward <strong class="tw-text-label">Lifetime achievements</strong> where you can earn badges along the way.<br><br>
							<!-- eslint-disable-next-line max-len -->
							Set an <strong class="tw-text-label">Annual goal</strong> to stay accountable and watch your impact grow.
						</p>
					</kv-tooltip>
				</div>
			</div>
			<BadgesSectionV2
				class="tw--mt-4"
				controls-top-right
				:badge-data="heroBadgeData"
				:selected-journey="selectedJourney"
				:goal-in-review-enable="goalInReviewEnable"
				@badge-clicked="handleBadgeSectionClicked"
				@view-goal-recap="openGoalRecapFromCard"
			/>
		</section>
		<MyKivaBorrowerCarousel
			id="mykiva-borrower-carousel"
			controls-top-right
			:basket-items="basketItems"
			:is-adding="isAdding"
			:loans="loans"
			:total-loans="totalLoans"
			@add-to-basket="addToBasket"
			@go-to-link="goToLink"
			@handle-selected-loan="showLoanDetails($event, true)"
			@mouse-enter-status-card="loadBPData"
			show-menu
			show-share
			class="tw-mb-2"
		/>
		<AsyncMyKivaSection @visible="fetchInitialUpdates">
			<JournalUpdatesCarousel
				v-if="!updatesLoading && visibleUpdates.length"
				id="mykiva-journal-updates"
				controls-top-right
				:updates="visibleUpdates"
				:lender="lender"
				:total-updates="totalUpdates"
				:updates-loading="updatesLoading"
				@load-more-updates="loadMoreUpdates"
				class="!tw--mt-2"
			/>
		</AsyncMyKivaSection>
		<section class="!tw-my-2">
			<LendingCategorySection
				controls-top-right
				id="recommended-loans"
				:title="recommendedLoansTitle"
				:loans="recommendedLoans"
				:user-balance="userBalance"
				@add-to-basket="trackCategory($event, 'recommended')"
				@show-cart-modal="handleCartModal"
				@show-loan-details="showLoanDetails($event)"
				@mouse-enter-loan-card="loadBPData"
			/>
		</section>
		<section v-if="moreWaysToHelpSlides.length" class="tw-my-4">
			<h2 class="!tw-text-title">
				More ways to help
			</h2>
			<JourneyCardCarousel
				:goal-in-review-in-progress-start="goalInReviewInProgressStart"
				class="tw--mt-4"
				controls-top-right
				:slides="moreWaysToHelpSlides"
				:lender="lender"
				:hero-badge-data="heroBadgeData"
				:hero-tiered-achievements="heroTieredAchievements"
				@update-journey="updateJourney"
			/>
		</section>
		<BorrowerSideSheetWrapper
			v-if="showBPSideSheet"
			class="bp-sidesheet-wrapper"
			:basket-items="basketItems"
			:is-adding="isAdding"
			:kv-track-function="$kvTrackEvent"
			:selected-loan-id="selectedLoan?.id"
			:show-back-button="false"
			:show-go-to-link="true"
			:show-headline-border="true"
			:show-side-sheet="showBPSideSheet"
			:show-next-steps="showNextSteps"
			:width-dimensions="{ default: '100%', xl:'600px', lg: '50%', md:'50%', sm: '100%' }"
			:is-animated="animatedSideSheet"
			@add-to-basket="addToBasket"
			@go-to-link="goToLink"
			@close-side-sheet="handleCloseSideSheet"
		/>
		<section v-if="blogCards.length" class="!tw-my-2">
			<LatestBlogCarousel controls-top-right :blog-cards="blogCards" />
		</section>
	</MyKivaContainer>
	<section class="tw-mt-4 tw-bg-white tw-py-4">
		<div
			style="max-width: 1200px;"
			class="tw-mx-auto tw-px-2.5 md:tw-px-4 lg:tw-px-8"
		>
			<BailoutChips />
		</div>
	</section>
	<JourneySideSheet
		v-if="showJourneySideSheet"
		:visible="showJourneySideSheet"
		:selected-badge-data="selectedBadgeData"
		:loans="loans"
		:all-badges-completed="allBadgesCompleted"
		:is-selected-journey-complete="isSelectedJourneyComplete"
		@badge-journey-level-clicked="handleBadgeJourneyLevelClicked"
		@continue-journey-clicked="handleContinueJourneyClicked"
		@sidesheet-closed="handleComponentClosed"
	/>
	<GoalInReviewModal
		v-if="goalInReviewEnable && showGoalInReviewModal"
		:show="showGoalInReviewModal"
		:data="goalInReviewData"
		:feedback-submitted="goalInReviewFeedbackSubmitted"
		:loading="goalInReviewLoading"
		@close="closeGoalInReviewModal"
		@goal-recap-back-to-kiva="closeGoalInReviewModal"
		@feedback-submitted="handleGoalInReviewFeedbackSubmitted"
		@finish-goal="handleGoalInReviewFinishGoal"
		@set-goal="handleGoalInReviewSetGoal"
	/>
</template>

<script>
import { inject, nextTick } from 'vue';

import userUpdatesQuery from '#src/graphql/query/userUpdates.graphql';
import contentfulEntriesQuery from '#src/graphql/query/contentfulEntries.graphql';

import { STATE_JOURNEY, STATE_EARNED } from '#src/composables/useBadgeModal';
import useContentful from '#src/composables/useContentful';
import useGoalInReview, { GOAL_RECAP_DEEP_LINK } from '#src/composables/useGoalInReview';

import BorrowerSideSheetWrapper from '#src/components/BorrowerSideSheet/BorrowerSideSheetWrapper';
import JourneyCardCarousel from '#src/components/MyKiva/JourneyCardCarousel';
import MyKivaContainer from '#src/components/MyKiva/MyKivaContainer';
import AsyncMyKivaSection from '#src/pages/MyKiva/AsyncMyKivaSection';
import MyKivaBorrowerCarousel from '#src/components/MyKiva/BorrowerCarousel';
import JournalUpdatesCarousel from '#src/components/MyKiva/JournalUpdatesCarousel';
import MyKivaStats from '#src/components/MyKiva/MyKivaStats';
import useBadgeData from '#src/composables/useBadgeData';
import LatestBlogCarousel from '#src/components/MyKiva/LatestBlogCarousel';
import LendingCategorySection from '#src/components/LoanFinding/LendingCategorySection';
import JourneySideSheet from '#src/components/Badges/JourneySideSheet';
import KvAtbModalContainer from '#src/components/WwwFrame/Header/KvAtbModalContainer';
import LendingStats from '#src/components/MyKiva/LendingStats';
import MyKivaFeaturedSlot from '#src/components/MyKiva/MyKivaFeaturedSlot';
import BailoutChips from '#src/components/MyKiva/BailoutChips';
import GoalInReviewModal from '#src/components/MyKiva/GoalInReview/GoalInReviewModal';
import borrowerProfileExpMixin from '#src/plugins/borrower-profile-exp-mixin';
import smoothScrollMixin from '#src/plugins/smooth-scroll-mixin';
import { KvMaterialIcon, KvTooltip } from '@kiva/kv-components';
import { mdiInformationOutline } from '@mdi/js';
import useBreakpoints from '#src/composables/useBreakpoints';

import { defaultBadges } from '#src/util/achievementUtils';
import { fireHotJarEvent } from '#src/util/hotJarUtils';
import { runRecommendationsQuery } from '#src/util/loanSearch/dataUtils';
import logReadQueryError from '#src/util/logReadQueryError';
import { withAiPills } from '#src/util/aiLoanPillsUtils';
import { formatPossessiveName } from '#src/util/stringParserUtils';
import BadgesSectionV2 from '#src/components/MyKiva/BadgesSectionV2';
import FundraisersSection from '#src/components/MyKiva/FundraisersSection';
import ForYourFamilySection from '#src/components/MyKiva/ForYourFamilySection';
import usePriorityMyKivaContent from '#src/composables/usePriorityMyKivaContent';
import { getContentfulEntries } from '#src/util/contentfulUtils';

const IMPACT_THRESHOLD = 25;
const CONTENTFUL_MORE_WAYS_KEY = 'my-kiva-more-ways-carousel';
const blogCategories = [
	'gender-equality',
	'supporting-marginalized-us-entrepreneurs',
	'refugees',
	'climate-change'
];
const repaymentOptions = ['loan_repayment', 'direct_loan_repayment'];

export default {
	name: 'MyKivaPageContent',
	mixins: [borrowerProfileExpMixin, smoothScrollMixin],
	components: {
		AsyncMyKivaSection,
		BorrowerSideSheetWrapper,
		JournalUpdatesCarousel,
		JourneyCardCarousel,
		JourneySideSheet,
		KvAtbModalContainer,
		LatestBlogCarousel,
		LendingCategorySection,
		MyKivaBorrowerCarousel,
		MyKivaContainer,
		MyKivaStats,
		LendingStats,
		MyKivaFeaturedSlot,
		BailoutChips,
		BadgesSectionV2,
		FundraisersSection,
		ForYourFamilySection,
		GoalInReviewModal,
		KvMaterialIcon,
		KvTooltip,
	},
	props: {
		userInfo: {
			type: Object,
			default: () => ({}),
		},
		loans: {
			type: Array,
			default: () => ([]),
		},
		totalLoans: {
			type: Number,
			default: 0,
		},
		lender: {
			type: Object,
			default: null,
		},
		heroSlides: {
			type: Array,
			default: () => ([]),
		},
		heroBadgeData: {
			type: Array,
			default: () => ([]),
		},
		heroTieredAchievements: {
			type: Array,
			default: () => ([]),
		},
		lendingStats: {
			type: Object,
			default: () => ({}),
		},
		transactions: {
			type: Array,
			default: () => [],
		},
		sidesheetLoan: {
			type: Object,
			default: () => ({}),
		},
		latestLoan: {
			type: Object,
			default: null
		},
		goalRefreshKey: {
			type: Number,
			default: 0
		},
		ownedGivingFunds: {
			type: Array,
			default: () => [],
		},
		fundraisersRowEnabled: {
			type: Boolean,
			default: false,
		},
		goalRecommendedLoanEnable: {
			type: Boolean,
			default: false,
		},
		goalInReviewEnable: {
			type: Boolean,
			default: false,
		},
		goalInReviewInProgressStart: {
			type: Date,
			default: null,
		},
		goalsRowEnabled: {
			type: Boolean,
			default: false,
		},
		// Flag to indicate if the goal row should be rendered (loading and loaded state)
		shouldRenderFeaturedSlot: {
			type: Boolean,
			default: true,
		},
		/**
		 * Whether the Colombia earthquake recovery fund next step is eligible for this
		 * lender: experiment version b, inside the promo window, and the lender has not
		 * already donated to the fund.
		 */
		showCoRecoveryFundCard: {
			type: Boolean,
			default: false,
		},
		/**
		 * Whether the holiday fundraiser next step is shown: version b of its experiment.
		 */
		showHolidayFundraiserCard: {
			type: Boolean,
			default: false,
		},
		parentsEntrypointEnabled: {
			type: Boolean,
			default: false,
		},
	},
	setup() {
		const apollo = inject('apollo');
		const goalData = inject('goalData');
		const { getMostRecentBlogPost } = useContentful(apollo);
		const { isMobile } = useBreakpoints();
		const {
			getFinishGoalHref,
			goalInReviewData,
			hasOpenedRecap,
			loadAutoOpenRecap,
			loadGoalInReview,
			markRecapViewed,
		} = useGoalInReview({ goalData });

		const {
			getLoanFindingUrl,
			isTieredAchievementComplete,
		} = useBadgeData();

		const { priorityContent } = usePriorityMyKivaContent();

		return {
			getFinishGoalHref,
			getLoanFindingUrl,
			isTieredAchievementComplete,
			getMostRecentBlogPost,
			goalInReviewData,
			hasOpenedRecap,
			isMobile,
			loadAutoOpenRecap,
			loadGoalInReview,
			markRecapViewed,
			hasSubmittedGoalFeedbackForYear: goalData.hasSubmittedGoalFeedbackForYear,
			setGoalFeedbackSubmittedPreference: goalData.setGoalFeedbackSubmittedPreference,
			loadGoalPreferences: goalData.loadPreferences,
			priorityContent,
		};
	},
	data() {
		return {
			animatedSideSheet: true,
			blogCards: [],
			blogCategories,
			CONTENTFUL_MORE_WAYS_KEY,
			displayedCount: 3,
			hideBottomGradient: false,
			isEarnedSectionModal: false,
			isFirstLoad: true,
			loanUpdates: [],
			moreWaysToHelpSlides: [],
			realTotalUpdates: 0,
			recommendedLoans: Array(6).fill({ id: 0 }),
			selectedBadgeData: null,
			selectedJourney: '',
			showBPSideSheet: false,
			showJourneySideSheet: false,
			showNextSteps: false,
			state: STATE_JOURNEY,
			transactionsTypes: [],
			updatesLimit: 15,
			updatesLoading: true,
			updatesOffset: 3,
			tooltipVisible: false,
			showGoalInReviewModal: false,
			goalInReviewLoading: false,
			goalRecapRequestId: 0,
			goalInReviewFeedbackSubmitted: false,
			mdiInformationOutline,
		};
	},
	computed: {
		showNextStepsRow() {
			return !this.priorityContent || this.priorityContent.showNextStepsOverride;
		},
		showFeaturedSlot() {
			return this.goalsRowEnabled && this.shouldRenderFeaturedSlot && this.showNextStepsRow;
		},
		userBalance() {
			return this.userInfo.userAccount?.balance ?? '';
		},
		lenderPossessiveName() {
			const firstName = this.userInfo?.userAccount?.firstName ?? '';
			return formatPossessiveName(firstName);
		},
		repaymentsRaw() {
			return this.transactions.filter(trx => repaymentOptions.includes(trx.type));
		},
		repaymentCards() {
			const cards = this.formatRepaymentCards(this.repaymentsRaw);
			return Array.isArray(cards) ? cards : [];
		},
		mergedUpdates() {
			const repayments = Array.isArray(this.repaymentCards) ? this.repaymentCards : [];
			const updates = Array.isArray(this.loanUpdates) ? this.loanUpdates : [];
			const merged = [...repayments, ...updates]
				.sort((a, b) => new Date(b.date) - new Date(a.date));
			return merged;
		},
		totalUpdates() {
			return this.mergedUpdates?.length || 0;
		},

		allBadgesCompleted() {
			const tieredBadges = this.heroBadgeData?.filter(b => defaultBadges.includes(b?.id));
			return tieredBadges?.every(b => this.isTieredAchievementComplete(b.achievementData));
		},
		recommendedLoansTitle() {
			return this.loans.length < 1
				? 'Recommended for you'
				: 'Recommended for you based on your lending history';
		},
		isSelectedJourneyComplete() {
			return this.selectedBadgeData?.achievementData?.tiers?.length === this.selectedBadgeData?.level;
		},
		visibleUpdates() {
			const updates = Array.isArray(this.mergedUpdates) ? this.mergedUpdates.slice(0, this.displayedCount) : [];
			return updates;
		},
	},
	methods: {
		// Add-to-basket from the goal-setting recommended-loan flow. The goal
		// modal lightbox is open over the page, so suppress the standalone
		// add-to-basket modal that would otherwise stack behind it and look
		// confusing. Other loan sections keep the modal.
		addGoalRecommendedLoanToBasket(payload) {
			this.addToBasket({ ...payload, skipAddedToBasketModal: true });
		},
		openGoalSettingModal() {
			this.$refs.lendingStatsRef?.openGoalModal?.();
		},
		openEditGoalSettingModal() {
			this.$refs.lendingStatsRef?.openGoalModal?.({ updating: true });
		},
		navigateToLoanFindingUrl(id) {
			const loanFindingUrl = this.getLoanFindingUrl(id, this.$router.currentRoute.value);
			if (loanFindingUrl) {
				window.location.href = loanFindingUrl;
			}
		},
		handleBadgeSectionClicked(badge) {
			if (!badge.hasStarted) {
				this.navigateToLoanFindingUrl(badge.id);
			} else {
				this.state = STATE_JOURNEY;
				this.selectedBadgeData = badge;
				this.isEarnedSectionModal = false;
				this.showJourneySideSheet = true;
			}
		},
		handleComponentClosed() {
			this.selectedJourney = '';
			const queryParams = { ...this.$router.currentRoute?.value?.query };
			if (queryParams.journey) {
				delete queryParams.journey;
				this.$router.push({ ...this.$router.currentRoute.value, query: queryParams });
			}
			this.selectedBadgeData = undefined;
			this.showJourneySideSheet = false;
			this.hideBottomGradient = false;
		},
		handleContinueJourneyClicked() {
			const { id, challengeName } = this.selectedBadgeData;

			let eventLabel = `${challengeName} Continue Journey Clicked`;
			if (this.allBadgesCompleted) {
				eventLabel = `${challengeName} See all of your impact stats`;
			}
			if (this.isSelectedJourneyComplete) {
				eventLabel = `${challengeName} See all`;
			}
			this.$kvTrackEvent(
				'portfolio',
				'click',
				eventLabel,
				challengeName,
			);
			if (this.allBadgesCompleted) {
				return this.$router.push('/portfolio/lending-stats');
			}
			if (this.isSelectedJourneyComplete) {
				return this.handleComponentClosed();
			}
			this.navigateToLoanFindingUrl(id);
		},

		handleBadgeJourneyLevelClicked(payload) {
			const { id, challengeName, tier: clickedTier } = payload;
			this.$kvTrackEvent(
				'portfolio',
				'click',
				this.state === STATE_EARNED
					? 'Already earned badge modal' : 'Earn a badge - within badge journey map modal',
				challengeName,
				clickedTier.level,
			);
			this.navigateToLoanFindingUrl(id);
		},
		getFormattedTransactions() {
			return this.transactionsTypes.map(trx => {
				const manifest = trx?.receipt?.manifest ?? null;
				const total = manifest?.totals?.itemTotal || 0;
				const newBalance = manifest?.totals?.kivaCreditRemaining;
				const loans = manifest?.items?.values?.filter(i => i?.basketItemType === 'loan_reservation');
				const kivaCards = manifest?.items?.values?.filter(i => i?.basketItemType === 'kiva_card');
				const donations = manifest?.items?.values?.filter(i => i?.basketItemType === 'donation');
				const formatItem = (count, singular) => {
					if (!count) return null;
					const plural = `${singular}s`;
					return `${count} ${count === 1 ? singular : plural}`;
				};
				const items = [
					formatItem(loans?.length, 'loan'),
					formatItem(kivaCards?.length, 'Kiva card'),
					formatItem(donations?.length, 'donation')
				].filter(Boolean);
				let cartItems = '';
				if (items.length === 1) {
					cartItems = `${items[0]}`;
				} else if (items.length === 2) {
					cartItems = items.join(' and ');
				} else if (items.length > 2) {
					cartItems = `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
				}
				return {
					id: Number(manifest?.id) ?? null,
					receipt: trx?.receipt?.manifest ?? null,
					isTransaction: true,
					date: manifest?.transactionTime,
					// eslint-disable-next-line max-len
					subject: `Your transaction was successfully completed! You contributed a total of $${total} and your new balance is $${newBalance}. This included ${cartItems}.`
				};
			});
		},
		formatRepaymentCards(repayments) {
			if (repayments.length === 0) return [];
			const livesToImpact = Math.floor(this.userBalance / IMPACT_THRESHOLD) + 1;

			if (repayments.length <= 5) {
				return repayments.map((trx, idx) => ({
					id: `repayment-${trx.effectiveTime}-${idx}`,
					isRepayment: true,
					isTransaction: true,
					status: 'repayment',
					date: trx.effectiveTime,
					// eslint-disable-next-line max-len
					body: `Success! ${trx.loan?.name || 'A borrower'} from ${trx.loan?.geocode?.country?.name || 'Unknown country'} repaid you $${trx.amount}! Your new balance is now $${this.userBalance}. Don't let it go unused - `,
					amount: trx.amount,
					loan: trx.loan,
					image: trx.loan?.image?.url || null,
					livesToImpact,
				}));
			}
			const totalAmount = repayments.reduce((sum, trx) => sum + Number(trx.amount), 0);
			const uniqueBorrowers = new Set(repayments.map(trx => trx.loan?.name).filter(Boolean));
			const uniqueCountries = new Set(repayments.map(trx => trx.loan?.geocode?.country?.name).filter(Boolean));
			const firstThreeImages = repayments.slice(0, 3).map(trx => ({
				hash: trx.loan?.image?.hash,
				alt: trx.loan?.name || 'Borrower',
				defaultImage: { width: 80, faceZoom: 50 },
				images: [
					{ width: 80, faceZoom: 50, viewSize: 1024 },
					{ width: 72, faceZoom: 50, viewSize: 734 },
					{ width: 64, faceZoom: 50 }
				]
			}));
			return [{
				id: `repayment-summary-${repayments[0]?.effectiveTime || Date.now()}`,
				isRepayment: true,
				isTransaction: true,
				status: 'repayment-summary',
				date: repayments[0]?.effectiveTime || new Date().toISOString(),
				title: `${uniqueBorrowers.size} Borrowers`,
				// eslint-disable-next-line max-len
				body: `Success! ${uniqueBorrowers.size} people from ${uniqueCountries.size} countries repaid you $${totalAmount.toFixed(2)}! Your new balance is now $${this.userBalance}. Don't let it go unused - `,
				amount: totalAmount,
				loan: null,
				image: null,
				repaymentImages: firstThreeImages,
				livesToImpact,
			}];
		},
		fetchUserUpdates() {
			const limit = this.updatesLimit;
			const oneMonthBefore = new Date();
			oneMonthBefore.setMonth(oneMonthBefore.getMonth() - 1);
			const timestamp = oneMonthBefore.getTime();

			return this.apollo.query({
				query: userUpdatesQuery,
				variables: {
					limit,
					offset: 0, // Always fetch from the beginning
					trxLimit: limit,
					trxOffset: 0,
					since: timestamp,
				}
			})
				.then(result => {
					this.transactionsTypes = result.data?.recentCheckouts?.values
						?.filter(t => t?.receipt?.manifest);
					const formattedTransactions = this.getFormattedTransactions();
					const updates = (result.data?.my?.updates?.values ?? []).concat(formattedTransactions);

					this.realTotalUpdates = result.data?.my?.updates?.totalCount ?? 0;

					this.loanUpdates = updates;
				})
				.finally(() => {
					this.updatesLoading = false;
				})
				.catch(e => {
					logReadQueryError(e, 'MyKivaPage updatesQuery');
				});
		},
		async fetchRecommendedLoans() {
			const userId = parseInt(this.userInfo?.id, 10) || null;
			runRecommendationsQuery(this.apollo, {
				userId,
				origin: 'web:my_kiva_page',
				limit: 15
			}).then(async result => {
				// Show loans first, then enrich with AI pills so the grid doesn't block on the pills query.
				this.recommendedLoans = result?.loans ?? [];
				this.recommendedLoans = await withAiPills(this.apollo, this.recommendedLoans);
			}).catch(e => {
				logReadQueryError(e, 'MyKivaPage fetchRecommendedLoans');
			});
		},
		async fetchInitialUpdates() {
			this.displayedCount = 3;
			this.updatesLimit = 15;
			this.updatesOffset = 0;
			await this.fetchUserUpdates(this.updatesLimit);
		},
		async loadMoreUpdates() {
			this.isFirstLoad = false;
			this.displayedCount += 3;
		},
		updateJourney(journey) {
			this.selectedJourney = journey;
		},
		trackCategory({ success }) {
			if (success) this.$kvTrackEvent('loan-card', 'add-to-basket', 'recommended-my-kiva-page');
		},
		async fetchMoreWaysToHelpData() {
			try {
				const moreWaysResult = await this.apollo.query({
					query: contentfulEntriesQuery,
					variables: {
						contentType: 'carousel',
						contentKey: this.CONTENTFUL_MORE_WAYS_KEY,
					}
				});
				this.moreWaysToHelpSlides = getContentfulEntries(moreWaysResult.data)?.[0]?.fields?.slides ?? [];
			} catch (e) {
				logReadQueryError(e, 'MyKivaPage myKiva MoreWaysToHelpQuery');
			}
		},
		async fetchBlogCards() {
			const posts = await Promise.all(
				this.blogCategories.map(cat => this.getMostRecentBlogPost(cat))
			);
			this.blogCards = posts.map((post, idx) => (post ? {
				...post,
				category: post.category,
				categorySlug: this.blogCategories[idx]
			} : null)).filter(Boolean);
		},
		handleCloseSideSheet() {
			const queryParams = { ...this.$router.currentRoute?.value?.query };
			delete queryParams.loanId;
			const routerData = this.$router.resolve({ ...this.$router.currentRoute.value, query: queryParams });
			window.history.pushState({}, '', routerData?.fullPath);

			this.showBPSideSheet = false;
			this.handleSelectedLoan({ loanId: undefined });
		},
		showLoanDetails(payload, showNextSteps = false, isAnimated = true) {
			this.handleSelectedLoan({ loanId: payload?.id });
			this.showBPSideSheet = true;
			this.showNextSteps = showNextSteps;
			this.animatedSideSheet = isAnimated;
		},
		handleToolTipVisible(isVisible) {
			if (this.tooltipVisible && !isVisible) {
				this.tooltipVisible = isVisible;
			}
			if (isVisible) {
				this.$kvTrackEvent('portfolio', 'click', 'impact-progress-info');
			}
		},
		toggleTooltip() {
			this.tooltipVisible = !this.tooltipVisible;
		},
		// Called from mounted: the decision reads user preferences and writes one back,
		// so it must not run during server render.
		async openGoalRecapIfDue() {
			const goalInReview = await this.loadAutoOpenRecap({
				enabled: this.goalInReviewEnable,
				inProgressStartDate: this.goalInReviewInProgressStart,
			});
			if (!goalInReview) {
				return;
			}
			this.goalInReviewFeedbackSubmitted = this.hasSubmittedGoalFeedbackForYear(goalInReview.year);
			this.showGoalInReviewModal = true;
		},
		// The goal cards' persistent entry point. Viewing from here counts as seen, so the
		// auto-open pop-up does not follow on a later visit.
		async openGoalRecapFromCard(year) {
			// Tracked on the click itself, so presses that fail to open still show up.
			this.$kvTrackEvent('portfolio', 'click', 'view-goal-recap');
			if (!this.goalInReviewEnable) {
				return;
			}
			// First open reads fresh to catch feedback sent from another tab; a reopen reads the cache.
			const reopening = this.hasOpenedRecap(year);
			this.goalRecapRequestId += 1;
			const requestId = this.goalRecapRequestId;
			if (!reopening) {
				this.goalInReviewLoading = true;
				this.showGoalInReviewModal = true;
			}
			// A load that throws is handled like a recap with nothing to show.
			const [goalInReview] = await Promise.all([
				this.loadGoalInReview({ year }),
				this.loadGoalPreferences(reopening ? 'cache-first' : 'network-only'),
			]).catch(() => []);
			// The lender closed the recap, or asked for another year, while this one loaded.
			if (requestId !== this.goalRecapRequestId || (!reopening && !this.showGoalInReviewModal)) {
				return;
			}
			if (!goalInReview?.isEligible) {
				this.closeGoalInReviewModal();
				this.$showTipMsg('We couldn\'t load your goal recap. Please try again.', 'error');
				return;
			}
			this.goalInReviewFeedbackSubmitted = this.hasSubmittedGoalFeedbackForYear(goalInReview.year);
			this.markRecapViewed(goalInReview.year);
			this.goalInReviewLoading = false;
			this.showGoalInReviewModal = true;
		},
		async handleGoToDeepLink(sectionId) {
			if (sectionId === GOAL_RECAP_DEEP_LINK) {
				if (!this.goalInReviewEnable) {
					return;
				}
				const recapYear = Number(this.$route?.query?.recapYear) || null;
				// MyKivaPage prefetches the recap for this link.
				const recapOptions = recapYear ? { year: recapYear } : {};
				let goalInReview = await this.loadGoalInReview({ ...recapOptions, fetchPolicy: 'cache-first' });
				if (!goalInReview?.isEligible) {
					// The server can render this page without the lender's data.
					await this.loadGoalPreferences('network-only');
					goalInReview = await this.loadGoalInReview(recapOptions);
				}
				if (goalInReview?.isEligible) {
					// Snapshot the "already submitted" flag at open time so the survey gate is
					// evaluated per modal load, not reactively mid-session.
					this.goalInReviewFeedbackSubmitted = this.hasSubmittedGoalFeedbackForYear(goalInReview.year);
					this.showGoalInReviewModal = true;
				}
				return;
			}

			const elementToScrollTo = document.querySelector(`#${sectionId}`);
			const topOfSectionToScrollTo = (elementToScrollTo?.offsetTop ?? 0) - 30;
			this.smoothScrollTo({ yPosition: topOfSectionToScrollTo, millisecondsToAnimate: 750 });
		},
		closeGoalInReviewModal() {
			this.showGoalInReviewModal = false;
			this.goalInReviewLoading = false;
		},
		async handleGoalInReviewFeedbackSubmitted() {
			await this.setGoalFeedbackSubmittedPreference(this.goalInReviewData?.year);
		},
		// "Finish my goal" routes to the goal category's loan-finding page, the same
		// destination as the goal cards' continue CTA (tracking fires in the modal).
		handleGoalInReviewFinishGoal() {
			const href = this.getFinishGoalHref(this.$router);
			if (href) {
				window.location.href = href;
			}
		},
		handleGoalInReviewSetGoal() {
			this.closeGoalInReviewModal();
			this.openGoalSettingModal();
		},
	},
	created() {
		if (this.sidesheetLoan?.id) {
			this.showLoanDetails({ id: Number(this.sidesheetLoan.id) }, true, false);
		}
	},
	mounted() {
		nextTick(() => {
			const sectionId = this.$route?.query?.goTo || '';
			if (sectionId) {
				this.handleGoToDeepLink(sectionId);
				return;
			}
			this.openGoalRecapIfDue();
		});

		this.$kvTrackEvent('portfolio', 'view', 'New My Kiva');
		fireHotJarEvent('my_kiva_viewed');
		this.fetchBlogCards();
		this.fetchRecommendedLoans();
		this.fetchMoreWaysToHelpData();
		this.loadInitialBasketItems();
	},
};
</script>

<style lang="postcss" scoped>
.page-container :deep(> div > div > *:not(#mykiva-journal-updates, #mykiva-achievements, #mykiva-borrower-carousel)) {
	@apply tw-p-2 tw--m-2;
}

.page-container :deep(> div > div > *:not(#mykiva-fundraisers)), #mykiva-journal-updates :deep(> section) {
	@apply tw-overflow-visible lg:tw-overflow-hidden;
}

:deep(.kv-carousel) {
	@apply tw-overflow-visible;
}

/* This section opts out of the clipping above so its tooltip can escape, so it clips its own slides. */
:deep(#mykiva-fundraisers .kv-carousel) {
	@apply lg:tw-overflow-hidden;
}

:deep(.kv-carousel > div:first-child) {
	@apply tw-gap-2 lg:tw-gap-4;
}

:deep(#recommended-loans #customizedCarousel div:first-child div div div) {
	@apply !tw-rounded;
}

:deep(#recommended-loans #customizedCarousel div:first-child > div > div.loan-card-active-hover a picture) {
	@apply !tw-rounded-t;
}

:deep(#recommended-loans > div) {
	@apply !tw-px-0;
}

:deep(#recommended-loans > div > div) {
	@apply !tw-px-0;
}

#recommended-loans :deep(.kv-carousel) {
	@apply !tw-w-full;
}

:deep(.kv-carousel__controls) {
	@apply tw-hidden md:tw-flex;
}

:deep(.bp-sidesheet-wrapper > div) {
	width: 100% !important;
	min-height: 100vh;

	@media (width >= 768px) {
		width: 50% !important;
    }

	@media (width >= 1280px) {
		width: 600px !important;
    }
}

/* Ensure scroll position accounts for sticky header */
#mykiva-achievements {
	scroll-margin-top: 85px;

	@media (width >= 1024px) {
		scroll-margin-top: 116px;
	}
}
</style>
