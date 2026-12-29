import ImpactFirstLoanCard from '#src/components/Portfolio/ImpactStats/ImpactFirstLoanCard';
import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import { impactFirstLoan, impactFirstLoanResult } from '../../../mock-data/impact-first-loan-data-mock';

export default {
	title: 'Portfolio/ImpactStats/ImpactFirstLoanCard',
};

const failingQuery = () => ({
	subscribe: ({ next }) => {
		Promise.resolve().then(() => next({ errors: [{ message: 'Query failed' }] }));
		return { unsubscribe() {} };
	},
	setVariables() {},
});

const story = ({ loans = [impactFirstLoan()], loading = false, failing = false } = {}) => {
	const { apollo } = apolloStoryMixin({
		queryResults: { impactFirstLoan: impactFirstLoanResult(...loans) },
		loading,
	}).provide;
	const template = () => ({
		components: { ImpactFirstLoanCard },
		mixins: [cookieStoreStoryMixin()],
		provide: { apollo: failing ? { ...apollo, watchQuery: failingQuery } : apollo },
		data: () => ({ empty: false }),
		template: `
			<div style="max-width: 363px;">
				<p v-if="empty">The page hides this section.</p>
				<impact-first-loan-card v-else @empty="empty = true" />
			</div>
		`,
	});
	return template.bind({});
};

const desktop = { viewport: { defaultViewport: 'largeBreakpoint' } };

export const Populated = story();
Populated.parameters = desktop;

export const FirstLoanRefunded = story({
	loans: [
		impactFirstLoan({ id: 1000, name: 'Refunded', status: 'refunded' }),
		impactFirstLoan(),
	],
});
FirstLoanRefunded.parameters = desktop;

export const LongText = story({
	loans: [impactFirstLoan({
		name: 'Mujeres Emprendedoras De San Juan Group',
		use: 'to buy fabric, thread, buttons, zippers and a second sewing machine so that she can expand her textile stall in the central market, take on school uniform orders, and hire two neighbours for the busy season.',
		whySpecial: 'It reaches women in rural areas who have never had access to formal credit.',
		activity: { id: 2, name: 'Personal Housing Expenses' },
	})],
});
LongText.parameters = desktop;

export const MissingDetails = story({
	loans: [impactFirstLoan({ use: '', image: null, geocode: { city: null, country: null } })],
});
MissingDetails.parameters = desktop;

export const NoLoans = story({ loans: [] });
NoLoans.parameters = desktop;

export const Anonymized = story({ loans: [impactFirstLoan({ anonymizationLevel: 'full' })] });
Anonymized.parameters = desktop;

export const Loading = story({ loading: true });
Loading.parameters = desktop;

export const Error = story({ failing: true });
Error.parameters = desktop;
