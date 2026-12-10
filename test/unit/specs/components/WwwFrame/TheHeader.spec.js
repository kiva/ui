import { render, waitFor } from '@testing-library/vue';
// eslint-disable-next-line import/no-extraneous-dependencies -- devDependency used only in tests
import { mount, flushPromises } from '@vue/test-utils';
import TheHeader from '#src/components/WwwFrame/TheHeader';
import kvTokensPrimitives from '@kiva/kv-tokens';
import CookieStore from '#src/util/cookieStore';
import logReadQueryError from '#src/util/logReadQueryError';

import { emptyComponent, globalOptions } from '../../../specUtils';

vi.mock('#src/util/logReadQueryError', () => ({ default: vi.fn() }));

const loadMenuData = vi.fn();
const loadSearchSuggestions = vi.fn();

// Stub for the library header, so the spec asserts which header renders rather than library
// internals. Its methods forward to spies.
const KvWwwHeaderBasicStub = {
	name: 'KvWwwHeaderBasic',
	props: {
		useEsiAvatar: {
			type: Boolean,
			default: false,
		},
		showMajorGiftsExp: {
			type: Boolean,
			default: false,
		},
		showParentsLink: {
			type: Boolean,
			default: false,
		},
	},
	// Lets cases fire header events through the provided tracker
	inject: { trackEvent: { from: '$kvTrackEvent' } },
	template: `<div
		data-testid="basic-header"
		:data-use-esi-avatar="useEsiAvatar"
		:data-show-major-gifts-exp="showMajorGiftsExp"
		:data-show-parents-link="showParentsLink"
	></div>`,
	methods: {
		loadMenuData(...args) { loadMenuData(...args); },
		loadSearchSuggestions(...args) { loadSearchSuggestions(...args); },
	},
};

const headerOptions = (props = {}, renderConfig = {}, {
	apollo = globalOptions.provide.apollo,
	cookieStore = globalOptions.provide.cookieStore,
	$kvTrackEvent = globalOptions.mocks.$kvTrackEvent,
} = {}) => ({
	props,
	global: {
		...globalOptions,
		provide: {
			...globalOptions.provide,
			apollo,
			cookieStore,
		},
		stubs: {
			KvWwwHeaderBasic: KvWwwHeaderBasicStub,
			PromoBannerLarge: { ...emptyComponent },
			PromoBannerSmall: { ...emptyComponent },
			RouterLink: { ...emptyComponent },
		},
		mocks: {
			...globalOptions.mocks,
			$kvTrackEvent,
			$renderConfig: renderConfig,
			$route: {
				path: '/',
			},
		},
	},
});

const renderHeader = (...args) => render(TheHeader, headerOptions(...args));

const mountHeader = (...args) => mount(TheHeader, headerOptions(...args));

const MAJOR_GIFTS_EXP_KEY = 'v2_major_gifts_header';
const BREAKPOINT_MD = kvTokensPrimitives.breakpoints.md;

// Passing request cookies keeps the assignment on the instance instead of jsdom's shared
// document.cookie, so one spec's assignment can't leak into the next.
const cookieStoreAssigning = version => new CookieStore({
	uiab: `${MAJOR_GIFTS_EXP_KEY}:${version}:123456:1:false`,
});

// The resolver writes the assignment into the cache, so `readFragment` finds nothing until `query`
// has resolved. That ordering is the point: it is what an unassigned visitor sees, and
// `trackExperimentVersion` reads the fragment rather than the query result.
const apolloAssigning = version => {
	const cache = new Map();
	return {
		...globalOptions.provide.apollo,
		query: vi.fn(({ variables }) => {
			const experiment = { id: variables.id, version };
			cache.set(`Experiment:${variables.id}`, experiment);
			return Promise.resolve({ data: { experiment } });
		}),
		readFragment: ({ id }) => cache.get(id) ?? null,
	};
};

const majorGiftsEnabled = queryByTestId => queryByTestId('basic-header').dataset.showMajorGiftsExp;

// jsdom does not enumerate custom properties through CSSStyleDeclaration, so read the attribute.
const bridgedVars = queryByTestId => {
	const style = queryByTestId('basic-header').getAttribute('style') ?? '';
	return Object.fromEntries(
		style.split(';')
			.filter(declaration => declaration.includes(':'))
			.map(declaration => {
				const [name, ...value] = declaration.split(':');
				return [name.trim(), value.join(':').trim()];
			}),
	);
};

