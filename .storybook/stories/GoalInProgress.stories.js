import GoalInProgress from '#src/components/Thanks/SingleVersion/GoalInProgress';
import apolloStoryMixin from '../mixins/apollo-story-mixin';
import loanDataMock from '../mock-data/loan-data-mock';

export default {
	title: 'MyKiva/GoalInProgress',
	component: GoalInProgress,
};

const story = args => {
	const template = (_args, { argTypes }) => ({
		props: Object.keys(argTypes),
		components: { GoalInProgress },
		mixins: [apolloStoryMixin()],
		setup() { return { args }; },
		template: `
			<div style="max-width: 620px;">
				<goal-in-progress v-bind="args" />
			</div>
		`,
	});
	template.args = args;
	return template;
};

const womenGoalArgs = {
	loan: loanDataMock[2],
	currentGoal: { category: 'womens-equality' },
	targetLoansAmount: 5,
};

export const Loading = story({
	loading: true,
});

// Opted-in lenders see no other "Thank you" module, so the card says it.
export const SaysThankYou = story({
	...womenGoalArgs,
	isOptedIn: true,
});

// Lenders who aren't opted in already get "Thank you" from the opt-in module.
export const ThankYouInAnotherModule = story({
	...womenGoalArgs,
	isOptedIn: false,
});

export const SupportAll = story({
	loan: loanDataMock[2],
	currentGoal: { category: 'support-all' },
	targetLoansAmount: 12,
	isOptedIn: true,
});
