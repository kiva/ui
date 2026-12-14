import countryFacetsMock from './country-facets-data-mock';

export const lendMenuData = {
	browsingCategories: {
		values: [
			{
				id: '41062ad7-9584-470c-bcf8-9b9fddc1e783',
				name: 'Agriculture',
				url: 'https://www.development.kiva.org/lend/agriculture',
			},
			{
				id: '7c25e6b5-8919-4916-ad8a-d624474141ef',
				name: 'Education',
				url: 'https://www.development.kiva.org/lend/education',
			},
			{
				id: '04d3fe55-280e-487c-92e5-47fdd62d11ed',
				name: 'Refugees and IDPs',
				url: 'https://www.development.kiva.org/lend/refugees-and-i-d-ps',
			},
			{
				id: 'ad99c36e-720f-4b7d-87ac-bc7541f7b63f',
				name: 'Eco-friendly',
				url: 'https://www.development.kiva.org/lend/eco-friendly',
			},
			{
				id: '18df676d-db88-47db-a733-c346514787d9',
				name: 'Kiva U.S.',
				url: 'https://www.development.kiva.org/lend/kiva-u-s',
			},
			{
				id: '8506e950-a279-4a00-9649-b68534bec512',
				name: 'Livestock',
				url: 'https://www.development.kiva.org/lend/livestock',
			},
			{
				id: 'e54a756c-b2b0-41e7-919b-aab8ec7e3cc4',
				name: 'Arts',
				url: 'https://www.development.kiva.org/lend/arts',
			},
			{
				id: '82d2a4cc-e3f3-4d9b-a9da-9ced331bb59b',
				name: 'Ending soon',
				url: 'https://www.development.kiva.org/lend/ending-soon',
			},
			{
				id: 'e57c64a5-2edb-4bd0-8b21-833d9b748e2a',
				name: 'Women',
				url: 'https://www.development.kiva.org/lend/women',
			},
			{
				id: 'b0cad297-4915-4ec2-a9ea-74ce828394e7',
				name: 'Single parents',
				url: 'https://www.development.kiva.org/lend/single-parents',
			},
			{
				id: '5d0e030b-d5f6-4b8c-bd1c-0df901fb365d',
				name: 'Health',
				url: 'https://www.development.kiva.org/lend/health',
			},
			{
				id: '8559feb6-44cd-4165-b909-a3652c36ca78',
				name: 'Food',
				url: 'https://www.development.kiva.org/lend/food',
			},
			{
				id: 'b9784bb1-ca9a-4f9a-acb0-2c142ab2ab80',
				name: 'Water and sanitation',
				url: 'https://www.development.kiva.org/lend/water-and-sanitation',
			},
			{
				id: 'e895e77c-dc80-4052-9e92-874e9ebbbd20',
				name: 'Conflict zones',
				url: 'https://www.development.kiva.org/lend/conflict-zones',
			},
			{
				id: '077c95c1-9381-45f4-9f81-0b5c6180a22c',
				name: 'Short-term loans',
				url: 'https://www.development.kiva.org/lend/short-term-loans',
			},
			{
				id: '5b43ab35-56ca-483e-8468-4f78a57dfcac',
				name: 'Matched loans',
				url: 'https://www.development.kiva.org/lend/matched-loans',
			},
		],
	},
};

export const countryFacetsData = countryFacetsMock.data;

// A sample from each group
export const loanSearchSuggestionsData = {
	lend: {
		loanSearchSuggestions: [
			{
				group: 'Gender',
				label: 'Men',
				query: 'gender=male',
			},
			{
				group: 'Gender',
				label: 'Women',
				query: 'gender=female',
			},
			{
				group: 'Group or Individual',
				label: 'Group',
				query: 'isGroup=true',
			},
			{
				group: 'Group or Individual',
				label: 'Individual',
				query: 'isGroup=false',
			},
			{
				group: 'United States',
				label: 'Alabama (AL)',
				query: 'state=AL',
			},
			{
				group: 'United States',
				label: 'Alaska (AK)',
				query: 'state=AK',
			},
			{
				group: 'United States',
				label: 'Arizona (AZ)',
				query: 'state=AZ',
			},
			{
				group: 'U.S. cities',
				label: 'Killeen, TX',
				query: 'city_state=Killeen,TX',
			},
			{
				group: 'U.S. cities',
				label: 'Virginia Beach, VA',
				query: 'city_state=Virginia Beach,VA',
			},
			{
				group: 'U.S. cities',
				label: 'Whitmore Lake, MI',
				query: 'city_state=Whitmore Lake,MI',
			},
			{
				group: 'Sectors',
				label: 'Agriculture',
				query: 'sector=1',
			},
			{
				group: 'Sectors',
				label: 'Arts',
				query: 'sector=9',
			},
			{
				group: 'Sectors',
				label: 'Clothing',
				query: 'sector=5',
			},
			{
				group: 'Attributes',
				label: 'Green',
				query: 'attribute=1',
			},
			{
				group: 'Attributes',
				label: 'Higher Education',
				query: 'attribute=2',
			},
			{
				group: 'Attributes',
				label: 'Islamic Finance',
				query: 'attribute=5',
			},
			{
				group: 'User tags',
				label: 'Animals',
				query: 'tag=11',
			},
			{
				group: 'User tags',
				label: 'Biz Durable Asset',
				query: 'tag=35',
			},
			{
				group: 'User tags',
				label: 'Eco-friendly',
				query: 'tag=9',
			},
			{
				group: 'Partners',
				label: 'Phillip Bank',
				query: 'partner=9',
			},
			{
				group: 'Partners',
				label: 'South Pacific Business Development (SPBD) - Samoa',
				query: 'partner=15',
			},
			{
				group: 'Partners',
				label: 'Microbanco Confianca SA.',
				query: 'partner=23',
			},
			{
				group: 'Countries and Territories',
				label: 'Cambodia',
				query: 'country=kh',
			},
			{
				group: 'Countries and Territories',
				label: 'Samoa',
				query: 'country=ws',
			},
			{
				group: 'Countries and Territories',
				label: 'Mozambique',
				query: 'country=mz',
			},
			{
				group: 'Regions',
				label: 'Asia',
				query: 'country=kh,np,tj,th,vn,ph,kg,in,id,pk,mm,la,bt,bd',
			},
			{
				group: 'Regions',
				label: 'Oceania',
				query: 'country=ws,tl,sb,to,fj,pg,vu,gu',
			},
			{
				group: 'Regions',
				label: 'Africa',
				query: 'country=mz,ug,tz,sn,rw,ke,cd,lr,sl,bf,cm,gh,ng,tg,mg,mw,zm,ml,eg,ls,za,bi,ss,zw,na',
			},
		],
	},
};

export const noPrivateMenuData = {
	my: {
		savedSearches: {
			values: [],
		},
	},
	lend: {
		loans: {
			totalCount: 0,
		},
	},
};

export const favoritesMenuData = {
	...noPrivateMenuData,
	lend: {
		loans: {
			totalCount: 1,
		},
	},
};

export const savedSearchesMenuData = {
	...noPrivateMenuData,
	my: {
		savedSearches: {
			values: [
				{
					id: 88805,
					name: 'Agriculture',
					url: 'https://www.dev.kiva.org/lend?loanLimit=-1&sector=1&noTrustee=true&sortBy=popularity',
				},
			],
		},
	},
};

export const headerMenuQueryResults = (privateData = noPrivateMenuData) => ({
	lendMenuData,
	countryFacets: countryFacetsData,
	loanSearchSuggestions: loanSearchSuggestionsData,
	lendMenuPrivateData: privateData,
});
