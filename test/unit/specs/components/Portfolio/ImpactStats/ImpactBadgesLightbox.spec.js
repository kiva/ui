import { fireEvent, render } from '@testing-library/vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import ImpactBadgesLightbox from '#src/components/Portfolio/ImpactStats/ImpactBadgesLightbox';

vi.mock('@kiva/kv-components', async importOriginal => ({
	...await importOriginal(),
	KvLightbox: {
		name: 'KvLightbox',
		props: ['visible', 'title'],
		emits: ['lightbox-closed'],
		template: `<div v-if="visible" data-testid="lightbox">
			<h2>{{ title }}</h2>
			<slot></slot>
			<slot name="controls"></slot>
			<button type="button" data-testid="lightbox-x" @click="$emit('lightbox-closed')">x</button>
		</div>`,
	},
}));

const LEVELS = [1, 2, 3, 4, 5, 6, 7].map((level, index) => ({ level, target: [2, 3, 5, 10, 20, 50, 100][index] }));

const levelRows = table => [...table.querySelectorAll('tr')]
	.map(row => [...row.children].map(cell => cell.textContent.trim()));

const renderLightbox = (props = {}) => {
	const tracked = [];
	const onClose = vi.fn();
	const result = render(ImpactBadgesLightbox, {
		props: {
			visible: true, levels: LEVELS, onClose, ...props
		},
		global: {
			...globalOptions,
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	return { ...result, tracked, onClose };
};

describe('ImpactBadgesLightbox', () => {
	it('titles the lightbox "How to earn lifetime badges"', () => {
		const { getByRole, getByText } = renderLightbox();

		getByRole('heading', { name: 'How to earn lifetime badges' });
		getByText('Lend to a cause to earn its badges.');
	});

	it('renders nothing while hidden', () => {
		const { queryByTestId } = renderLightbox({ visible: false });

		expect(queryByTestId('lightbox')).toBeNull();
	});

	it('lists the causes with what counts', () => {
		const { getAllByRole } = renderLightbox();
		const rows = getAllByRole('row')
			.map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent.trim()))
			.filter(cells => cells.length === 2);

		expect(rows).toEqual([
			['Women', 'Women'],
			['Refugees', 'Refugees and displaced people'],
			['Basic needs', 'Health, housing, water and sanitation'],
			['U.S. economic equality', 'Borrowers in the U.S. or Puerto Rico'],
			['Climate', 'Eco-friendly or sustainable agriculture'],
		]);
	});

	it('links each cause to its loan search', () => {
		const { getAllByTestId, tracked } = renderLightbox();

		expect(getAllByTestId('impact-badges-cause-link').map(link => link.getAttribute('href'))).toEqual([
			'/lend-by-category/women',
			'/lend-by-category/refugees-and-i-d-ps',
			'/lend-by-category/basic-needs',
			'/lend-by-category/kiva-u-s',
			'/lend-by-category/eco-friendly',
		]);
		expect(tracked).toContainEqual(['portfolio', 'click', 'impact-badges-cause', 'womens-equality']);
	});

	it('shows the levels from its prop', () => {
		const { getByText, getAllByRole } = renderLightbox({
			levels: [{ level: 1, target: 4 }, { level: 2, target: 9 }, { level: 3, target: 25 }],
		});

		getByText('Every cause has the same 3 levels.');
		expect(levelRows(getAllByRole('table')[1])).toEqual([['Level', '1', '2', '3'], ['Loans', '4', '9', '25']]);
	});

	it('shows all seven levels', () => {
		const { getAllByRole } = renderLightbox();
		const rows = levelRows(getAllByRole('table')[1]);

		expect(rows[0]).toEqual(['Level', '1', '2', '3', '4', '5', '6', '7']);
		expect(rows[1]).toEqual(['Loans', '2', '3', '5', '10', '20', '50', '100']);
	});

	it('emits close from "Got it" and from the lightbox', async () => {
		const {
			getByRole, getByTestId, onClose, tracked
		} = renderLightbox();

		await fireEvent.click(getByRole('button', { name: 'Got it' }));
		expect(onClose).toHaveBeenCalledTimes(1);
		expect(tracked).toContainEqual(['portfolio', 'click', 'impact-badges-how-to-earn-close']);

		await fireEvent.click(getByTestId('lightbox-x'));
		expect(onClose).toHaveBeenCalledTimes(2);
	});
});