describe('TheHeader', () => {
	it('should render the basic header by default', () => {
		const { queryByTestId, container } = renderHeader();

		expect(queryByTestId('basic-header')).not.toBeNull();
		expect(container.querySelector('nav[aria-label="Primary navigation"]')).toBeNull();
	});

	// `ui` is the only host whose ESI emits the avatar URL, so the opt-in lives here rather than
	// in the library default.
	it('should opt the basic header into the ESI avatar', () => {
		const { queryByTestId } = renderHeader();

		expect(queryByTestId('basic-header').dataset.useEsiAvatar).toBe('true');
	});

	it('should render the corporate header instead of the basic header when corporate', () => {
		const { queryByTestId, container } = renderHeader({ corporate: true });

		expect(queryByTestId('basic-header')).toBeNull();
		expect(container.querySelector('nav[aria-label="Primary navigation"]')).not.toBeNull();
		expect(queryByTestId('header-basket')).not.toBeNull();
	});

	describe('corporate basket', () => {
		// Set after mount so the basketCount watcher runs, as when the header query resolves
		const mountCorporateWithBasket = async (itemCount, cookies = {}) => {
			const wrapper = mountHeader({ corporate: true }, {}, { cookieStore: new CookieStore(cookies) });
			await wrapper.setData({ basketCount: itemCount });
			return wrapper.find('[data-testid="header-basket"]');
		};

		it('should count the basket without the leftover credit loan', async () => {
			const basket = await mountCorporateWithBasket(3, { lcaid: '123' });

			expect(basket.text()).toContain('2');
			expect(basket.attributes('style')).toContain('display: inline-flex');
		});

		it('should hide the basket when it holds only the leftover credit loan', async () => {
			const basket = await mountCorporateWithBasket(1, { lcaid: '123' });

			expect(basket.attributes('style')).toContain('display: none');
		});
	});

	describe('menu and search data', () => {
		beforeEach(() => {
			loadMenuData.mockClear();
			loadSearchSuggestions.mockClear();
		});

		it('should prefetch search suggestions once on mount', () => {
			renderHeader();

			expect(loadSearchSuggestions).toHaveBeenCalledTimes(1);
			expect(loadSearchSuggestions).toHaveBeenCalledWith(globalOptions.provide.apollo);
		});

		it('should load the lend menu data when the header asks for it', async () => {
			const wrapper = mountHeader();

			await wrapper.findComponent({ name: 'KvWwwHeaderBasic' }).vm.$emit('load-lend-menu-data');

			expect(loadMenuData).toHaveBeenCalledTimes(1);
			expect(loadMenuData).toHaveBeenCalledWith(globalOptions.provide.apollo);
		});

		it('should load search suggestions again when the header asks for them', async () => {
			const wrapper = mountHeader();

			await wrapper.findComponent({ name: 'KvWwwHeaderBasic' }).vm.$emit('load-search-data');

			expect(loadSearchSuggestions).toHaveBeenCalledTimes(2);
		});

		it('should not load search suggestions for the corporate header', () => {
			renderHeader({ corporate: true });

			expect(loadSearchSuggestions).not.toHaveBeenCalled();
		});
	});

	// Stickiness is decided by the frame and applied here, so both frames pin the same element.
	describe('stickyHeader', () => {
		it('should not pin the header by default', () => {
			const { container } = renderHeader();

			expect(container.querySelector('header').className).not.toContain('tw-sticky');
		});

		it('should pin the header when stickyHeader is set', () => {
			const { container } = renderHeader({ stickyHeader: true });

			expect(container.querySelector('header').className).toContain('tw-sticky');
		});

		it('should pin the corporate header when stickyHeader is set', () => {
			const { container } = renderHeader({ corporate: true, stickyHeader: true });

			expect(container.querySelector('header').className).toContain('tw-sticky');
		});
	});

	// The assignment is made client-side, so an unassigned visitor is resolved after mount rather
	// than during SSR. Version b adds the Major gifts nav link and relabels "Support Kiva" as "Give".
	describe('major gifts header experiment', () => {
		it('should leave the major gifts state off for an unassigned visitor', async () => {
			const { queryByTestId } = renderHeader();

			await waitFor(() => expect(majorGiftsEnabled(queryByTestId)).toBe('false'));
		});

		// Nothing reads the assignment before mount. The stored assignment reaches the header
		// through the query's own cache-first lookup and the resolver's cookie read, so a first
		// render that consulted the cookie itself would only risk putting a per-visitor value into
		// server-rendered markup that a CDN can share.
		it('should ignore the stored assignment until the query resolves', async () => {
			const { queryByTestId } = renderHeader({}, {}, {
				apollo: apolloAssigning('b'),
				cookieStore: cookieStoreAssigning('b'),
			});

			expect(majorGiftsEnabled(queryByTestId)).toBe('false');
			await waitFor(() => expect(majorGiftsEnabled(queryByTestId)).toBe('true'));
		});

		it('should turn the major gifts state on once the client-side assignment resolves to version b', async () => {
			const { queryByTestId } = renderHeader({}, {}, { apollo: apolloAssigning('b') });

			expect(majorGiftsEnabled(queryByTestId)).toBe('false');
			await waitFor(() => expect(majorGiftsEnabled(queryByTestId)).toBe('true'));
		});

		it('should leave the major gifts state off when the assignment resolves to the control', async () => {
			const apollo = apolloAssigning('a');
			const { queryByTestId } = renderHeader({}, {}, { apollo });

			await waitFor(() => expect(apollo.query).toHaveBeenCalled());
			expect(majorGiftsEnabled(queryByTestId)).toBe('false');
		});

		it('should track the resolved assignment against the parent ticket', async () => {
			const $kvTrackEvent = vi.fn();
			renderHeader({}, {}, { apollo: apolloAssigning('b'), $kvTrackEvent });

			await waitFor(() => expect($kvTrackEvent).toHaveBeenCalledWith(
				'event-tracking',
				'EXP-CIT-5498-Oct2026',
				'b',
				undefined,
			));
		});
	});

	describe('parents entrypoint experiment', () => {
		const PARENTS_ENTRYPOINT_ACTION = 'EXP-MP-3640-Dec2026';

		it('should track the resolved assignment for the parents entrypoint', async () => {
			const $kvTrackEvent = vi.fn();
			renderHeader({}, {}, { apollo: apolloAssigning('b'), $kvTrackEvent });

			await waitFor(() => expect($kvTrackEvent).toHaveBeenCalledWith(
				'event-tracking',
				PARENTS_ENTRYPOINT_ACTION,
				'b',
				undefined,
			));
		});

		// 'unassigned' is outside the population; null is an inactive experiment
		it.each(['unassigned', null])('should not track the parents entrypoint for a %s version', async version => {
			const apollo = apolloAssigning(version);
			const $kvTrackEvent = vi.fn();
			renderHeader({}, {}, { apollo, $kvTrackEvent });

			await waitFor(() => expect(apollo.query).toHaveBeenCalledWith(expect.objectContaining({
				variables: { id: 'parents_entrypoint' },
			})));
			await flushPromises();
			const parentsCalls = $kvTrackEvent.mock.calls.filter(call => call[1] === PARENTS_ENTRYPOINT_ACTION);
			expect(parentsCalls).toEqual([]);
		});

		it('should log a failed parents entrypoint lookup and leave the flag off', async () => {
			const error = new Error('lookup failed');
			const apollo = {
				...apolloAssigning('b'),
				query: vi.fn(({ variables }) => (variables.id === 'parents_entrypoint'
					? Promise.reject(error)
					: Promise.resolve({ data: { experiment: { id: variables.id, version: null } } }))),
			};
			const wrapper = mountHeader({}, {}, { apollo });
			wrapper.vm.isParentsEntrypointExp = false;

			await flushPromises();
			expect(logReadQueryError).toHaveBeenCalledWith(error, 'TheHeader parents_entrypoint');
			expect(wrapper.vm.isParentsEntrypointExp).toBe(false);
		});

		it.each([
			['b', true],
			['a', false],
			['unassigned', false],
			[null, false],
		])('should set the parents entrypoint flag for a %s version to %s', async (version, expected) => {
			const wrapper = mountHeader({}, {}, { apollo: apolloAssigning(version) });
			// Start opposite so the assertion proves the write
			wrapper.vm.isParentsEntrypointExp = !expected;

			await flushPromises();
			await flushPromises();
			expect(wrapper.vm.isParentsEntrypointExp).toBe(expected);
		});

		it.each([
			['b', 'true'],
			['a', 'false'],
		])('should pass the parents link flag to the header for a %s version', async (version, expected) => {
			const { queryByTestId } = renderHeader({}, {}, { apollo: apolloAssigning(version) });

			await waitFor(() => expect(queryByTestId('basic-header').dataset.showParentsLink).toBe(expected));
		});

		describe('link view tracking', () => {
			const originalInnerWidth = window.innerWidth;

			afterEach(() => {
				window.innerWidth = originalInnerWidth;
			});

			const fireHeaderEvent = async (version, innerWidth, ...args) => {
				const $kvTrackEvent = vi.fn();
				window.innerWidth = innerWidth;
				const wrapper = mountHeader({}, {}, { apollo: apolloAssigning(version), $kvTrackEvent });
				await flushPromises();
				await flushPromises();
				$kvTrackEvent.mockClear();
				wrapper.findComponent({ name: 'KvWwwHeaderBasic' }).vm.trackEvent(...args);
				return $kvTrackEvent;
			};

			it.each([
				['hover-Lend-menu', 'Lend', BREAKPOINT_MD],
				['hover-Mobile-menu', 'Mobile', 400],
			])('should track a view when %s opens with the link shown at %spx', async (action, label, width) => {
				const $kvTrackEvent = await fireHeaderEvent('b', width, 'TopNav', action, label);

				expect($kvTrackEvent.mock.calls).toEqual([
					['TopNav', action, label],
					['TopNav', 'view-Explore-Kiva-with-kids', label],
				]);
			});

			it.each([
				['version a', 'a', 'hover-Lend-menu', 'Lend', 1024],
				['an unassigned visitor', null, 'hover-Lend-menu', 'Lend', 1024],
				['the tabbed mobile Lend menu', 'b', 'hover-Lend-menu', 'Lend', BREAKPOINT_MD - 1],
			])('should only pass the event through for %s', async (_case, version, action, label, width) => {
				const $kvTrackEvent = await fireHeaderEvent(version, width, 'TopNav', action, label);

				expect($kvTrackEvent.mock.calls).toEqual([['TopNav', action, label]]);
			});

			it('should pass every tracking argument through', async () => {
				const callback = vi.fn();
				const $kvTrackEvent = await fireHeaderEvent(
					'b',
					1024,
					'TopNav',
					'click-Lend-Category',
					'Women',
					'1',
					'2',
					callback,
				);

				expect($kvTrackEvent.mock.calls).toEqual([
					['TopNav', 'click-Lend-Category', 'Women', '1', '2', callback],
				]);
			});
		});
	});

	// The ESI head emits --ui-data-* names; the header library reads unprefixed ones. The bridge
	// exists only while a CDN-cached shell is showing placeholder state, because that is the only
	// time the library binds display to those variables.
	describe('esiCssVarBridge', () => {
		it('should not bridge any variables when the page is not CDN cached', () => {
			const { queryByTestId } = renderHeader({}, { useCDNCaching: false });

			expect(bridgedVars(queryByTestId)).toEqual({});
		});

		it('should bridge the basket variable while only the basket is loading', () => {
			const { queryByTestId } = renderHeader({}, { useCDNCaching: true, cdnNotedLoggedIn: false });

			expect(bridgedVars(queryByTestId)).toMatchObject({
				'--basket-display': 'var(--ui-data-basket-count-display)',
			});
		});

		it('should bridge the user variables while the cached shell says logged in', () => {
			const { queryByTestId } = renderHeader({}, { useCDNCaching: true, cdnNotedLoggedIn: true });

			expect(bridgedVars(queryByTestId)).toEqual({
				'--basket-display': 'var(--ui-data-basket-count-display)',
				'--user-loading-display': 'var(--ui-data-user-loading-display)',
				'--user-avatar-display': 'var(--ui-data-user-avatar-display)',
				'--user-avatar-legacy-display': 'var(--ui-data-user-avatar-legacy-display)',
				'--user-avatar': 'var(--ui-data-user-avatar)',
			});
		});
	});
});
