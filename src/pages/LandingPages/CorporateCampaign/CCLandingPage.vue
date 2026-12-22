<template>
	<www-page-corporate
		:corporate-logo-url="corporateLogoUrl"
		:logo-height="logoHeight"
		:logo-classes="logoClasses"
		@show-basket="showBasket"
	>
		<div class="corporate-campaign-landing">
			<!-- TODO: Add promo code entry input, if no promo query params exist and  no promo is applied -->
			<campaign-status
				v-if="!hideStatusBar"
				class="corporate-campaign-landing__status tw-sticky tw-z-2"
				:active-credit-type="activeCreditType"
				:is-matching="isMatchingCampaign"
				:loading-promotion="loadingPromotion"
				:promo-error-message="promoErrorMessage"
				:promo-applied="promoApplied"
				:promo-amount="promoAmount"
				:promo-name="campaignPartnerName"
				:status-message-override="statusMessageOverride"
			/>

			<div v-if="!usesDynamicContentfulRendering">
				<!-- TODO: Alter CTA if Checkout is ready -->
				<campaign-hero
					v-if="hasCampaignHero"
					:hero-area-content="heroAreaContent"
					:page-setting-data="pageSettingData"
					@add-to-basket="handleAddToBasket"
					@jump-to-loans="jumpToLoans"
				/>

				<dynamic-hero-classic
					v-if="hasDynamicHeroClassic"
					:content="heroAreaContent"
					:page-setting-data="pageSettingData"
				/>
				<campaign-loan-wrapper
					ref="mlLoanDisplay"
					:component-props="campaignLoanWrapperProps"
				/>
				<template v-if="partnerAreaContent">
					<campaign-partner
						:partner-area-content="partnerAreaContent"
						:page-setting-data="pageSettingData"
					/>
					<hr>
				</template>

				<campaign-how-kiva-works
					v-if="hasOldCampaignHowKivaWorks"
					:is-matching-campaign="isMatchingCampaign"
				/>

				<centered-rich-text
					:content="centeredRichTextContent"
					v-if="hasKivaClassicHowKivaWorks"
				/>

				<rich-text-items-centered
					:content="richTextItemsCenteredContent"
					v-if="hasKivaClassicHowKivaWorks"
				/>
			</div>
			<!-- add wrappers for ml components with necessary props -->
			<div v-if="usesDynamicContentfulRendering && isClientReady">
				<div
					:key="content.key"
					v-for="({ component, content }) in contentGroups"
				>
					<component
						:name="content.key"
						:id="content.key"
						:is="component"
						:ref="content.type"
						:content="content"
						data-section-type="contentful-section"
						:component-props="campaignLoanWrapperProps"
					/>
				</div>
			</div>

			<campaign-join-team-form
				v-if="showTeamForm"
				:campaign-name="campaignPartnerName"
				:team-id="teamId"
				:promo-id="promoFundId"
				@team-process-complete="handleTeamJoinProcess"
			/>

			<campaign-verification-form
				v-if="showVerification"
				:form-id="String(externalFormId)"
				:ma-id="String(managedAccountId)"
				:pf-id="String(promoFundId)"
				:user-id="String(myId)"
				@verification-complete="verificationComplete"
				@campaign-verification-opt-out="handleVerificationOptOut"
			/>

			<!-- Warn about removing promo credit -->
			<verify-remove-promo-credit
				:visible="showVerifyRemovePromoCredit"
				:applied-promo-total="promoAmount"
				:promo-fund-display-name="campaignPartnerName"
				:active-credit-type="activeCreditType"
				@credit-removed="handleCreditRemoved"
				@promo-opt-out-lightbox-closed="handleCancelPromoOptOut"
			/>

			<kv-lightbox
				class="loan-details-lightbox"
				:visible="loanDetailsVisible"
				:no-padding-top="true"
				:no-padding-bottom="true"
				:no-padding-sides="true"
				@lightbox-closed="loanDetailsVisible = false"
				style="z-index: 1199 !important;"
			>
				<!-- taken from CategoryRowHOver -->
				<loan-card-controller
					v-if="detailedLoan"
					class="campaign-loan-details"
					loan-card-type="DetailedLoanCard"
					:loan="detailedLoan"
					:items-in-basket="itemsInBasket"
					:enable-tracking="true"
					:disable-redirects="true"
					:is-visitor="isVisitor"
					@add-to-basket="handleAddToBasket"
				/>
			</kv-lightbox>

			<kv-lightbox
				v-if="checkoutVisible"
				:prevent-close="preventLightboxClose"
				:visible="checkoutVisible"
				@lightbox-closed="checkoutLightboxClosed"
				title="You're almost there!"
				style="z-index: 1199 !important;"
			>
				<campaign-status
					v-if="!hideStatusBar && activeCreditType === 'lending_reward'"
					class="corporate-campaign-landing__status--incontext collapse"
					:active-credit-type="activeCreditType"
					:in-context="true"
					:is-matching="isMatchingCampaign"
					:loading-promotion="loadingPromotion"
					:promo-error-message="promoErrorMessage"
					:promo-applied="promoApplied"
					:promo-amount="promoAmount"
					:promo-name="campaignPartnerName"
					:status-message-override="statusMessageOverride"
				/>
				<in-context-checkout
					class="campaign-checkout"
					:is-logged-in="!isVisitor"
					:loans="basketLoans"
					:disable-redirects="true"
					:donations="donations"
					:kiva-cards="kivaCards"
					:teams="myTeams"
					:totals="basketTotals"
					:show-donation="isMatchingCampaign || lendingRewardOffered"
					:auto-redirect-to-thanks="false"
					:promo-fund="promoFund"
					:promo-name="campaignPartnerName"
					:lca-loan-price="lcaLoanPrice"
					custom-checkout-button-text="Checkout"
					:promo-fund-id="String(promoFundId)"
					:managed-account-id="String(managedAccountId)"
					:promo-guest-checkout-enabled="promoGuestCheckoutEnabled"
					:totals-refresh-failed="totalsRefreshFailed"
					@credit-removed="handleCreditRemoved"
					@transaction-complete="transactionComplete"
					@refreshtotals="refreshTotals"
					@jump-to-loans="jumpToLoans"
					ref="inContextCheckoutRef"
				/>
			</kv-lightbox>

			<kv-lightbox
				v-if="showThanks"
				class="campaign-thanks"
				:prevent-close="preventLightboxClose"
				:visible="showThanks"
				@lightbox-closed="thanksLightboxClosed"
				style="z-index: 1199 !important;"
			>
				<campaign-logo-group
					class="campaign-thanks__logos"
					:corporate-logo-url="corporateLogoUrl"
				/>
				<campaign-status
					v-if="!hideStatusBar && hasFreeCredits && campaignPartnerName"
					class="corporate-campaign-landing__status--incontext collapse"
					:active-credit-type="activeCreditType"
					:in-context="true"
					:is-matching="isMatchingCampaign"
					:loading-promotion="loadingPromotion"
					:promo-error-message="promoErrorMessage"
					:promo-applied="promoApplied"
					:promo-amount="promoAmount"
					:promo-name="campaignPartnerName"
					:status-message-override="statusMessageOverride"
				/>
				<campaign-thanks
					v-if="transactionId"
					:transaction-id="transactionId"
					:partner-content="partnerThanksContent"
					:promo-guest-checkout-enabled="promoGuestCheckoutEnabled"
				/>
			</kv-lightbox>
		</div>
	</www-page-corporate>
</template>

