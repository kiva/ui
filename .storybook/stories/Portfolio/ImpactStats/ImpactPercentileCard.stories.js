import ImpactPercentileCard from '#src/components/Portfolio/ImpactStats/ImpactPercentileCard';
import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import {
	lifetimePercentileResult,
	loanStatsByYearResult,
	percentilePerYearResult,
} from '../../../mock-data/impact-percentile-data-mock';

export default {
	title: 'Portfolio/ImpactStats/ImpactPercentileCard',
};

const failingQuery = () => ({
	subscribe: ({ next }) => {
		Promise.resolve().then(() => next({ errors: [{ message: 'Query failed' }] }));
		return { unsubscribe() {} };
	},
	setVariables() {},
});

const nothingLentStep = {
	percentile: 30, percentileNext25: 50, threshold: 25, nextPercentileThreshold: 30,
};

const story = ({
	amount = 1010,
	step = {
		percentile: 94, percentileNext25: 94, threshold: 900, nextPercentileThreshold: 1050,
	},
	lifetime = 80,
	loading = false,
	failing = false,
} = {}) => {
	const { apollo } = apolloStoryMixin({
		queryResults: {
			loanStatsByYear: loanStatsByYearResult(amount),
			impactLifetimePercentile: lifetimePercentileResult(lifetime),
			percentilePerYear: percentilePerYearResult(step),
		},
		loading,
	}).provide;
	const template = () => ({
		components: { ImpactPercentileCard },
		mixins: [cookieStoreStoryMixin()],
		provide: { apollo: failing ? { ...apollo, watchQuery: failingQuery } : apollo },
		template: `
			<div style="max-width: 363px;">
				<impact-percentile-card />
			</div>
		`,
	});
	return template.bind({});
};

const desktop = { viewport: { defaultViewport: 'largeBreakpoint' } };

export const Ranked = story();
Ranked.parameters = desktop;

export const TwentyFiveDollarStep = story({
	amount: 237,
	step: {
		percentile: 80, percentileNext25: 82, threshold: 225, nextPercentileThreshold: 245,
	},
	lifetime: 72,
});
TwentyFiveDollarStep.parameters = desktop;

export const NothingLentThisYear = story({ amount: 0, step: nothingLentStep, lifetime: 64 });
NothingLentThisYear.parameters = desktop;

export const NeverLent = story({ amount: 0, step: nothingLentStep, lifetime: 0 });
NeverLent.parameters = desktop;

export const TopPercentile = story({
	amount: 5000,
	step: {
		percentile: 99, percentileNext25: 99, threshold: 3100, nextPercentileThreshold: 3100,
	},
	lifetime: 99,
});
TopPercentile.parameters = desktop;

export const Loading = story({ loading: true });
Loading.parameters = desktop;

export const Error = story({ failing: true });
Error.parameters = desktop;
