import {
	BANNER_COOKIE_NAME,
	KIVA_LENDING_CREDIT_COOKIE_NAME,
	setPromoCreditBannerCookie,
	clearPromoCreditBannerCookie,
	getPromoCreditBannerCookie,
	getKivaLendingCreditCookie,
	clearKivaLendingCreditCookie,
	getCustomUpcBannerCookie,
	clearCustomUpcBannerCookie,
	parseCustomUpcBanner,
	CUSTOM_UPC_BANNER_COOKIE_NAME,
} from '#src/util/promoCreditCookie';

describe('promoCreditCookie util', () => {
	it('sets the promo credit banner cookie with correct name, value, and path', () => {
		const cookieStore = {
			set: vi.fn(),
		};

		setPromoCreditBannerCookie(cookieStore);

		expect(cookieStore.set).toHaveBeenCalledWith(
			BANNER_COOKIE_NAME,
			'true',
			{ path: '/' }
		);
	});

	it('clears the promo credit banner cookie with correct name and path', () => {
		const cookieStore = {
			remove: vi.fn(),
		};

		clearPromoCreditBannerCookie(cookieStore);

		expect(cookieStore.remove).toHaveBeenCalledWith(
			BANNER_COOKIE_NAME,
			{ path: '/' }
		);
	});

	it('gets the promo credit banner cookie with correct name', () => {
		const cookieStore = {
			get: vi.fn().mockReturnValue('true'),
		};

		const result = getPromoCreditBannerCookie(cookieStore);

		expect(cookieStore.get).toHaveBeenCalledWith(BANNER_COOKIE_NAME);
		expect(result).toBe('true');
	});

	it('clears the kiva lending credit cookie with correct name and path', () => {
		const cookieStore = {
			remove: vi.fn(),
		};

		clearKivaLendingCreditCookie(cookieStore);

		expect(cookieStore.remove).toHaveBeenCalledWith(
			KIVA_LENDING_CREDIT_COOKIE_NAME,
			{ path: '/' }
		);
	});

	describe('getKivaLendingCreditCookie', () => {
		it('parses URL-encoded JSON cookie from monolith', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('%7B%22amount%22%3A25%2C%22campaign_id%22%3Anull%7D'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(cookieStore.get).toHaveBeenCalledWith(KIVA_LENDING_CREDIT_COOKIE_NAME);
			expect(result).toBe(25);
		});

		it('parses plain JSON cookie', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('{"amount":50,"campaign_id":null}'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(50);
		});

		it('parses plain number for backwards compatibility', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('25'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(25);
		});

		it('returns 0 when cookie value is invalid', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('invalid'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(0);
		});

		it('returns 0 when cookie value is undefined', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue(undefined),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(0);
		});

		it('returns 0 when cookie value is negative', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('-10'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(0);
		});

		it('returns 0 when cookie value is zero', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('0'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(0);
		});

		it('parses decimal values correctly', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('15.50'),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(15.50);
		});

		it('returns 0 when cookie value is empty string', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue(''),
			};

			const result = getKivaLendingCreditCookie(cookieStore);

			expect(result).toBe(0);
		});
	});

	describe('custom upc banner cookie', () => {
		const stored = { c: 'trykiva20', l: '/lp/try-kiva?upc=TryKiva20', t: 'Your $20 credit is waiting' };
		const expected = { link: '/lp/try-kiva?upc=TryKiva20', copy: 'Your $20 credit is waiting' };

		it('reads the raw cookie value', () => {
			const cookieStore = {
				get: vi.fn().mockReturnValue('raw'),
			};

			expect(getCustomUpcBannerCookie(cookieStore)).toBe('raw');
			expect(cookieStore.get).toHaveBeenCalledWith(CUSTOM_UPC_BANNER_COOKIE_NAME);
			expect(CUSTOM_UPC_BANNER_COOKIE_NAME).toBe('kvupcbanner');
		});

		it('clears the cookie on the site path once the code was spent', () => {
			const cookieStore = {
				remove: vi.fn(),
			};

			clearCustomUpcBannerCookie(cookieStore);

			expect(cookieStore.remove).toHaveBeenCalledWith(CUSTOM_UPC_BANNER_COOKIE_NAME, { path: '/' });
		});

		it('parses the URL-encoded JSON the landing page writes', () => {
			expect(parseCustomUpcBanner(encodeURIComponent(JSON.stringify(stored)), 'trykiva20')).toEqual(expected);
		});

		it('parses plain JSON and an already parsed object', () => {
			expect(parseCustomUpcBanner(JSON.stringify(stored), 'trykiva20')).toEqual(expected);
			expect(parseCustomUpcBanner(stored, 'trykiva20')).toEqual(expected);
		});

		it('keeps a percent sign in the copy of the decoded value the cookie store returns', () => {
			const withPercent = { ...stored, t: 'Save 50% today' };
			expect(parseCustomUpcBanner(JSON.stringify(withPercent), 'trykiva20'))
				.toEqual({ ...expected, copy: 'Save 50% today' });
		});

		it('returns the link and copy when the code matches ignoring case', () => {
			expect(parseCustomUpcBanner(stored, 'TryKiva20')).toEqual(expected);
		});

		it('returns null when the code differs', () => {
			expect(parseCustomUpcBanner(stored, 'summer25')).toBeNull();
			expect(parseCustomUpcBanner(stored, null)).toBeNull();
		});

		it('returns null for an absolute, protocol-relative or javascript link', () => {
			// eslint-disable-next-line no-script-url -- the forged value the parser must refuse
			['https://evil.example/', '//evil.example/', 'javascript:alert(1)', ''].forEach(l => {
				expect(parseCustomUpcBanner({ ...stored, l }, 'trykiva20')).toBeNull();
			});
		});

		it('returns null when the cookie is unparsable', () => {
			expect(parseCustomUpcBanner('not json', 'trykiva20')).toBeNull();
			expect(parseCustomUpcBanner('%E0%A4%A', 'trykiva20')).toBeNull();
			expect(parseCustomUpcBanner(null, 'trykiva20')).toBeNull();
			expect(parseCustomUpcBanner(undefined, 'trykiva20')).toBeNull();
			expect(parseCustomUpcBanner(42, 'trykiva20')).toBeNull();
		});

		it('keeps a long copy', () => {
			const copy = 'x'.repeat(400);
			expect(parseCustomUpcBanner({ ...stored, t: copy }, 'trykiva20')).toEqual({ ...expected, copy });
		});

		it('returns copy null when the stored copy is missing, empty or not a string', () => {
			expect(parseCustomUpcBanner({ c: stored.c, l: stored.l }, 'trykiva20'))
				.toEqual({ ...expected, copy: null });
			expect(parseCustomUpcBanner({ ...stored, t: '' }, 'trykiva20')).toEqual({ ...expected, copy: null });
			expect(parseCustomUpcBanner({ ...stored, t: { rich: true } }, 'trykiva20'))
				.toEqual({ ...expected, copy: null });
		});
	});
});
