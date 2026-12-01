import countryFacetsMock from './country-facets-data-mock';

const facetCountries = countryFacetsMock.data.lend.countryFacets.map(({ country }, index) => ({
	id: index + 1,
	isoCode: country.isoCode,
	name: country.name,
	region: country.region,
}));

const facetCountryByIsoCode = Object.fromEntries(facetCountries.map(country => [country.isoCode, country]));

const countriesNoLongerLentIn = {
	MA: { id: 1001, isoCode: 'MA', name: 'Morocco', region: 'Africa' },
	VC: { id: 1002, isoCode: 'VC', name: 'Saint Vincent and the Grenadines', region: 'North America' },
};

const middleEastLoans = facetCountries
	.filter(country => country.region === 'Middle East')
	.map(country => [country.isoCode, 1]);

const designLenderLoans = [
	['PH', 32], ['KE', 22], ['CO', 18], ['MA', 14], ['PE', 9], ['HT', 3], ['DO', 2], ['VC', 1], ...middleEastLoans,
];

export const sectorNames = [
	'Agriculture', 'Arts', 'Clothing', 'Construction', 'Education', 'Entertainment', 'Food', 'Health', 'Housing',
	'Manufacturing', 'Personal Use', 'Retail', 'Services', 'Transportation', 'Wholesale',
];

const sectors = sectorNames.map((name, index) => ({ id: index + 1, name }));

const sectorByName = Object.fromEntries(sectors.map(sector => [sector.name, sector]));

const designLenderSectors = [
	['Agriculture', 32], ['Education', 24], ['Housing', 18], ['Food', 14], ['Health', 7], ['Retail', 3], ['Services', 2],
];

export const activityNames = [
	'Farming', 'Small Business', 'School Fees', 'Home Improvement', 'Medical', 'Retail', 'Clothing', 'Construction',
	'Energy', 'Fishing', 'Livestock', 'Transport', 'Personal Housing Expenses', 'Weaving',
];

const activities = activityNames.map((name, index) => ({ id: index + 1, name }));

const activityByName = Object.fromEntries(activities.map(activity => [activity.name, activity]));

const designLenderActivities = [
	['Farming', 28], ['Small Business', 22], ['School Fees', 20], ['Home Improvement', 18], ['Medical', 7],
	['Retail', 3], ['Clothing', 2],
];

const designLenderGenders = [['female', 76], ['male', 18], ['unspecified', 6]];

const partnerNames = [
	'Al Amana', 'Ananya Finance', 'BRAC', 'Equity Bank', 'Fondo Mario Santo Domingo', 'Hattha Bank', 'KREDIT',
	'MFO Humo', 'NWTF', 'Sajida Foundation', 'SEF', 'Tujijenge Tanzania', 'VisionFund Kenya',
	'Agence Communautaire pour le Financement de la Micro Entreprise (ACFIME)',
];

const partners = partnerNames.map((name, index) => ({ id: index + 1, name }));

const partnersNoLongerActive = {
	'Juhudi Kilimo': { id: 1001, name: 'Juhudi Kilimo' },
};

const partnerByName = {
	...Object.fromEntries(partners.map(partner => [partner.name, partner])),
	...partnersNoLongerActive,
};

const designLenderPartners = [
	['NWTF', 24], ['Equity Bank', 20], ['Fondo Mario Santo Domingo', 18], ['Al Amana', 16], ['KREDIT', 12],
	['Hattha Bank', 5], ['Juhudi Kilimo', 3], [null, 2],
];

export const impactStatsPublicData = {
	lend: {
		countryFacets: facetCountries.map(country => ({ country })),
	},
	general: {
		excluded_countries: { key: 'ui.excluded_countries', value: '"ZA, CA, AU"' },
		excluded_sectors: { key: 'ui.excluded_sectors', value: '"Entertainment"' },
		excluded_activities: { key: 'ui.excluded_activities', value: '"Weaving"' },
		excluded_partners: { key: 'ui.excluded_partners', value: `"${partnerByName['VisionFund Kenya'].id}"` },
		kivaStats: { sectors, activities },
		partners: { values: partners },
	},
};

export const impactStatsLender = ({
	balance = '847.23',
	amountOutstanding = '3240.00',
	borrowers = 284,
	loans = designLenderLoans,
	countries = loans.length,
	sectorLoans = designLenderSectors,
	activityLoans = designLenderActivities,
	genderLoans = designLenderGenders,
	partnerLoans = designLenderPartners,
	donated = '120.00',
	lifetimeLent = '4240.00',
} = {}) => ({
	id: 1,
	userAccount: {
		id: 1, firstName: 'James', balance, promoBalance: '0.00',
	},
	userStats: { amount_outstanding: amountOutstanding, amount_donated: donated, amount_of_loans: lifetimeLent },
	lendingStats: {
		id: 1,
		lentTo: {
			borrowers: { totalCount: borrowers },
			countries: { totalCount: countries },
		},
	},
	statsPerCountry: {
		values: loans.map(([isoCode, loanCount]) => ({
			id: `country-${isoCode}`,
			loanCount,
			country: facetCountryByIsoCode[isoCode] ?? countriesNoLongerLentIn[isoCode],
		})),
	},
	statsPerSector: {
		values: sectorLoans.map(([name, loanCount]) => ({
			id: `sector-${sectorByName[name].id}`,
			loanCount,
			sector: sectorByName[name],
		})),
	},
	statsPerActivity: {
		values: activityLoans.map(([name, loanCount]) => ({
			id: `activity-${activityByName[name].id}`,
			loanCount,
			activity: activityByName[name],
		})),
	},
	statsPerGender: {
		values: genderLoans.map(([gender, loanCount]) => ({
			id: `gender-${gender}`,
			loanCount,
			gender,
		})),
	},
	statsPerPartner: {
		values: partnerLoans.map(([name, loanCount]) => {
			const partner = name === null ? null : partnerByName[name];
			return { id: `partner-${partner?.id ?? 'none'}`, loanCount, partner };
		}),
	},
});