<script>
import { gql } from 'graphql-tag';
import numeral from 'numeral';
import { defineAsyncComponent } from 'vue';
import { indexIn } from '#src/util/comparators';
import logFormatter from '#src/util/logFormatter';
import { getContentfulEntries, processPageContent, processPageContentFlat } from '#src/util/contentfulUtils';
import { validateQueryParams, getPromoFromBasket } from '#src/util/campaignUtils';
import LoanSearchFilters, { getSearchableFilters } from '#src/api/fixtures/LoanSearchFilters';
import syncDate from '#src/util/syncDate';
import trackTransactionEvent from '#src/util/trackTransactionEvent';
import checkoutUtils from '#src/plugins/checkout-utils-mixin';
import emitter from '#src/plugins/event-emitter';
import updateLoanReservationTeam from '#src/graphql/mutation/updateLoanReservationTeam.graphql';
import CampaignHowKivaWorks from '#src/components/CorporateCampaign/CampaignHowKivaWorks';
import CampaignJoinTeamForm from '#src/components/CorporateCampaign/CampaignJoinTeamForm';
import CampaignStatus from '#src/components/CorporateCampaign/CampaignStatus';
import CampaignVerificationForm from '#src/components/CorporateCampaign/CampaignVerificationForm';
import InContextCheckout from '#src/components/Checkout/InContext/InContextCheckout';
import KvLightbox from '#src/components/Kv/KvLightbox';
import KvLoadingOverlay from '#src/components/Kv/KvLoadingOverlay';
import LoanCardController from '#src/components/LoanCards/LoanCardController';
import WwwPageCorporate from '#src/components/WwwFrame/WwwPageCorporate';
import VerifyRemovePromoCredit from '#src/components/Checkout/VerifyRemovePromoCredit';
import { preFetchAll } from '#src/util/apolloPreFetch';
import { createNewBasket, setLendAmount } from '#src/util/basketUtils';
import { trackFBAddToCart, FB_CONTENT_CATEGORY_LOAN } from '@kiva/kv-analytics';

// Content Group Types
const CampaignHero = defineAsyncComponent(() => import('#src/components/CorporateCampaign/CampaignHero'));
const CampaignLogoGroup = defineAsyncComponent(() => import('#src/components/CorporateCampaign/CampaignLogoGroup'));
const CampaignPartner = defineAsyncComponent(() => import('#src/components/CorporateCampaign/CampaignPartner'));
const CampaignThanks = defineAsyncComponent(() => import('#src/components/CorporateCampaign/CampaignThanks'));
const CampaignLoanWrapper = defineAsyncComponent(() => import('#src/components/Contentful/CampaignLoanWrapper'));

const CardRow = defineAsyncComponent(() => import('#src/components/Contentful/CardRow'));
const CenteredRichText = defineAsyncComponent(() => import('#src/components/Contentful/CenteredRichText'));
const DynamicHeroClassic = defineAsyncComponent(() => import('#src/components/Contentful/DynamicHeroClassic'));
const HeroWithCarousel = defineAsyncComponent(() => import('#src/components/Contentful/HeroWithCarousel'));
const LoansByCategoryCarousel = defineAsyncComponent(() => import(
	'#src/components/Contentful/LoansByCategoryCarousel'
));
const FrequentlyAskedQuestions = defineAsyncComponent(() => import(
	'#src/components/Contentful/FrequentlyAskedQuestions'
));
const RichTextItemsCentered = defineAsyncComponent(() => import('#src/components/Contentful/RichTextItemsCentered'));
const MediaItemsCentered = defineAsyncComponent(() => import('#src/components/Contentful/MediaItemsCentered'));
const StoryCardCarousel = defineAsyncComponent(() => import('#src/components/Contentful/StoryCardCarousel'));

const pageQuery = gql`query pageContent($basketId: String!, $contentKey: String) {
	contentful {
		searchEntries(contentType: "page", contentKey: $contentKey) {
			total
			skip
			limit
			items {
				entryId
				entry
			}
		}
	}
	shop(basketId: $basketId) {
		id
		basket {
			id
			hasFreeCredits
			items {
				totalCount
				values {
					id
					basketItemType
				}
			}
			credits {
				values {
					id
					applied
					available
					creditType
					promoFund {
						id
					}
				}
			}
		}
		lendingRewardOffered
	}
	my {
		id
		userAccount {
			id
		}
	}
}`;

// Query to gather credits and promo id from latest basket state
const basketItemsQuery = gql`query basketItemsQuery(
	$basketId: String!,
) {
	shop(basketId: $basketId) {
		id
		lendingRewardOffered
		nonTrivialItemCount
		basket {
			id
			hasFreeCredits
			items {
				totalCount
				values {
					basketItemType
					creditsUsed {
						amount
						applied
						available
						creditType
						id
						promoFund {
							id
							displayName
							displayDescription
						}
					}
					id
					price
					... on LoanReservation {
						expiryTime
						isEndingSoon
						donateRepayments
						loan {
							id
							name
							use
							status
							matchingText
							loanAmount
							plannedExpirationDate
							sector {
								id
								name
							}
							activity {
								id
								name
							}
							geocode {
								country {
									id
									name
									isoCode
								}
							}
							loanFundraisingInfo {
								id
								isExpiringSoon
								fundedAmount
								reservedAmount
							}
							image {
								id
								url: url (presetSize: loan_thumbnail)
								url_2x: url (presetSize: loan_thumbnail_retina)
							}
							... on LoanDirect {
								sponsor_name: trusteeName
							}
							... on LoanPartner {
								sponsor_name: partnerName
							}
						}
						team {
							id
							name
						}
					}
					... on Donation {
						isTip
						isUserEdited
					}
					... on KivaCard {
						id
						price
						idsInGroup
						quantity
						individualPrice
						kivaCardObject {
							deliveryType
							recipient {
								name
								email
								scheduledDeliveryDate
							}
							mailingInfo {
								firstName
								lastName
								address
								city
								state
								zip
							}
						}
					}
				}
			}
			credits {
				values {
					id
					applied
					available
					creditType
					promoFund {
						id
						displayName
						displayDescription
					}
				}
			}
			totals {
				bonusAppliedTotal
				bonusAvailableTotal
				creditAmountNeeded
				creditAppliedTotal
				creditAvailableTotal
				donationTotal
				itemTotal
				freeTrialAppliedTotal
				freeTrialAvailableTotal
				kivaCardTotal
				kivaCreditAvailableTotal
				kivaCreditAppliedTotal
				kivaCreditRemaining
				kivaCreditToReapply
				loanReservationTotal
				redemptionCodeAppliedTotal
				redemptionCodeAvailableTotal
				universalCodeAppliedTotal
				universalCodeAvailableTotal
			}
		}
	}
}`;

// Query to gather user Teams
const myTeamsQuery = gql`query myTeamsQuery {
	my {
		id
		lender {
			id
			teams(limit: 100) {
				values {
					id
					name
				}
			}
		}
	}
}`;

// Return a component importer function based on content group type from Contentful
const getComponentFromType = type => {
	switch (type) {
		case 'mlCampaignHero':
			return CampaignHero;
		case 'mlLoanDisplay':
			return CampaignLoanWrapper;
		case 'frequentlyAskedQuestions':
			return FrequentlyAskedQuestions;
		case 'cardRow':
			return CardRow;
		case 'centeredRichText':
			return CenteredRichText;
		case 'dynamicHeroClassic':
			return DynamicHeroClassic;
		case 'heroWithCarousel':
			return HeroWithCarousel;
		case 'loansByCategoryCarousel':
			return LoansByCategoryCarousel;
		case 'richTextItemsCentered':
			return RichTextItemsCentered;
		case 'mediaItemsCentered':
			return MediaItemsCentered;
		case 'storyCardCarousel':
			return StoryCardCarousel;
		default:
			return null;
	}
};

