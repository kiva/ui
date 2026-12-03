import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import ImpactJumpMenu from '#src/components/Portfolio/ImpactStats/ImpactJumpMenu';

const PATH = '/portfolio/impact-beta';

const renderServerHtml = async () => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: PATH, component: { render: () => null } }],
	});
	router.push(PATH);
	await router.isReady();

	const app = createSSRApp({ render: () => h(ImpactJumpMenu) });
	app.use(router);
	app.directive('kvTrackEvent', {});
	return renderToString(app);
};

const parse = html => {
	const container = document.createElement('div');
	container.innerHTML = html;
	return container;
};

describe('ImpactJumpMenu server render', () => {
	it('renders the label and links in the server HTML', async () => {
		const page = parse(await renderServerHtml());
		const nav = page.querySelector('nav[data-testid="impact-jump-menu"]');

		expect(nav).not.toBeNull();
		expect(nav.querySelector('[data-testid="impact-jump-label"]').textContent.trim()).toBe('On this page:');
		['account-overview', 'impact-diversity', 'achievements', 'remember-them'].forEach(id => {
			expect(nav.querySelector(`a[href="${PATH}#${id}"]`)).not.toBeNull();
		});
	});
});
