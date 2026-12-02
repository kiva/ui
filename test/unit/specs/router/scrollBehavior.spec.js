import { scrollBehavior } from '#src/router/index';

const hashRoute = hash => ({ hash, query: {} });

describe('scrollBehavior', () => {
	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('offsets a hash scroll by the target\'s scroll-margin-top', () => {
		document.body.innerHTML = '<h2 id="achievements"></h2>';
		vi.spyOn(window, 'getComputedStyle').mockReturnValue({ scrollMarginTop: '48px' });

		expect(scrollBehavior(hashRoute('#achievements'))).toEqual({
			el: '#achievements',
			top: 48,
			behavior: 'smooth',
		});
	});

	it('uses no offset when the target sets none', () => {
		document.body.innerHTML = '<h2 id="achievements"></h2>';
		vi.spyOn(window, 'getComputedStyle').mockReturnValue({ scrollMarginTop: '0px' });

		expect(scrollBehavior(hashRoute('#achievements'))).toEqual({
			el: '#achievements',
			top: 0,
			behavior: 'smooth',
		});
	});

	it('uses no offset when the target is missing', () => {
		expect(scrollBehavior(hashRoute('#missing'))).toEqual({
			el: '#missing',
			top: 0,
			behavior: 'smooth',
		});
	});

	it('does not throw for a hash that is not a valid selector', () => {
		document.body.innerHTML = '<h2 id="1abc"></h2>';
		vi.spyOn(window, 'getComputedStyle').mockReturnValue({ scrollMarginTop: '16px' });

		expect(scrollBehavior(hashRoute('#1abc'))).toEqual({
			el: '#1abc',
			top: 16,
			behavior: 'smooth',
		});
	});

	it('returns the saved position when there is no hash', () => {
		const savedPosition = { left: 0, top: 640 };

		expect(scrollBehavior(hashRoute(''), {}, savedPosition)).toBe(savedPosition);
	});

	it('scrolls to the top of the page otherwise', () => {
		expect(scrollBehavior(hashRoute(''), {}, null)).toEqual({ left: 0, top: 0 });
	});
});