// Return array of Content Group objects with component importer functions and content
const getContentGroups = pageData => {
	// Using contentGroups from page.pageLayout
	const groups = pageData?.page?.pageLayout?.contentGroups ?? [];

	return groups.map(group => ({
		component: getComponentFromType(group.type),
		content: group,
	})).filter(group => typeof group.component === 'object' && group.component !== null);
};

const CORPORATE_CAMPAIGN_PAGE_TYPE = 'corporate-campaign';

// Get the Contentful Page data from the data of an Apollo query result
const getPageData = data => {
	const pageEntry = getContentfulEntries(data)?.[0] ?? null;
	// The route resolves any page key, so without this a landing page would render as a campaign
	if (pageEntry?.fields?.pageType !== CORPORATE_CAMPAIGN_PAGE_TYPE) {
		return { error: 'Contentful entry not found' };
	}
	return processPageContent(pageEntry);
};

export default {
	name: 'CCLandingPage',
	inject: ['apollo', 'cookieStore', 'kvAuth0'],
	components: {
		CampaignHero,
		CampaignHowKivaWorks,
		CampaignJoinTeamForm,
		CampaignLogoGroup,
		CampaignPartner,
		CampaignStatus,
		CampaignThanks,
		CampaignVerificationForm,
		DynamicHeroClassic,
		FrequentlyAskedQuestions,
		HeroWithCarousel,
		InContextCheckout,
		KvLightbox,
		KvLoadingOverlay,
		LoanCardController,
		MediaItemsCentered,
		WwwPageCorporate,
		VerifyRemovePromoCredit,
		CardRow,
		CenteredRichText,
		RichTextItemsCentered,
		LoansByCategoryCarousel,
		CampaignLoanWrapper,
		StoryCardCarousel,
	},
	mixins: [
		checkoutUtils
	],
	props: {
		dynamicRoute: {
			type: String,
			default: ''
		},
		formComplete: {
			type: String,
			default: ''
		},
		lendingReward: {
			type: String,
			default: ''
		},
		promoCode: {
			type: String,
			default: ''
		},
		upc: {
			type: String,
			default: ''
		},
	},
	data() {
		return {
			isClientReady: false,
			rawPageData: null,
			pageData: null,
			hasFreeCredits: null,
			lendingRewardOffered: null,
			preventLightboxClose: false,
			promoApplied: null,
			promoErrorMessage: null,
			promoData: null,
			filters: null,
			lastActiveLogin: 0,
			myId: null,
			myTeams: [],
			activeLoginDuration: 3600,
			currentTime: Date.now(),
			currentTimeInterval: null,
			loadingPromotion: false,
			loans: [],
			basketTotals: {},
			basketLoans: [],
			initialBasketCredits: [],
			basketCredits: [],
			donations: [],
			kivaCards: [],
			totalCount: 0,
			itemsInBasket: [],
			isVisitor: true,
			offset: 0,
			pageQuery: { page: '1' },
			showLoans: false,
			checkoutVisible: false,
			showVerification: false,
			showTeamForm: false,
			showThanks: false,
			sortBy: 'popularity',
			teamJoinStatus: null,
			transactionId: null,
			activeLoanDisplay: 'rows',
			showLoanRows: true,
			loanDetailsVisible: false,
			detailedLoan: null,
			useMatcherAccountIds: true,
			initialFilters: {},
			verificationSumbitted: false,
			loadingPage: false,
			showLoanDisplayToggle: true,
			showVerifyRemovePromoCredit: false,
			contentGroups: [],
			pageFrame: WwwPageCorporate,
			availableLoans: [],
			leftoverCreditAllocationLoanId: null,
			scrollToLoans: false,
			basketUpdating: false,
			basketBalancing: false,
			totalsRefreshFailed: false,
			lcaLoanPrice: 0
		};
	},
	head() {
		return {
			title: `${this.pageTitle}`,
			meta: [
				{
					vmid: 'description',
					name: 'description',
					content: this.pageDescription,
				}
			],
		};
	},
	apollo: {
		async preFetch(config, client, args) {
			return client.query({
				query: pageQuery,
				variables: {
					contentType: 'page',
					contentKey: args?.route?.params?.dynamicRoute?.trim(),
				}
			}).then(async ({ data }) => {
				// Get Contentful page data
				const pageData = getPageData(data);

				if (pageData.error) {
					// Only import the error page if there is a contentful error
					return Promise.reject({
						path: '/error',
						query: {
							error: pageData?.error,
							error_description: 'We could not find that page, please check the url and try again.',
						},
					});
				}
				// Get components for content groups
				const contentGroups = await getContentGroups(pageData);
				// Start importing all components
				return Promise.all([
					...contentGroups.map(g => g.component),
				]);
			}).then(async resolvedImports => {
				// Call preFetch for page frame and content group components
				const components = resolvedImports.map(resolvedImport => resolvedImport);
				return preFetchAll(components, client, args);
			});
		},
		// TODO: Convert to prefetch function and check for page path before fetching all content
		// - Requires extended contentful graphql query options for include depth and query by addtional fields
		preFetchVariables({ route }) {
			return { contentType: 'page', contentKey: route?.params?.dynamicRoute };
		},
		variables() {
			return { contentType: 'page', contentKey: this.$route.params.dynamicRoute };
		},
	},
	created() {
		let data = {};

		data = this.apollo.readQuery({
			query: pageQuery,
			variables: {
				contentType: 'page',
				contentKey: this.$route.params.dynamicRoute?.trim(),
				basketId: this.cookieStore.get('kvbskt')
			}
		});
		this.rawPageData = data;
		const pageEntry = getContentfulEntries(data)?.[0] ?? null;
		this.pageData = pageEntry ? processPageContentFlat(pageEntry) : null;

		this.lendingRewardOffered = data?.shop?.lendingRewardOffered ?? false;
		this.hasFreeCredits = data?.shop?.basket?.hasFreeCredits ?? false;
		this.initialBasketCredits = data?.shop?.basket?.credits?.values ?? [];

		const basketItems = data?.shop?.basket?.items?.values ?? [];
		this.itemsInBasket = basketItems.length ? basketItems.map(item => item.id) : [];
		this.isVisitor = !data?.my?.userAccount?.id ?? true;

		const pageData = getPageData(data);
		this.contentGroups = getContentGroups(pageData);

		// extract query
		this.pageQuery = this.$route.query;
		// startup campaign status loader
		this.loadingPromotion = true;

		// show a loading screen if the page loads with an loan in the basket.
		// const basketItems = this.rawPageData?.shop?.basket?.items?.values ?? [];
		this.loadingPage = basketItems.some(item => item.__typename === 'LoanReservation'); // eslint-disable-line no-underscore-dangle, max-len

		// setup emitter watcher
		emitter.on('jumpToLoans', () => {
			this.jumpToLoans();
		});
	},
	async mounted() {
		this.isClientReady = typeof window !== 'undefined';

		// check for applied promo
		await this.verifyOrApplyPromotion();

		// check for loan display settings from contentful
		if (this.contentfulLoanDisplaySetting !== null) {
			// check for default, if 'grid' swap update loan display. (rows is deafult)
			if (this.contentfulLoanDisplaySetting.default === 'grid') {
				this.handleLoanDisplayType(false);
			}
			// check for loan display toggle override
			if (this.contentfulLoanDisplaySetting.hideToggle) {
				this.showLoanDisplayToggle = false;
			}
		}

		// Ensure browser clock is correct before using current time
		syncDate().then(() => {
			// update current time every second for reactivity
			this.currentTimeInterval = setInterval(() => {
				this.currentTime = Date.now();
			}, 1000);
		});

		this.setAuthStatus(this.kvAuth0?.user ?? {});
	},
	beforeUnmount() {
		clearInterval(this.currentTimeInterval);
	},
	watch: {
		initialFilters(next) {
			if (typeof next === 'object' && Object.keys(next).length > 0) {
				this.filters = next;
			}
			return false;
		},
		checkoutVisible(next) {
			if (next) {
				this.$kvTrackEvent(
					'ManagedLendingCampaign',
					'modal-show-in-context-checkout',
					this.isVisitor ? 'checkout-requires-login' : 'checkout-ready'
				);
			}
		},
		basketBalancing() {
			this.setCheckoutLoadingState();
		},
		basketUpdating() {
			this.setCheckoutLoadingState();
		}
	},
	computed: {
		campaignLoanWrapperProps() {
			return {
				filters: this.filters,
				initialFilters: this.initialFilters,
				excludedTags: this.excludedTags,
				initialSortBy: this.initialSortBy,
				activeLoanDisplay: this.activeLoanDisplay,
				showLoanDisplayToggle: this.showLoanDisplayToggle,
				totalCount: this.totalCount,
				handleUpdatedFilters: this.handleUpdatedFilters,
				handleUpdatedSortBy: this.handleUpdatedSortBy,
				handleLoanDisplayType: this.handleLoanDisplayType,
				handleResetLoanFilters: this.handleResetLoanFilters,
				showLoanRows: this.showLoanRows,
				isVisitor: this.isVisitor,
				itemsInBasket: this.itemsInBasket,
				promoOnlyQuery: this.promoOnlyQuery,
				showLoans: this.showLoans,
				sortBy: this.sortBy,
				handleAddToBasket: this.handleAddToBasket,
				setTotalCount: this.setTotalCount,
				showLoanDetails: this.showLoanDetails,
				checkoutVisible: this.checkoutVisible,
				showThanks: this.showThanks,
				handleUpdateAvailableLoans: this.handleUpdateAvailableLoans,
				promoAmount: numeral(this.promoAmount).format('0.00'),
				upcCreditRemaining: numeral(this.upcCreditRemaining).format('0.00'),
				remainingCredit: this.remainingCredit,
				basketLoans: this.basketLoans,
				promoName: this.campaignPartnerName,
				removeLoanFromBasket: this.removeLoanFromBasket,
				showBasket: this.showBasket,
				isMatchingCampaign: this.isMatchingCampaign
			};
		},
		pageSettingData() {
			const settings = this.pageData?.page?.settings ?? [];
			const jsonDataArray = settings.map(setting => setting.dataObject || {});

			const allJsonData = jsonDataArray.reduce((accumulator, settingDataObject) => {
				return { ...accumulator, ...settingDataObject };
			}, {});
			// Make all external links on corporate pages open in a new tab by default
			// unless the setting is explicitly set to false in contentful
			if (allJsonData.enableBlankTargetLinks === undefined) {
				allJsonData.enableBlankTargetLinks = true;
			}
			return allJsonData;
		},
		pageTitle() {
			const layoutTitle = this.pageData?.page?.pageLayout?.pageTitle;
			const pageTitle = this.pageData?.page?.pageTitle ?? 'Loans that change lives';
			return layoutTitle || pageTitle;
		},
		pageDescription() {
			const layoutDescription = this.pageData?.page?.pageLayout?.pageDescription;
			const pageDescription = this.pageData?.page?.pageDescription ?? undefined;
			return layoutDescription || pageDescription;
		},
		heroAreaContent() {
			return this.pageData?.page?.contentGroups?.dynamicHeroClassic
				|| this.pageData?.page?.contentGroups?.mlCampaignHero;
		},
		hasCampaignHero() {
			return typeof this.pageData?.page?.contentGroups?.mlCampaignHero !== 'undefined';
		},
		hasCenteredRichText() {
			return typeof this.pageData?.page?.contentGroups?.centeredRichText !== 'undefined';
		},
		centeredRichTextContent() {
			return this.pageData?.page?.contentGroups?.centeredRichText;
		},
		hasRichTextItemsCentered() {
			return typeof this.pageData?.page?.contentGroups?.richTextItemsCentered !== 'undefined';
		},
		richTextItemsCenteredContent() {
			return this.pageData?.page?.contentGroups?.richTextItemsCentered;
		},
		hasKivaClassicHowKivaWorks() {
			return this.hasRichTextItemsCentered && this.hasCenteredRichText;
		},
		hasOldCampaignHowKivaWorks() {
			return !this.hasRichTextItemsCentered || !this.hasCenteredRichText;
		},
		hasDynamicHeroClassic() {
			return typeof this.pageData?.page?.contentGroups?.dynamicHeroClassic !== 'undefined';
		},
		partnerAreaContent() {
			return this.pageData?.page?.contentGroups?.mlCampaignPartnerCopy;
		},
		partnerThanksContent() {
			return this.pageData?.page?.contentGroups?.mlCampaignThanks;
		},
		promoAmount() {
			if (this.prioritizedTargetCampaignCredit) {
				const promoAmount = this.prioritizedTargetCampaignCredit?.available ?? '0';
				return promoAmount;
			}
			return '0';
		},
		prioritizedBasketCredits() {
			const basketCredits = this.basketCredits.length ? this.basketCredits : this.initialBasketCredits;
			if (!basketCredits.length) return basketCredits;
			// establish precedence for credit types
			const sortBy = ['universal_code', 'redemption_code', 'bonus_credit', 'kiva_credit'];
			// copy and sort the credits
			const creditsArrayCopy = basketCredits.map(credit => credit);
			creditsArrayCopy.sort(indexIn(sortBy, 'creditType'));
			// return the 1st credit for presentation
			return creditsArrayCopy;
		},
		prioritizedTargetCampaignCredit() {
			if (this.pageSettingData?.promoFundId) {
				const targetPromos = this.basketCredits.filter(credit => {
					return credit.promoFund?.id === this.pageSettingData?.promoFundId;
				});
				return targetPromos.length ? targetPromos[0] : null;
			}
			if (this.prioritizedBasketCredits.length) {
				return this.prioritizedBasketCredits[0];
			}
			return null;
		},
		initialSortBy() {
			return this.promoData?.managedAccount?.loanSearchCriteria?.sortBy ?? 'popularity';
		},
		excludedTags() {
			return this.pageSettingData?.excludedTags ?? []; // tags that we don't want to show in the filter lightbox
		},
		isMatchingCampaign() {
			return this.pageSettingData?.matcherAccountId !== undefined;
		},
		contentfulLoanDisplaySetting() {
			// this page's code defaults to showing a loan row carousel
			// { default: 'grid' ('rows' is default), hideToggle: true (false by default) }
			return this.pageSettingData?.loanDisplay ?? null;
		},
		contentfulPageId() {
			return this.promoData?.managedAccount?.pageid ?? null;
		},
		campaignPartnerName() {
			if (this.isMatchingCampaign) {
				return this.pageSettingData?.matchingAccountName ?? null;
			}
			const promoCampaignNameFallback = this.promoData?.promoFund?.displayName ?? null;
			return this.prioritizedTargetCampaignCredit?.promoFund?.displayName ?? promoCampaignNameFallback;
		},
		verificationRequired() {
			if (this.promoData?.managedAccount?.isEmployee
				&& this.promoData?.managedAccount?.formId
				// If promo guest checkout is enabled, we don't need formassembly verification
				// because the promo guest checkout workflow will take care of email verification.
				&& !this.promoGuestCheckoutEnabled) {
				return true;
			}
			return false;
		},
		usesDynamicContentfulRendering() {
			return this.pageSettingData?.dynamicRendering;
		},
		promoGuestCheckoutEnabled() {
			return this.pageSettingData?.guestCheckoutEnabled ?? false;
		},
		isEmployee() {
			return this.promoData?.managedAccount?.isEmployee ?? false;
		},
		externalFormId() {
			return this.promoData?.managedAccount?.formId ?? null;
		},
		managedAccountId() {
			return this.promoData?.managedAccount?.id ?? null;
		},
		promoFund() {
			return this.promoData?.promoFund ?? null;
		},
		promoFundId() {
			return this.promoData?.promoFund?.id ?? null;
		},
		promoOnlyQuery() {
			// Temporarily removing application of the is param due to odd/empty results from api
			// if (this.promoApplied && !this.isMatchingCampaign && !this.lendingRewardOffered) {
			// 	return { basketId: this.cookieStore.get('kvbskt') };
			// }
			return null;
		},
		teamId() {
			return this.promoData?.promoGroup?.teamId ?? null;
		},
		corporateLogoUrl() {
			return this.pageData?.page?.contentGroups?.mlCampaignLogo?.media?.[0]?.file?.url;
		},
		logoHeight() {
			return String(this.pageData?.page?.contentGroups?.mlCampaignLogo?.contents?.[0]?.dataObject?.logoHeight);
		},
		logoClasses() {
			return this.pageData?.page?.contentGroups?.mlCampaignLogo?.contents?.[0]?.dataObject?.logoClasses;
		},
		hideStatusBar() {
			return this.pageSettingData?.hideStatusBar ?? false;
		},
		statusMessageOverride() {
			return this.pageSettingData?.statusMessageOverride ?? null;
		},
		hasRedemptionCode() {
			return this.basketTotals?.redemptionCodeAppliedTotal !== '0.00';
		},
		hasUPCCode() {
			return this.basketTotals?.universalCodeAppliedTotal !== '0.00';
		},
		upcCreditRemaining() {
			return this.basketTotals.universalCodeAvailableTotal - this.basketTotals.itemTotal;
		},
		hasBonusCredit() {
			return this.basketTotals?.bonusAppliedTotal !== '0.00';
		},
		activeCreditType() {
			if (this.hasRedemptionCode) {
				return 'redemption_code';
			}
			if (this.hasUPCCode) {
				return 'universal_code';
			}
			if (this.hasBonusCredit) {
				return 'bonus_credit';
			}
			if (this.lendingRewardOffered) {
				return 'lending_reward';
			}
			return null;
		},
		remainingCredit() {
			let remainingCredit = 0;
			// determine promo type and remaining credit by subtracting applied from available
			if (this.basketTotals?.redemptionCodeAvailableTotal !== '0.00') {
				const redemptionCodeAvailableTotal = numeral(this.basketTotals?.redemptionCodeAvailableTotal ?? 0);
				const redemptionCodeAppliedTotal = numeral(this.basketTotals?.redemptionCodeAppliedTotal ?? 0);
				remainingCredit = redemptionCodeAvailableTotal.difference(redemptionCodeAppliedTotal.value());
			} else if (this.basketTotals?.universalCodeAvailableTotal !== '0.00') {
				const universalCodeAvailableTotal = numeral(this.basketTotals?.universalCodeAvailableTotal ?? 0);
				const universalCodeAppliedTotal = numeral(this.basketTotals?.universalCodeAppliedTotal ?? 0);
				remainingCredit = universalCodeAvailableTotal.difference(universalCodeAppliedTotal.value());
			} else if (this.basketTotals?.bonusAvailableTotal !== '0.00') {
				const bonusAvailableTotal = numeral(this.basketTotals?.bonusAvailableTotal ?? 0);
				const bonusAppliedTotal = numeral(this.basketTotals?.bonusAppliedTotal ?? 0);
				remainingCredit = bonusAvailableTotal.difference(bonusAppliedTotal.value());
			} else if (this.basketTotals?.creditAvailableTotal !== '0.00') {
				const creditAvailableTotal = numeral(this.basketTotals?.creditAvailableTotal ?? 0);
				const creditAppliedTotal = numeral(this.basketTotals?.creditAppliedTotal ?? 0);
				remainingCredit = creditAvailableTotal.difference(creditAppliedTotal.value());
			}
			return remainingCredit;
		},
	},
	methods: {
		async verifyOrApplyPromotion() {
			// Always apply a promo if activating query params exist
			const promoQueryKeys = ['upc', 'promoCode', 'lendingReward'];
			const targetParams = Object.keys(this.$route.query).filter(targetKey => {
				return promoQueryKeys.includes(targetKey);
			});
			if (targetParams.length) {
				// apply promo
				await this.applyPromotion();

			// handle previously applied promo
			// There may be some additional processing we can do on initialBasketCredits
			// to further optimize and skip the first step
			} else if (this.hasFreeCredits || this.lendingRewardOffered || this.isMatchingCampaign) {
				await this.getPromoInformationFromBasket();

			// handle no promo visit
			} else {
				this.promoApplied = false;
				this.loadingPromotion = false;
				// ensure updated basket state for promo-less visit
				await this.getPromoInformationFromBasket();
			}
		},
		async applyPromotion() {
			// establish promotion state
			const applyPromo = validateQueryParams(this.$route.query, this.apollo);
			// handle applied promo state
			await applyPromo.then(result => {
				// failed to apply promotion
				if (result.errors) {
					// This error might arise if the promo is already applied
					// Store the error message here and handle visibility in getPromoInformationFromBasket
					this.promoErrorMessage = result.errors[0].message;
					this.promoApplied = false;
				}

				// gather promo info
				this.getPromoInformationFromBasket();
			}).catch(error => {
				logFormatter(error, 'error');
				this.promoErrorMessage = error?.message ?? null;
				this.loadingPromotion = false;
				this.promoApplied = false;
			});
		},
		async getPromoInformationFromBasket() {
			const basketItems = this.apollo.query({
				fetchPolicy: 'no-cache',
				query: basketItemsQuery,
				variables: {
					basketId: this.cookieStore.get('kvbskt')
				}
			});

			// Handling for patched in basket credits
			// TODO Extract as utility to get promo id from basket credits
			await basketItems.then(({ data }) => {
				// console.log(data);
				// TODO: Handle success state (transition to checkout view, fallback to tipmsg)
				if (typeof data.shop === 'undefined') {
					console.error('missing shop basket');
					return false;
				}

				// Validate baseline promo + basket state (1 loan, 1 credit, 0 donation)
				const basketItemValues = data.shop?.basket?.items?.values ?? [];
				this.itemsInBasket = basketItemValues.length ? basketItemValues.map(item => item.id) : [];
				this.lendingRewardOffered = data.shop?.lendingRewardOffered ?? false;
				this.basketCredits = data.shop?.basket?.credits?.values || [];
				this.hasFreeCredits = data.shop?.basket?.hasFreeCredits ?? false;

				// Primary PromoCampaign Query
				// > Previously > Future usage will not require the promoFundId relying only on the basket id
				// > Currently > Providing the Promo Id can help differentiate between existing credits on the baskset
				// Override promoFundId if provided in contentful setting
				const targetPromoId = this.pageSettingData?.promoFundId
					?? (this.prioritizedTargetCampaignCredit?.promoFund?.id ?? null);
				return getPromoFromBasket(targetPromoId, this.apollo);
			}).then(response => {
				// eslint-disable-next-line max-len
				const isLendingReward = response.data?.shop?.promoCampaign?.managedAccount?.managementType === 'lending_reward';
				// Verify that applied promotion is for current page
				if (this.verifyPromoMatchesPageId(response.data?.shop?.promoCampaign?.managedAccount?.pageId)) {
					this.promoData = response.data?.shop?.promoCampaign;
					// if this promo credit is already applied and matches we can clear the error
					if (this.prioritizedTargetCampaignCredit?.promoFund?.id
						=== response.data?.shop?.promoCampaign?.promoFund?.id) {
						this.promoApplied = true;
						this.promoErrorMessage = null;
					}
					// handle lending reward presence
					if (isLendingReward && response.data?.shop?.promoCampaign?.promoFund?.id) {
						this.promoApplied = true;
						this.promoErrorMessage = null;
					}

					// Default matched state
					this.promoApplied = true;
				} else if (this.prioritizedTargetCampaignCredit?.promoFund?.id
					=== response.data?.shop?.promoCampaign?.promoFund?.id) {
					this.promoApplied = true;
					this.promoErrorMessage = null;
				} else if (this.isMatchingCampaign) {
					this.promoApplied = true;
				} else {
					// Handle response and any potential errors
					// > this reveals and prior error messages from the promo application
					this.promoApplied = false;
				}

				this.loadingPromotion = false;

				this.setInitialFilters();

				this.showLoans = true;

				this.setAuthStatus(this.kvAuth0?.user);

				this.updateBasketState();
			});
		},
		setInitialFilters() {
			// initialize filter object
			let filters = LoanSearchFilters();

			// fetch filters from promo if available
			const promoFilters = this.promoData?.managedAccount?.loanSearchCriteria?.filters ?? null;
			// update filters from promo if present and fetchting promo data is complete
			if (!this.loadingPromotion && promoFilters) {
				filters = promoFilters;
			}

			// initialize base filters with defaults
			const baseFilters = getSearchableFilters(filters);

			// check for matcherAccountId from Contentful
			let matcherAccounts = this.pageSettingData?.matcherAccountId ?? null;
			if (matcherAccounts && typeof matcherAccounts === 'number') {
				matcherAccounts = [matcherAccounts];
			}
			// apply matcherAccounts array if present
			if (this.useMatcherAccountIds && matcherAccounts && matcherAccounts.length) {
				baseFilters.matcherAccountId = matcherAccounts;
			}

			// set some always on filters
			baseFilters.status = 'fundraising';

			this.initialFilters = baseFilters;
		},
		handleAddToBasket(payload) {
			if (payload.eventSource === 'checkoutBtnClick') {
				this.loanDetailsVisible = false;
			} else {
				this.initializeBasketRefresh();
			}
		},
		handleCreditRemoved() {
			this.showVerification = false;
			this.$router.push(this.$route.path); // remove promo query param from url
			this.promoApplied = false;
			this.refreshTotals();
			this.verificationComplete();
		},
		refreshTotals() {
			this.initializeBasketRefresh();
		},
		setCheckoutLoadingState() {
			const loading = this.basketBalancing || this.basketUpdating;
			this.$refs.inContextCheckoutRef?.setUpdatingTotals(loading);
		},
		initializeBasketRefresh() {
			// TDOO: Consider extending loading state for basket updates
			// Query to update basket state
			this.updateBasketState();
		},
		updateBasketState() {
			this.totalsRefreshFailed = false;
			// Ensure basket state is loading
			if (this.$refs.inContextCheckoutRef) {
				this.basketUpdating = true;
			}

			// get our basket id
			const basketId = decodeURIComponent(this.cookieStore.get('kvbskt'));

			// update basket state
			const basketItems = this.apollo.query({
				query: basketItemsQuery,
				variables: {
					basketId
				},
				fetchPolicy: 'no-cache',
			});
			basketItems.then(({ data }) => {
				// Validate baseline promo + basket state (1 loan, 1 credit, 0 donation)
				this.validatePromoBasketState(data);
				const basketItemValues = data.shop?.basket?.items?.values ?? [];
				this.itemsInBasket = basketItemValues.length ? basketItemValues.map(item => item.id) : [];

				this.basketCredits = data.shop?.basket?.credits?.values ?? [];
				this.hasFreeCredits = data.shop?.basket?.hasFreeCredits ?? false;
				this.lendingRewardOffered = data.shop?.lendingRewardOffered ?? false;
			}).catch(errorResponse => {
				console.error(errorResponse);
				// The figures on screen may be stale: drop the overlay, keep payment blocked and offer a retry
				this.totalsRefreshFailed = true;
				this.basketUpdating = false;
			});
		},
		validatePromoBasketState(basketState) {
			// console.log(basketState);
			// TEMPORARY Simplified Validation
			this.basketTotals = basketState.shop?.basket?.totals ?? {};
			// Check number of items 1
			// check basket totals (credits available 25, credits applied 25, donation 0, balance due 0)
			const {
				creditAmountNeeded,
				creditAvailableTotal,
				creditAppliedTotal,
				donationTotal,
				itemTotal,
				loanReservationTotal
			} = this.basketTotals;

			let simpleCheckoutRestrictedMessage = '';

			// TODO: Log or notify for any of the following conditions
			if (numeral(donationTotal).value() > 0) {
				simpleCheckoutRestrictedMessage = 'There is a donation present on the basket.';
			}

			if (numeral(creditAmountNeeded).value() > 0) {
				simpleCheckoutRestrictedMessage = 'Additional credit or funds are needed to complete the transaction';
			}

			// TODO: Refine and document narrow in-context checkout conditions
			// TODO: Handle complex checkout scenarios
			if (numeral(creditAppliedTotal).value() !== numeral(loanReservationTotal).value()) {
				simpleCheckoutRestrictedMessage = 'Promo Credit applied does not match loan reservation total';
			}

			if (numeral(itemTotal).value() !== numeral(loanReservationTotal).value()) {
				simpleCheckoutRestrictedMessage = 'Item total does not match loan reservation total';
			}

			if (numeral(creditAvailableTotal).value() !== numeral(loanReservationTotal).value()) {
				simpleCheckoutRestrictedMessage = 'Credit available total does not match loan reservation total.';
			}

			const basketItems = basketState.shop?.basket?.items?.values ?? [];
			// insert some kind of tag to indicate that creditAllocationLoans should have a different message on them.

			// eslint-disable-next-line no-underscore-dangle
			this.basketLoans = basketItems.filter(item => item.__typename === 'LoanReservation');
			this.basketLoans.forEach(item => {
				if (item.id === this.leftoverCreditAllocationLoanId) {
					const prevLCALoanId = this.cookieStore.get('lcaid');
					if (this.leftoverCreditAllocationLoanId !== prevLCALoanId) {
						this.cookieStore.set('lcaid', this.leftoverCreditAllocationLoanId);
					}
				}
			});

			// eslint-disable-next-line no-underscore-dangle
			this.donations = basketItems.filter(item => item.__typename === 'Donation');
			// eslint-disable-next-line no-underscore-dangle
			this.kivaCards = basketItems.filter(item => item.__typename === 'KivaCard');

			// Temporary notice of failure condition that was hit
			// TODO: Create lightbox or other notice with action options for resolution
			if (simpleCheckoutRestrictedMessage && this.basketLoans.length) {
				console.log(simpleCheckoutRestrictedMessage);
				// this.$showTipMsg(simpleCheckoutRestrictedMessage, 'info');
			}

			this.validateBasket()
				.then(validationStatus => {
					if (validationStatus !== true) {
						console.error(validationStatus);
						// validation failed
						// this.showCheckoutError(validationStatus);
					}

					// Update user Auth state
					this.setAuthStatus(this.kvAuth0?.user ?? {});
					this.basketBalancing = true;
					this.basketUpdating = false;
					this.balanceLeftoverCredits();
				}).catch(errorResponse => {
					console.error(errorResponse);
					this.totalsRefreshFailed = true;
					this.basketUpdating = false;
				}).finally(() => {
					this.loadingPage = false;
					if (this.$route.hash === '#show-basket') {
						this.showBasket();
					}
				});
		},
		showBasket() {
			this.$router.push(this.adjustRouteHash('#show-basket')).catch(() => {});
			// check for verification form requirement
			if (
				!this.isVisitor
				&& this.verificationRequired
				&& this.externalFormId
				&& !this.verificationSumbitted
				&& this.basketLoans.length
			) {
				this.showVerification = true;
				this.checkoutVisible = false;
				this.$kvTrackEvent(
					'ManagedLendingCampaign',
					'modal-campaign-verification-initialized'
				);
			} else if (
				this.basketLoans.length
				&& !this.isVisitor
				&& this.teamId
				&& !this.teamJoinStatus
			) {
				// check for team join optionality
				this.showTeamForm = true;
				this.checkoutVisible = false;
				this.$kvTrackEvent(
					'ManagedLendingCampaign',
					'modal-team-join-initialized'
				);
			} else {
				this.checkoutVisible = true;
			}
		},
		amountLeftOnLoan(loan) {
			const loanFundraisingInfo = loan?.loanFundraisingInfo ?? { fundedAmount: 0, reservedAmount: 0 };
			const { fundedAmount, reservedAmount } = loanFundraisingInfo;
			return numeral(loan.loanAmount).subtract(fundedAmount).subtract(reservedAmount).value();
		},
		allocateLeftoverCredits(payload) {
			const newPayload = payload;
			let loanIdx = newPayload.loanIdx ? newPayload.loanIdx : 0;
			// Allocate leftover credits to a loan that isn't already in the basket
			// and make sure it needs at least the leftover amount we want to allocate
			while (
				this.itemsInBasket.indexOf(this.availableLoans.values[loanIdx].id) > -1
				|| newPayload.lendAmount > this.amountLeftOnLoan(this.availableLoans.values[loanIdx])
			) {
				loanIdx += 1;
				if (loanIdx === this.availableLoans.length - 1) {
					break;
				}
			}
			const loanId = this.availableLoans.values[loanIdx].id;
			setLendAmount({
				amount: newPayload.lendAmount,
				apollo: this.apollo,
				loanId
			}).then(() => {
				this.handleAddToBasket({ loanId, success: true });
				// Track facebook add to basket — leftover credit put a new loan in the basket
				trackFBAddToCart(FB_CONTENT_CATEGORY_LOAN, newPayload.lendAmount);
				this.leftoverCreditAllocationLoanId = loanId;
				this.basketBalancing = false;
			}).catch(e => {
				logFormatter(`Failed to add loan with id ${loanId} to basket`, 'error');
				let msg = 'There was a problem adding the loan to your basket';
				switch (e[0].extensions.code) {
					case 'reached_anonymous_basket_limit':
						msg = e[0].message;
						this.$showTipMsg(msg, 'error');
						break;
					case 'no_shares_added_regular_xb' || 'not_all_shared_added':
						msg = e[0].message;
						loanIdx += 1;
						newPayload.loanIdx = loanIdx;
						this.allocateLeftoverCredits(newPayload);
						break;
					default:
						this.$showTipMsg(msg, 'error');
				}
				this.basketBalancing = false;
			});
		},
		updateBasketItem(payload) {
			const { loanId } = payload;
			setLendAmount({
				amount: payload.lendAmount,
				apollo: this.apollo,
				loanId: payload.loanId,
			}).then(() => {
				this.updateBasketState();
				if (payload.lendAmount === Number(0)) {
					this.completeRemoveLeftoverCreditAllocationBasketItem();
				} else {
					this.handleAddToBasket({ loanId, success: true });
					this.leftoverCreditAllocationLoanId = loanId;
				}
				this.basketBalancing = false;
			}).catch(e => {
				let notAllSharesAdded = false;
				logFormatter(
					`Failed to update loan price to $${payload.lendAmount} for loan with id ${loanId}`,
					'error'
				);
				let msg = 'There was a problem updating a loan in your basket';
				switch (e[0].extensions.code) {
					case 'reached_anonymous_basket_limit':
						msg = e[0].message;
						this.$showTipMsg(msg, 'error');
						break;
					case 'no_shares_added_regular_xb':
						msg = e[0].message;
						break;
					case 'not_all_shared_added':
						notAllSharesAdded = true;
						msg = e[0].message;
						break;
					default:
						this.$showTipMsg(msg, 'error');
				}
				// for not all shares added, the loan amount is updated but not reported to the client
				// - we need to refresh the page to get back into updated state
				if (typeof window !== 'undefined' && notAllSharesAdded) {
					window.setTimeout(window.location.reload(), 8000);
				}
				this.basketBalancing = false;
			});
		},
		completeRemoveLeftoverCreditAllocationBasketItem() {
			this.$closeTipMsg();
			this.trackLeftoverCreditAllocationItemRemoved();
			this.refreshTotals();
			this.updateBasketState();
			this.basketBalancing = false;
		},
		trackLeftoverCreditAllocationItemRemoved() {
			const category = 'basket';
			let action = 'Update Loan Amount';
			let label = 'Loan Removed';
			if (this.type === 'kivaCard') {
				action = 'Update Kiva Card Amount';
				label = 'Kiva Card Removed';
			}

			this.$kvTrackEvent(
				category,
				action,
				label
			);
		},
		async balanceLeftoverCredits() {
			this.basketBalancing = true;
			const LCALoanId = this.cookieStore.get('lcaid');
			// Check if there is already a loan id that has unspent credit allocated to it
			if (LCALoanId) {
				// Try getting that loan from the basket
				const basketLCALoan = this.basketLoans.find(loan => String(loan?.id) === LCALoanId);
				if (basketLCALoan?.price) {
					// If there's a delta between total checkout price and credit available
					let lcaLoanPrice = parseFloat(basketLCALoan.price) + parseFloat(this.upcCreditRemaining);
					if (this.upcCreditRemaining !== 0) {
						if (lcaLoanPrice < 0) {
							lcaLoanPrice = 0;
						}
						// Set the LCA loan price that balances the delta
						this.updateBasketItem({
							loanId: Number(LCALoanId),
							lendAmount: lcaLoanPrice
						});
						if (this.lcaLoanPrice === 0) {
							this.cookieStore.remove('lcaid');
						}
					}
					this.lcaLoanPrice = Number(lcaLoanPrice);
				} else {
					this.cookieStore.remove('lcaid');
				}
				this.basketBalancing = false;
			} else if (this.upcCreditRemaining > 0 && this.checkoutVisible) {
				// If there's no existing loan that we've allocated the unspent credit to
				// Then get a loan from the carousel and add it to the basket,
				// and apply the unspent credits to that loan.
				this.allocateLeftoverCredits({
					lendAmount: this.upcCreditRemaining
				});
			} else {
				this.basketBalancing = false;
			}
		},
		async checkoutLightboxClosed() {
			this.checkoutVisible = false;
			// gaurd against navigation reset if hash is already empty
			if (this.$router?.hash !== '') {
				await this.$router.push(this.adjustRouteHash('')).catch(() => {});
			}
			this.handleScrollPosition();
		},
		getLoanSectionRef() {
			const refs = this.$refs;
			return refs?.mlLoanDisplay?.$refs || refs?.mlLoanDisplay?.[0]?.$refs;
		},
		handleScrollPosition(y) {
			if (this.scrollToLoans) {
				// Fetch Current Refs using method above and Navigate using the result
				this.getLoanSectionRef()?.campaignLoanSection?.scrollIntoView({ behavior: 'smooth' });
			} else if (typeof y !== 'undefined') {
				window.scrollTo(0, y);
			}
		},
		transactionComplete(payload) {
			this.transactionId = payload.transactionId;
			this.showThanks = true;
			this.checkoutLightboxClosed();
			trackTransactionEvent(payload.transactionId, this.apollo, this.cookieStore);
			// establish a new basket
			createNewBasket({
				apollo: this.apollo,
				cookieStore: this.cookieStore,
			}).then(newBasketId => {
				if (newBasketId) {
					this.getPromoInformationFromBasket();
				}
			});
		},
		thanksLightboxClosed() {
			// Consdier closing the lightbox
			// this.showThanks = false;
			// refresh the page
			// TODO: Revisit approaches to reset basket cookie and refetch queries
			window.location = window.location.origin + window.location.pathname;
		},
		// toggle visible loan types
		handleLoanDisplayType(state) {
			// toggle off loan visibility prop passed down to loan displays
			this.showLoans = false;
			// set new loan display type
			this.showLoanRows = state;
			// udpate loan display
			this.activeLoanDisplay = state ? 'rows' : 'grid';
			// pause a moment to let the above affects play out
			this.$nextTick(() => {
				// re-enable visibility of loans, activates loan fetch within loan display
				this.showLoans = true;
			});
		},

		handleTeamJoinProcess(payload) {
			this.teamJoinStatus = payload.join;
			this.$kvTrackEvent(
				'ManagedLendingCampaign',
				'modal-join-team-process',
				`${this.teamJoinStatus} team`
			);
			this.fetchMyTeams();
		},
		fetchMyTeams() {
			this.apollo.query({
				fetchPolicy: 'network-only',
				query: myTeamsQuery
			}).then(({ data }) => {
				this.myTeams = data.my?.lender?.teams?.values ?? [];
				if (this.teamJoinStatus !== 'declined') {
					this.addTeamToLoans();
				}
			});
			this.showBasket();
		},
		addTeamToLoans() {
			if (this.basketLoans.length && this.teamId) {
				const loans = [];
				// TODO Collect these promises and refresh basket once complete
				this.basketLoans.forEach((loan, index) => {
					loans[index] = this.apollo.mutate({
						mutation: updateLoanReservationTeam,
						variables: {
							teamId: this.teamId,
							loanId: loan.id
						}
					});
				});
				Promise.all(loans).then(() => {
					this.updateBasketState();
				});
			}
		},

		verificationComplete() {
			this.verificationSumbitted = true;
			this.showBasket();
			let verificationEventLabel = 'Verification should have completed';
			if (!this.promoApplied) {
				verificationEventLabel = 'Verification may have failed or lender opted out';
			}
			this.$kvTrackEvent(
				'ManagedLendingCampaign',
				'modal-campaign-verification-complete',
				verificationEventLabel
			);
		},
		handleVerificationOptOut() {
			this.showVerification = false;
			this.showVerifyRemovePromoCredit = true;
		},
		handleCancelPromoOptOut() {
			this.showVerifyRemovePromoCredit = false;
			this.showBasket();
		},
		verifyPromoMatchesPageId(pageId) {
			const promoPageId = pageId || this.promoData?.managedAccount?.pageId;
			// Current page path is a co-branded space and should match applied promo page path
			return this.$route?.params?.dynamicRoute === promoPageId;
		},
		checkInitialFiltersAgainstAppliedFilters() {
			// check that initial filters match what is currently applied
			if (JSON.stringify(this.initialFilters) === JSON.stringify(this.filters)) {
				return true;
			}
			return false;
		},

		setAuthStatus(userState) {
			if (typeof userState !== 'undefined' && userState !== null) {
				this.lastActiveLogin = userState['https://www.kiva.org/last_login'] || 0;
				this.myId = userState['https://www.kiva.org/kiva_id'] || null;
			}
		},
		jumpToLoans() {
			this.scrollToLoans = true;
			this.checkoutLightboxClosed();
		},
		adjustRouteHash(hash) {
			const route = { ...this.$route };
			route.hash = hash;
			return route;
		},
		handleUpdatedFilters(payload) {
			this.filters = getSearchableFilters(payload);
		},
		handleResetLoanFilters() {
			this.filters = this.initialFilters;
		},
		handleUpdatedSortBy(sortBy) {
			if (sortBy && this.sortBy !== sortBy) {
				this.sortBy = sortBy;
			}
		},
		setTotalCount(payload) {
			this.totalCount = payload;

			// if this is a matching account and the original filters were used
			// we need to remove the matcherAccountId from the query to show loans
			if (payload === 0 && this.isMatchingCampaign && this.checkInitialFiltersAgainstAppliedFilters()) {
				this.useMatcherAccountIds = false;
				this.setInitialFilters();
			}
		},
		handleUpdateAvailableLoans(loans) {
			this.availableLoans = loans;
		},
		showLoanDetails(loan) {
			this.detailedLoan = loan;
			this.loanDetailsVisible = true;
		},
		removeLoanFromBasket(loanId) {
			this.updateBasketItem({
				loanId: Number(loanId),
				lendAmount: 0
			});
		},
	},
	beforeRouteUpdate(to, from, next) {
		this.refreshTotals();
		next();
	},
};
</script>

