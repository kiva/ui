import { render, within } from '@testing-library/vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import ImpactJumpMenu from '#src/components/Portfolio/ImpactStats/ImpactJumpMenu';

const PATH = '/portfolio/impact-beta';
const SECTIONS = [
	['account-overview', 'Account overview'],
	['impact-diversity', 'Your impact diversity'],
	['achievements', 'Achievements'],
	['remember-them', 'Remember them?'],
];

const renderMenu = async ({ hash = '' } = {}) => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: PATH, component: { template: '<div></div>' } }],
	});
	router.push(`${PATH}${hash}`);
	await router.isReady();

	const tracked = [];
	const result = render({
		components: { ImpactJumpMenu },
		template: `
			<div data-testid="layout">
				<impact-jump-menu />
				${SECTIONS.map(([id, label]) => `<h2 id="${id}">${label}</h2>`).join('')}
			</div>
		`,
	}, {
		global: {
			plugins: [router],
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});

	return { ...result, tracked, router };
};

describe('ImpactJumpMenu', () => {
	it('is a navigation landmark named by its label', async () => {
		const { getByRole, getByTestId } = await renderMenu();

		getByRole('navigation', { name: 'On this page:' });
		expect(getByTestId('impact-jump-label').textContent.trim()).toBe('On this page:');
	});

	it('links to each section heading in order', async () => {
		const { getByRole } = await renderMenu();
		const links = within(getByRole('navigation')).getAllByRole('link');

		expect(links.map(link => link.textContent.trim())).toEqual(SECTIONS.map(([, label]) => label));
		expect(links.map(link => link.getAttribute('href'))).toEqual(SECTIONS.map(([id]) => `${PATH}#${id}`));
	});

	it('lists the links', async () => {
		const { getByRole } = await renderMenu();
		const nav = within(getByRole('navigation'));

		expect(nav.getAllByRole('list')).toHaveLength(1);
		expect(nav.getAllByRole('listitem')).toHaveLength(4);
		nav.getAllByRole('link').forEach(link => expect(link.dataset.testid).toBe('impact-jump-link'));
	});

	it('tracks each link with its section id', async () => {
		const { tracked } = await renderMenu();

		expect(tracked).toEqual(SECTIONS.map(([id]) => ['portfolio', 'click', id]));
	});

	it('marks the menu with its test id', async () => {
		const { getByRole } = await renderMenu();

		expect(getByRole('navigation').dataset.testid).toBe('impact-jump-menu');
	});
});
