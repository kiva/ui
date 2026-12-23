import { fireEvent, render, within } from '@testing-library/vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import ImpactJumpMenu from '#src/components/Portfolio/ImpactStats/ImpactJumpMenu';

const PATH = '/portfolio/impact-beta';
const SECTIONS = [
	['account-overview', 'Account overview'],
	['impact-diversity', 'Your impact diversity'],
	['achievements', 'Achievements'],
	['remember-them', 'Remember them?'],
];

const renderMenu = async ({ hash = '', hideRememberThem = false } = {}) => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: PATH, component: { template: '<div></div>' } }],
	});
	router.push(`${PATH}${hash}`);
	await router.isReady();

	const tracked = [];
	const result = render({
		components: { ImpactJumpMenu },
		setup: () => ({ hideRememberThem }),
		template: `
			<div data-testid="layout">
				<impact-jump-menu :hide-remember-them="hideRememberThem" />
				${SECTIONS.map(([id, label]) => `<h2 id="${id}" tabindex="-1">${label}</h2>`).join('')}
			</div>
		`,
	}, {
		global: {
			plugins: [router],
			directives: { kvTrackEvent: { mounted: (el, { value }) => tracked.push(value) } },
		},
	});
	// Vue ignores an event stamped in the same millisecond as its listener was attached
	await new Promise(resolve => { setTimeout(resolve, 1); });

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

	it('leaves out "Remember them?" when that section is hidden', async () => {
		const { getByRole } = await renderMenu({ hideRememberThem: true });
		const links = within(getByRole('navigation')).getAllByRole('link');

		expect(links.map(link => link.textContent.trim()))
			.toEqual(['Account overview', 'Your impact diversity', 'Achievements']);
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

	describe('after a jump', () => {
		let observers;
		let scrollIntoView;

		class ResizeObserverStub {
			constructor(callback) {
				this.callback = callback;
				this.connected = false;
				this.observe = vi.fn(() => { this.connected = true; });
				this.disconnect = vi.fn(() => { this.connected = false; });
				observers.push(this);
			}
		}

		const resize = () => observers.filter(({ connected }) => connected).forEach(({ callback }) => callback([]));
		const scrolledIds = () => scrollIntoView.mock.contexts.map(el => el.id);

		beforeEach(() => {
			observers = [];
			vi.stubGlobal('ResizeObserver', ResizeObserverStub);
			scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {});
		});

		afterEach(() => {
			vi.useRealTimers();
			vi.unstubAllGlobals();
			vi.restoreAllMocks();
		});

		it('keeps the heading in place while the layout resizes', async () => {
			const { getByRole, getByTestId } = await renderMenu();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			resize();

			expect(observers.at(-1).observe).toHaveBeenCalledWith(getByTestId('layout'));
			expect(scrolledIds()).toEqual(['achievements']);
			expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
		});

		it.each(['touchstart', 'wheel', 'keydown', 'pointerdown', 'popstate'])('lets go on %s', async type => {
			const { getByRole } = await renderMenu();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			window.dispatchEvent(new Event(type));
			resize();

			expect(scrollIntoView).not.toHaveBeenCalled();
			expect(observers.at(-1).disconnect).toHaveBeenCalled();
		});

		it('lets go even when a page element stops the event', async () => {
			const { getByRole } = await renderMenu();
			const heading = getByRole('heading', { name: 'Your impact diversity' });
			heading.addEventListener('pointerdown', event => event.stopPropagation());

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			heading.dispatchEvent(new Event('pointerdown', { bubbles: true }));

			expect(observers.at(-1).disconnect).toHaveBeenCalled();
		});

		it('moves focus to the heading without scrolling to it', async () => {
			const { getByRole } = await renderMenu();
			const focus = vi.spyOn(HTMLElement.prototype, 'focus');

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));

			expect(document.activeElement.id).toBe('achievements');
			expect(focus).toHaveBeenCalledWith({ preventScroll: true });
		});

		it('leaves focus alone when the page loads at a section', async () => {
			await renderMenu({ hash: '#achievements' });

			expect(document.activeElement).toBe(document.body);
		});

		it('lets go once the layout has been still for 3 seconds', async () => {
			const { getByRole } = await renderMenu();
			vi.useFakeTimers();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			resize();
			vi.advanceTimersByTime(2999);
			resize();

			expect(scrolledIds()).toEqual(['achievements', 'achievements']);
			expect(observers.at(-1).disconnect).not.toHaveBeenCalled();

			vi.advanceTimersByTime(3000);

			expect(observers.at(-1).disconnect).toHaveBeenCalled();
		});

		it('replaces the hold on a new jump', async () => {
			const { getByRole } = await renderMenu();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			await fireEvent.click(getByRole('link', { name: 'Remember them?' }));
			resize();

			expect(observers[0].disconnect).toHaveBeenCalled();
			expect(scrolledIds()).toEqual(['remember-them']);
		});

		it('holds again when the same link is clicked twice', async () => {
			const { getByRole } = await renderMenu();
			const link = getByRole('link', { name: 'Achievements' });

			await fireEvent.click(link);
			window.dispatchEvent(new Event('wheel'));
			await fireEvent.click(link);
			resize();

			expect(scrolledIds()).toEqual(['achievements']);
		});

		it('starts a hold on load when the URL names a section', async () => {
			await renderMenu({ hash: '#achievements' });
			resize();

			expect(scrolledIds()).toEqual(['achievements']);
		});

		it('ignores a URL hash that names no section', async () => {
			await renderMenu({ hash: '#show-basket' });

			expect(observers).toHaveLength(0);
		});

		it('lets go on unmount', async () => {
			const { getByRole, unmount } = await renderMenu();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));
			unmount();

			expect(observers.at(-1).disconnect).toHaveBeenCalled();
			expect(() => window.dispatchEvent(new Event('wheel'))).not.toThrow();
		});

		it('still navigates without ResizeObserver', async () => {
			vi.stubGlobal('ResizeObserver', undefined);
			const { getByRole, router } = await renderMenu();

			await fireEvent.click(getByRole('link', { name: 'Achievements' }));

			await vi.waitFor(() => expect(router.currentRoute.value.hash).toBe('#achievements'));
		});
	});
});
