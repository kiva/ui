import cookieStoreStoryMixin from '../mixins/cookie-store-story-mixin';
import apolloStoryMixin from '../mixins/apollo-story-mixin';
import kvAuth0StoryMixin from '../mixins/kv-auth0-story-mixin';

import {
	lightFooter,
	iwdFooterTheme,
	wrdFooterTheme,
	fifteenYearFooterTheme,
	blueFooter
} from '#src/util/siteThemes';

import WwwPage from '#src/components/WwwFrame/WwwPage';

const args = {
	grayBackground: false,
	footerTheme: null
};

export default {
	title: 'WwwFrame/WwwPage',
	component: WwwPage,
	args,
	argTypes: {
		footerTheme: {
			control: {
				type: 'select',
				options: {
					'none': null,
					'lightFooter': lightFooter,
					'iwdFooterTheme': iwdFooterTheme,
					'wrdFooterTheme': wrdFooterTheme,
					'fifteenYearFooterTheme': fifteenYearFooterTheme,
					'blueFooter': blueFooter,
				},
				selected: 'none'
			}
		},
	},
};

export const Default = (otherArgs, { argTypes }) => ({
	props: Object.keys(argTypes),
	components: {
		WwwPage
	},
	mixins: [apolloStoryMixin(), cookieStoreStoryMixin(), kvAuth0StoryMixin],
	setup() { return { ...args, ...otherArgs }; },
	template: `
		<www-page
			:gray-background="grayBackground"
			:footer-theme="footerTheme"
		>
			<div class="row" style="padding: 1.625rem 0;">
				<div class="small-12 columns"><h1>Lorem ipsum</h1></div>
			</div>
		</www-page>
	`,
});


export const GrayBackground = Default.bind({});
GrayBackground.args = {
	grayBackground: true,
};

export const Themed = Default.bind({});
Themed.args = {
	footerTheme: lightFooter
};

