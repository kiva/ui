import { KvPageContainer } from '@kiva/kv-components';
import { GOAL_STATUS } from '#src/composables/useGoalData';
import { ID_CLIMATE_ACTION, ID_WOMENS_EQUALITY } from '#src/composables/useBadgeData';
import { GOAL_DATE_COOKIE } from '#src/util/goalDate';
import ImpactGoalCard from '#src/components/Portfolio/ImpactStats/ImpactGoalCard';
import apolloStoryMixin from '../../../mixins/apollo-story-mixin';
import cookieStoreStoryMixin from '../../../mixins/cookie-store-story-mixin';
import {
	IMPACT_GOAL_DATE,
	IMPACT_GOAL_NEW_YEAR_DATE,
	impactGoal,
	impactGoalExperiment,
	impactGoalQueryResults,
} from '../../../mock-data/impact-goal-data-mock';

export default {
	title: 'Portfolio/ImpactStats/ImpactGoalCard',
	parameters: { viewport: { defaultViewport: 'largeBreakpoint' } },
};

const story = ({
	queryResults = impactGoalQueryResults(),
	loading = false,
	goalDate = IMPACT_GOAL_DATE,
} = {}) => {
	const template = () => ({
		components: { ImpactGoalCard, KvPageContainer },
		mixins: [
			apolloStoryMixin({ queryResults, fragmentResult: impactGoalExperiment, loading }),
			cookieStoreStoryMixin({ cookies: { [GOAL_DATE_COOKIE]: goalDate } }),
		],
		template: `<kv-page-container>
			<div class="tw-grid tw-grid-cols-12 tw-gap-3 lg:tw-gap-x-4">
				<div class="tw-col-span-12 lg:tw-col-span-4 tw-min-w-0">
					<impact-goal-card />
				</div>
			</div>
		</kv-page-container>`,
	});
	return template.bind({});
};

const completedGoal = impactGoal(ID_WOMENS_EQUALITY, GOAL_STATUS.COMPLETED);

export const NoGoal = story();

export const NoGoalNewYear = story({
	queryResults: impactGoalQueryResults({ progress: 2 }),
	goalDate: IMPACT_GOAL_NEW_YEAR_DATE,
});

export const NoGoalNewYearNoHistory = story({ goalDate: IMPACT_GOAL_NEW_YEAR_DATE });

export const ZeroProgress = story({
	queryResults: impactGoalQueryResults({ goal: impactGoal(ID_CLIMATE_ACTION) }),
});

export const InProgress = story({
	queryResults: impactGoalQueryResults({ goal: impactGoal(ID_WOMENS_EQUALITY), progress: 2 }),
});

export const Completed = story({
	queryResults: impactGoalQueryResults({ goal: completedGoal, progress: 11 }),
});

export const Recap = story({
	queryResults: impactGoalQueryResults({
		goal: completedGoal,
		progress: 11,
		hideGoalCard: true,
		recapEnabled: true,
	}),
});

export const Loading = story({ loading: true });

export const Error = story({
	queryResults: { ...impactGoalQueryResults(), useGoalDataQuery: { my: null } },
});
