export const impactFirstLoan = (overrides = {}) => ({
	id: 1001,
	name: 'Rosa M.',
	status: 'ended',
	refundedDate: null,
	anonymizationLevel: 'none',
	use: 'to buy fabric and thread to expand her textile stall in the central market.',
	whySpecial: null,
	image: { id: 1, hash: '093374973a7cfb1f18652d3aac5bbd05' },
	geocode: { city: 'Lima', country: { id: 1, name: 'Peru' } },
	sector: { id: 1, name: 'Retail' },
	activity: { id: 2, name: 'Textile sales' },
	...overrides,
});

export const impactFirstLoanResult = (...loans) => ({
	my: {
		id: 1,
		transactions: {
			values: loans.map(loan => ({ createTime: '2020-03-13T20:00:00Z', loan })),
		},
	},
});