<style lang="scss" scoped>
@use '#src/assets/scss/settings' as *;

.corporate-campaign-landing {
	&__status--incontext {
		position: relative;
		top: auto;
		z-index: 2;
		height: auto;
		margin-bottom: 2rem;
	}
}

.loan-categories {
	margin-top: 2rem;

	& .row {
		max-width: 69.15rem;
	}
}

.campaign-checkout {
	margin-top: 1rem;

	@include breakpoint(large) {
		min-width: rem-calc(600);
	}
}

.campaign-thanks {
	&__logos {
		height: rem-calc(20);
		margin-bottom: 2rem;

		@include breakpoint(large) {
			height: rem-calc(28);
		}
	}
}

.loan-details-lightbox {
	:deep(.kv-lightbox__header) {
		button.kv-lightbox__close-btn {
			background: $white;
			border-radius: 1.25rem;
		}
	}
}

.campaign-loan-details {
	// Style overrides for the loan details lightbox content
	// Note, styles inside DetailedLoanCard.vue are not scoped
	border: 0;

	&.detailed-loan-card.row {
		max-width: 100%;
		border: 0;

		@include breakpoint(xlarge) {
			width: 58.75rem;
		}

		:deep(.full-details-link),
		:deep(.close-button-wrapper),
		:deep(.info-panel a),
		:deep(.borrower-info-body.loan-use a) {
			display: none;
		}

		:deep(.name-location-sector .name) {
			text-decoration: none;
			color: $body-font-color;
			cursor: text;
		}
	}

	.overview-column {
		margin-bottom: 1.5rem;
	}
}

#campaignLoanSection {
	// ensure we scroll past the sticky header
	scroll-margin-top: rem-calc(85);

	@include breakpoint(large) {
		scroll-margin-top: rem-calc(116);
	}
}

</style>
