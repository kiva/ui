import { render } from '@testing-library/vue';
import { computed } from 'vue';
import { globalOptions, routerLinkStub } from '#src/../test/unit/specUtils';
import ImpactFirstLoanCard from '#src/components/Portfolio/ImpactStats/ImpactFirstLoanCard';

const impactFirstLoan = {};

vi.mock('#src/composables/useImpactFirstLoan', () => ({
	default: () => impactFirstLoan,
}));

const LOAN = {
	id: 102,
	name: 'Rosa M.',
	status: 'ended',
	anonymizationLevel: 'none',
	use: 'To expand her textile stall.',
	whySpecial: null,
	image: { id: 1, hash: 'abc123' },
	geocode: { city: 'Lima', country: { id: 1, name: 'Peru' } },
	sector: { id: 1, name: 'Retail' },
	activity: { id: 2, name: 'Textile sales' },
};

const renderCard = ({
	loan = LOAN, loanedOn = '2020-03-13T20:00:00Z', loading = false, error = false,
} = {}) => {
	const ready = !loading && !error;
	Object.assign(impactFirstLoan, {
		loan: computed(() => (ready ? loan : null)),
		loanedOn: computed(() => (ready && loan ? loanedOn : null)),
		loading: computed(() => loading),
		error: computed(() => error),
	});
	const tracked = [];
	const result = render(ImpactFirstLoanCard, {
		global: {
			...globalOptions,
			provide: { ...globalOptions.provide, $appConfig: { photoPath: '/img/' } },
			stubs: { ...globalOptions.stubs, RouterLink: routerLinkStub },
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	const text = id => result.getByTestId(id).textContent.replace(/\s+/g, ' ').trim();
	return { ...result, tracked, text };
};

describe('ImpactFirstLoanCard', () => {
	it('says who the lender lent to and when', () => {
		const { getByRole, text } = renderCard();

		getByRole('region', { name: 'Your first loan on Kiva' });
		expect(text('impact-section-subtitle')).toBe('You lent to Rosa M. on March 13, 2020');
		expect(text('impact-first-loan-date')).toBe('March 13, 2020');
	});

	it('leaves the date out when it is unknown', () => {
		expect(renderCard({ loanedOn: null }).text('impact-section-subtitle')).toBe('You lent to Rosa M.');
	});

	it('shows the borrower photo with their name and location', () => {
		const { getByRole, text } = renderCard();

		expect(getByRole('img', { name: 'Photo of Rosa M.' }).getAttribute('src')).toContain('abc123');
		expect(text('impact-first-loan-name')).toBe('Rosa M.');
		expect(text('impact-first-loan-location')).toBe('Lima, Peru');
	});

	it.each([
		[{ city: null, country: { id: 1, name: 'Peru' } }, 'Peru'],
		[{ city: 'Lima', country: null }, 'Lima'],
	])('shows the part of the location that is known', (geocode, expected) => {
		expect(renderCard({ loan: { ...LOAN, geocode } }).text('impact-first-loan-location')).toBe(expected);
	});

	it('leaves the location out when none is known', () => {
		const { queryByTestId } = renderCard({ loan: { ...LOAN, geocode: { city: '', country: null } } });

		expect(queryByTestId('impact-first-loan-location')).toBeNull();
	});

	it('describes the loan use without the loan amount', () => {
		expect(renderCard().text('impact-first-loan-use')).toBe('Helped Rosa M. to expand her textile stall.');
	});

	it('leaves the use out when the loan has none', () => {
		expect(renderCard({ loan: { ...LOAN, use: '' } }).queryByTestId('impact-first-loan-use')).toBeNull();
	});

	it('links "Read more" to the loan and tracks it', () => {
		const { getByTestId, text, tracked } = renderCard();

		expect(text('impact-first-loan-read-more')).toBe('Read more');
		expect(getByTestId('impact-first-loan-read-more').getAttribute('to')).toBe('/lend/102');
		expect(tracked).toEqual([['portfolio', 'click', 'impact-first-loan-read-more']]);
	});

	it('tags the loan with its sector and activity', () => {
		const tags = renderCard().getAllByTestId('impact-first-loan-tag');

		expect(tags.map(tag => tag.textContent.trim())).toEqual(['Retail', 'Textile sales']);
	});

	it('shows one tag when the sector and activity share a name', () => {
		const { getAllByTestId } = renderCard({ loan: { ...LOAN, activity: { id: 2, name: 'Retail' } } });

		expect(getAllByTestId('impact-first-loan-tag')).toHaveLength(1);
	});

	it('shows the loading skeleton', () => {
		const { getByTestId, queryByTestId, emitted } = renderCard({ loading: true });

		getByTestId('impact-first-loan-loading');
		expect(queryByTestId('impact-first-loan-name')).toBeNull();
		expect(emitted('empty')).toBeUndefined();
	});

	it('shows the error state', () => {
		const { getByText, emitted } = renderCard({ error: true });

		getByText('We couldn\'t load this right now.');
		expect(emitted('empty')).toBeUndefined();
	});

	it('reports when there is no loan to show', () => {
		expect(renderCard({ loan: null }).emitted('empty')).toHaveLength(1);
	});

	it('does not report empty when there is a loan', () => {
		expect(renderCard().emitted('empty')).toBeUndefined();
	});
});
