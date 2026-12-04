import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import LoansPage from '#src/pages/Portfolio/Loans/LoansPage';

const { slotStub } = vi.hoisted(() => ({
	slotStub: async name => {
		const { h: render } = await import('vue');
		return {
			default: {
				name,
				setup: (_, { slots }) => () => render('div', [slots.secondary?.(), slots.default?.()]),
			},
		};
	},
}));

vi.mock('#src/components/WwwFrame/WwwPage', () => slotStub('WwwPage'));
vi.mock('#src/components/WwwFrame/Menus/TheMyKivaSecondaryMenu', () => slotStub('TheMyKivaSecondaryMenu'));
vi.mock('#src/components/WwwFrame/Menus/ThePortfolioTertiaryMenu', () => slotStub('ThePortfolioTertiaryMenu'));
vi.mock('#src/components/Portfolio/LoanStatsTable', () => slotStub('LoanStatsTable'));
vi.mock('#src/components/Portfolio/LoanFilterBar', () => slotStub('LoanFilterBar'));
vi.mock('#src/components/Portfolio/LoanList', () => slotStub('LoanList'));
vi.mock('#src/components/Portfolio/LoansFirstLoanCta', () => slotStub('LoansFirstLoanCta'));

const renderServerHtml = async route => {
	const app = createSSRApp({ render: () => h(LoansPage) });
	app.provide('apollo', { query: vi.fn(() => new Promise(() => {})) });
	app.provide('cookieStore', {});
	app.config.globalProperties.$route = route;
	app.directive('kvTrackEvent', {});
	return renderToString(app);
};

const parse = html => {
	const container = document.createElement('div');
	container.innerHTML = html;
	return container;
};

describe('LoansPage server render', () => {
	it.each([
		{ query: {} },
		{ query: { tab: 'list' } },
	])('renders the tabs unselected and the placeholder for %o', async route => {
		const page = parse(await renderServerHtml(route));
		const tabs = [...page.querySelectorAll('[role="tab"]')];
		const panels = [...page.querySelectorAll('[role="tabpanel"]')];

		expect(tabs.map(tab => tab.textContent.trim())).toEqual(['Loan stats', 'Loan list']);
		expect(tabs.some(tab => tab.getAttribute('aria-selected') === 'true')).toBe(false);
		expect(page.querySelector('[data-testid="loans-tab-placeholder"]')).not.toBeNull();
		expect(panels.every(panel => panel.style.display === 'none')).toBe(true);
	});
});
