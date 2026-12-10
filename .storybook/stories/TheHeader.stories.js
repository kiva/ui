import apolloStoryMixin from "../mixins/apollo-story-mixin";
import cookieStoreStoryMixin from "../mixins/cookie-store-story-mixin";
import kvAuth0StoryMixin from "../mixins/kv-auth0-story-mixin";

import TheHeader from "#src/components/WwwFrame/TheHeader";
import {
	headerMenuQueryResults,
	favoritesMenuData,
	savedSearchesMenuData,
} from "../mock-data/header-menu-data-mock";

const loggedIn = {
	my: {
		id: 1017469,
		userAccount: {
			id: 1017469,
			balance: "0.00",
		},
		lender: {
			image: {
				id: 726677,
				url:
					"https://www.kiva.org/img/s140/726677.webp",
			},
		},
		isBorrower: false,
		mostRecentBorrowedLoan: null,
		trustee: null,
	},
};

const itemInCart = {
	shop: {
		nonTrivialItemCount: 3,
	},
};

const loggedInUserItemInCart = {
	...itemInCart,
	...loggedIn,
};

const loggedInLargeCart = {
	...loggedIn,
	shop: {
		nonTrivialItemCount: 123,
	},
};

const imageGlob = import.meta.glob('/src/assets/images/logos/*.*', { eager: true });

const corporateProps = {
	corporate: true,
	corporateLogoUrl: Object.keys(imageGlob)[0],
};

export default {
	title: "WwwFrame/TheHeader",
	component: TheHeader,
	parameters: {
		layout: "fullscreen",
	},
};

const story = (headerData, { props = {}, privateData } = {}) => () => ({
	components: {
		TheHeader,
	},
	mixins: [
		apolloStoryMixin({ queryResult: { data: headerData }, queryResults: headerMenuQueryResults(privateData) }),
		cookieStoreStoryMixin(),
		kvAuth0StoryMixin,
	],
	setup() { return { props }; },
	template: `
		<the-header v-bind="props" />
	`,
});

export const Visitor = story({});

export const VisitorItemInCart = story(itemInCart);

export const LoggedIn = story(loggedIn);

export const LoggedInItemInCart = story(loggedInUserItemInCart);

export const LoggedInLargeCart = story(loggedInLargeCart);

export const LoggedInWithFavorites = story(loggedIn, { privateData: favoritesMenuData });

export const LoggedInWithSavedSearches = story(loggedIn, { privateData: savedSearchesMenuData });

export const CorporateVisitorItemInCart = story(itemInCart, { props: corporateProps });

export const CorporateLoggedIn = story(loggedIn, { props: corporateProps });

export const CorporateLoggedInItemInCart = story(loggedInUserItemInCart, { props: corporateProps });

// TODO: trustee
