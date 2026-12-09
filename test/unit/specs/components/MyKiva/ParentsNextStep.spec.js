import { render } from '@testing-library/vue';
import ParentsNextStep from '#src/components/MyKiva/ParentsNextStep';
import mockIntersectionObserver from '#src/../test/unit/helpers/mockIntersectionObserver';

const trackedClicks = [];
const mockTrackEvent = vi.fn();

const renderComponent = () => render(ParentsNextStep, {
	global: {
		provide: {
			$kvTrackEvent: mockTrackEvent,
		},
		directives: {
			'kv-track-event': {
				mounted(el, binding) {
					trackedClicks.push(binding.value);
				},
			},
		},
	},
});

describe('ParentsNextStep', () => {
	beforeEach(() => {
		trackedClicks.length = 0;
		mockTrackEvent.mockClear();
	});

	it('renders the heading', () => {
		const { getByRole } = renderComponent();

		expect(getByRole('heading', { name: 'Make giving a learning experience for kids' })).toBeTruthy();
	});

	it('links the button to the parents page', () => {
		const { getByRole } = renderComponent();
		const link = getByRole('link', { name: 'Explore Kiva for families' });

		expect(link.getAttribute('href')).toBe('/parents');
	});

	it('tracks button clicks', () => {
		renderComponent();

		expect(trackedClicks).toEqual([['portfolio', 'click', 'next-step-parents']]);
	});

	describe('view tracking', () => {
		let intersectionObserver;

		beforeEach(() => {
			intersectionObserver = mockIntersectionObserver();
		});

		afterEach(() => {
			intersectionObserver.restore();
		});

		it('does not track a view before the card is visible', () => {
			renderComponent();

			expect(mockTrackEvent).not.toHaveBeenCalled();
		});

		it('tracks the view once and stops observing, even if the card scrolls into view again', () => {
			renderComponent();

			intersectionObserver.trigger();
			intersectionObserver.trigger();

			expect(mockTrackEvent).toHaveBeenCalledTimes(1);
			expect(mockTrackEvent).toHaveBeenCalledWith('portfolio', 'view', 'next-step-parents');
			expect(intersectionObserver.instances[0].disconnect).toHaveBeenCalled();
		});

		it('stops observing when unmounted before the card is seen', () => {
			const { unmount } = renderComponent();

			unmount();

			expect(intersectionObserver.instances[0].disconnect).toHaveBeenCalled();
		});
	});
});
