/* eslint-disable max-len */
const TARGETS = [2, 5, 10, 20, 50, 100, 200];
const LIFETIME_IDS = ['womens-equality', 'refugee-equality', 'basic-needs', 'us-economic-equality', 'climate-action'];

const entries = [
	['womens-equality-level-1', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/3dAEh0zYSkqK5Up5q8Flv8/70d21f8db5f93b20be1581ef333dc60e/Women_10.svg'],
	['womens-equality-level-2', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/6PcVN0gI5MIwytZm5AFQ32/08e39f77b0ecbeb4dd67f7e4625e3e07/Women_20.svg'],
	['womens-equality-level-3', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/25FLM7Cyv1kik5nFkdIT2O/654e6fa5affd8d05b17b57291e8a5a73/Women_30.svg'],
	['womens-equality-level-4', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/15RLZ1WiHmGQgtlkkMZTH0/b45086ce91aadae2b74c4adeae294f0d/Women_40.svg'],
	['womens-equality-level-5', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/6mqr1eJTJHksfTlRmpI7bB/ef75875bffc8c437b2d21725cd87ffae/Women_50.svg'],
	['womens-equality-level-6', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/5SpskyxoH08WfjVuzXjq6T/95fdd254220d2dccae8a40552f602846/Women_75.svg'],
	['womens-equality-level-7', "Women's equality", '//images.ctfassets.net/j0p9a6ql0rn7/2rJH0UWfITf7KPuySP8x9/3de2dff5953335b9bcebc5e875a8ccfa/Women_70.svg'],
	['refugee-equality-level-1', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/1SEhQMUbYUqZopjP2o67XK/c9b1f51837d87905d2a71578c0d6c434/Refugees_10.svg'],
	['refugee-equality-level-2', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/4EfRGWaySxx9eCxkwJJ71S/524e2d4220f0c593171f5019b5684cc1/Refugees_20.svg'],
	['refugee-equality-level-3', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/5TO71LArbZCXuey6JJnrm8/8f0f4bdc54a00a7a9420b26c20f59feb/Refugees_30.svg'],
	['refugee-equality-level-4', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/2rCdTrkgqrajqscTGgt6YZ/1266c781e4b92e999a3a2fe7cf7925ff/Refugees_40.svg'],
	['refugee-equality-level-5', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/6oSmu0Kc94YpMllGEsw2o4/1d7dc0a0ace39dc673e0f969cf2ea155/Refugees_50.svg'],
	['refugee-equality-level-6', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/4sN0hJtCkirthBDrSOh2YA/d2e9935c50443577ccc5344cd548d78c/Refugees_60.svg'],
	['refugee-equality-level-7', 'Refugee equality', '//images.ctfassets.net/j0p9a6ql0rn7/1vGn9ZCa3OFC7Tiqv14G7K/d26af7d84652d82625a7df5414115fc6/Refugees_70.svg'],
	['basic-needs-level-1', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/694uSymh8om0MxbiCjWZxl/b55c8cb3f3743efdd56b56beea8dfb42/Basic_Needs_10.svg'],
	['basic-needs-level-2', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/SHdA5oclQUy5T5YQhfTd2/e508b6444f2d2da060962b4f286e3f43/Basic_Needs_20.svg'],
	['basic-needs-level-3', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/1dZrR0nnWsEB9AGjW2qOL6/b347be0178ead388ef75a23761c854a2/Basic_Needs_30.svg'],
	['basic-needs-level-4', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/2AptyhDdjcbumiax0upWWZ/9c94a554f7126c41ad8f584d73b9e35b/Basic_Needs_40.svg'],
	['basic-needs-level-5', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/6m9RP1jcZxZMz5EqWyl8a8/95c9827a6d097703b1c048391634178a/Basic_Needs_50.svg'],
	['basic-needs-level-6', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/ESTL9bCh4khif4gxZO8ft/14e72f360d5adb4e4be6f94ef6b1dbae/Basic_Needs_60.svg'],
	['basic-needs-level-7', 'Basic needs', '//images.ctfassets.net/j0p9a6ql0rn7/1LLL9K4PgaUZb3H0JLWEPU/4ed0ec9c5515fa25410b9e32d6a8e7cf/Basic_Needs_70.svg'],
	['us-economic-equality-level-1', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/3C3ddaga4hEXBlb9WxsdlQ/0155bb0e9a32be6b00071afa4769b10c/US_Business_10.svg'],
	['us-economic-equality-level-2', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/62zEUpZbO7qWZPoV1z2pZU/9664408940c996a953658c0d7508ecca/US_Business_20.svg'],
	['us-economic-equality-level-3', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/4q0Das9uTU0gfrwtld137n/27262f02db91bc35ab0b4ac06dbb940a/US_Business_40.svg'],
	['us-economic-equality-level-4', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/4f5MR6ggWdXx3AC7oxx596/96c431c599c42c56483f7d18f43fe0aa/US_Business_40.svg'],
	['us-economic-equality-level-5', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/2s7t7DyW1EBoF4S7HhO4eZ/9d9c46c77f5dac5f4e979c23d213a875/US_Business_50.svg'],
	['us-economic-equality-level-6', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/4nUE568E3WCZ1rYpbH3G1z/e2b568f72e76ef888b97e28fb2cd21b3/US_Business_60.svg'],
	['us-economic-equality-level-7', 'U.S. Economic equality', '//images.ctfassets.net/j0p9a6ql0rn7/6p6BcDBlAb7ZoCaZaypJIT/959a8c1e856fc5f9bf3227f6b92edbd4/US_Business_70.svg'],
	['climate-action-level-1', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/3YklKNLbiA4kAcOgk5ouaw/14b41006455dfd756f141e0217bb8e9c/Climate_10.svg'],
	['climate-action-level-2', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/7crCD9q1xCii5mcLAj3SKa/86d912839e1785e4ebc4d00a633d2595/Climate_20.svg'],
	['climate-action-level-3', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/6dKOH8W4ZCWxTO7OXPfAWo/e809280605febcc79f4178b582b48ecc/Climate_30.svg'],
	['climate-action-level-4', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/4FAMdCiqyrNBzGH7IzYJ6G/dfc9dc1f2025387315d1667c429fecb2/Climate_40.svg'],
	['climate-action-level-5', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/7LVRDYs9PmApE3LhZ4D4Ek/18738b77ee8cd2ca090792b203a30b41/Climate_50.svg'],
	['climate-action-level-6', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/3vmiyohO4jjDEwnzO4QMZh/f724ce214554fd10b7bd5980cf34d0a0/Climate_60.svg'],
	['climate-action-level-7', 'Climate action', '//images.ctfassets.net/j0p9a6ql0rn7/JdDGpZIjI7FXBouv3bJa4/14ccc8f267f9232c784243c1c25e87c4/Climate_70.svg'],
	['equity', 'Equity Badge', '//images.ctfassets.net/j0p9a6ql0rn7/6yl0sXP8fgaRaRwIaEVJO4/89ce4fae6c80ab1aed59a1e3ad055c3b/Equality_Badge_SVG.svg'],
	['iwd-2024-challenge', "Women's Day Challenge", '//images.ctfassets.net/j0p9a6ql0rn7/7r9kCerMO7HTTyFVUIEpwc/eff30216165fdc93775b8783993f9357/Badge.png'],
	['wrd-2024-challenge', '2024 World Refugee Day', '//images.ctfassets.net/j0p9a6ql0rn7/5fTewx3XPCnvCujcDkvEvH/ccdd1774f3194febdb55db0d6a1e37e8/WRD24Badge.svg'],
];

export const impactBadgesContentful = ({ withoutImages = [] } = {}) => ({
	contentful: {
		__typename: 'Contentful',
		searchEntries: {
			total: entries.length,
			skip: 0,
			limit: 200,
			items: entries.map(([key, challengeName, url]) => ({
				entry: {
					fields: {
						key,
						challengeName,
						levelName: key.split('-').pop(),
						...(withoutImages.includes(key) ? {} : { badgeImage: { fields: { file: { url } } } }),
					},
				},
			})),
		},
	},
});

const tieredAchievement = (id, level) => ({
	__typename: 'TieredLendingAchievement',
	id,
	description: id,
	totalProgressToAchievement: level ? TARGETS[level - 1] : 0,
	progressForYear: 0,
	loanPurchases: [],
	tiers: TARGETS.map((target, index) => ({
		__typename: 'Tier',
		target,
		tierStatement: `${target} loans`,
		completedDate: index < level ? '2024-06-01T12:00:00Z[UTC]' : null,
		learnMoreURL: 'https://www.kiva.org/',
	})),
});

const milestoneAchievement = ({ id, earnedAtDate }) => ({
	__typename: 'LendingAchievement',
	id,
	description: id,
	milestoneProgress: [{
		__typename: 'MilestoneProgress',
		id: `${id}-milestone`,
		earnedAtDate,
		milestoneStatus: 'COMPLETE',
		progress: 1,
		target: 1,
	}],
});

export const impactBadgesAchievements = ({ levels = {}, events = [] } = {}) => ({
	userAchievementProgress: {
		__typename: 'UserAchievements',
		id: 'user-1',
		lendingAchievements: events.map(milestoneAchievement),
		tieredLendingAchievements: LIFETIME_IDS.map(id => tieredAchievement(id, levels[id] ?? 0)),
	},
});

export const impactBadgesTransactions = {
	my: {
		__typename: 'My',
		id: 1,
		transactions: { __typename: 'TransactionCollection', values: [] },
	},
};
