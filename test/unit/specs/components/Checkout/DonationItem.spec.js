/* eslint-disable import/no-extraneous-dependencies -- @vue/test-utils devDependency */
import { mdiPencilOutline } from '@mdi/js';
import { flushPromises } from '@vue/test-utils';
import DonationItem from '#src/components/Checkout/DonationItem';
import { nextTick, ref } from 'vue';
import { render, fireEvent } from '@testing-library/vue';
import useCheckoutTipExperimentCopy from '#src/composables/useCheckoutTipExperimentCopy';
import { NEW_USERS_CHECKOUT_EXP_INJECT_KEY } from '#src/util/newUsersCheckoutExp';
import { globalOptions } from '../../../specUtils';

vi.mock('#src/composables/useCheckoutTipExperimentCopy', () => ({ default: vi.fn() }));

const seasonalSetting = ref({
	general: { seasonalTipRateEnabled: { key: 'seasonal_tip_rate.enabled', value: 'false' } },
});

vi.mock('#src/composables/useApolloQuery', () => ({
	default: () => ({ result: seasonalSetting, loading: ref(false), error: ref(null) }),
}));

// The named tip ask. Reads the borrowers out of the basket so the copy says who the money is
// for, and falls back to the existing wording wherever there is no borrower to name.
describe('DonationItem tip ask copy', () => {
	const call = (name, context) => DonationItem.computed[name].call(context);

	const askContext = ({ names = ['Maria'], loanCount = 1, loanReservationTotal = 25 } = {}) => {
		const context = {
			borrowerNames: names,
			loanCount,
			loanReservationTotal,
			hasLoans: loanCount > 0,
			isCampaignDonation: false,
			showTipFromBalanceVariant: true,
		};
		// Mirror the component: these computeds read one another
		context.loanNoun = call('loanNoun', context);
		context.firstBorrowerName = call('firstBorrowerName', context);
		context.showTipAskVariant = call('showTipAskVariant', context);
		context.loanTotalDisplay = call('loanTotalDisplay', context);
		context.tipAskHeader = call('tipAskHeader', context);
		context.tipAskTagline = call('tipAskTagline', context);
		return context;
	};

	it.each([
		[
			'one loan',
			{ names: ['Maria'], loanCount: 1, loanReservationTotal: 25 },
			"Cover the cost of Maria's loan?",
			"100% of your $25 goes to Maria's loan — your donation helps Kiva get it there.",
		],
		[
			'two loans',
			{ names: ['Maria', 'Joice'], loanCount: 2, loanReservationTotal: 50 },
			"Cover the cost of Maria and Joice's loans?",
			'100% of your $50 goes toward these loans — your donation helps Kiva get it there.',
		],
		[
			'three loans',
			{ names: ['Maria', 'Joice', 'Ana'], loanCount: 3, loanReservationTotal: 75 },
			"Cover the cost of Maria's loan and 2 others?",
			'100% of your $75 goes toward these loans — your donation helps Kiva get it there.',
		],
	])('names the borrowers with %s', (label, overrides, expectedHeader, expectedTagline) => {
		const context = askContext(overrides);

		expect(call('basketDonationHeader', context)).toBe(expectedHeader);
		expect(call('basketDonationTagline', context)).toBe(expectedTagline);
		expect(call('donationDetailsLink', context)).toBe('Learn more');
	});

	// LoanReservation.loan is nullable, so BasketItemsList can filter a name out and leave fewer
	// names than loans. The count still describes the basket, but the plural has to follow it.
	it.each([
		[2, ['Maria'], "Cover the cost of Maria's loan and 1 other?"],
		[3, ['Maria'], "Cover the cost of Maria's loan and 2 others?"],
	])('handles %i loans with only one borrower name', (loanCount, names, expected) => {
		expect(call('tipAskHeader', askContext({ names, loanCount }))).toBe(expected);
	});

	// A name already ending in s takes a bare apostrophe, via the same helper the upsell uses
	it('does not double up the possessive on a name ending in s', () => {
		const context = askContext({ names: ['Carlos'], loanCount: 1 });

		expect(call('basketDonationHeader', context)).toBe("Cover the cost of Carlos' loan?");
	});

	it('keeps the cents when the loan total is not whole', () => {
		const context = askContext({ names: ['Maria'], loanCount: 1, loanReservationTotal: 27.5 });

		expect(call('basketDonationTagline', context))
			.toBe("100% of your $27.50 goes to Maria's loan — your donation helps Kiva get it there.");
	});

	it.each([
		[
			'control',
			{ showTipFromBalanceVariant: false, names: ['Maria'], loanCount: 1 },
			'Help cover the cost of your loan',
		],
		[
			'no borrower name to use',
			{ showTipFromBalanceVariant: true, names: [], loanCount: 2 },
			'Help cover the cost of your loans',
		],
		[
			'a basket with no loans',
			{ showTipFromBalanceVariant: true, names: [], loanCount: 0 },
			'Donate to Kiva',
		],
	])('falls back to the existing copy for %s', (
		label,
		{ showTipFromBalanceVariant, ...overrides },
		expectedHeader,
	) => {
		const context = { ...askContext(overrides), showTipFromBalanceVariant };
		context.showTipAskVariant = call('showTipAskVariant', context);

		expect(call('basketDonationHeader', context)).toBe(expectedHeader);
		expect(call('donationDetailsLink', context)).toBe('Learn how Kiva uses your donation');
	});
});

// canHostTipFromBalanceToggle decides whether KivaCreditTipToggle mounts at all, and the
// toggle is what fires the experiment exposure event. A donation row that wrongly reports
// false costs exposure in both arms; one that wrongly reports true mounts a second toggle
// alongside the basket-list copy, double counting.
describe('DonationItem canHostTipFromBalanceToggle', () => {
	const canHost = context => DonationItem.computed.canHostTipFromBalanceToggle.call(context);

	it('hosts the toggle on an ordinary tip row', () => {
		expect(canHost({ isCampaignDonation: false, orderTotalVariant: false })).toBe(true);
	});

	it.each([
		['a campaign donation', { isCampaignDonation: true, orderTotalVariant: false }],
		['the order totals copy of the row', { isCampaignDonation: false, orderTotalVariant: true }],
	])('does not host the toggle on %s', (label, context) => {
		expect(canHost(context)).toBe(false);
	});
});

// Eligibility is computed once on the checkout page and injected, so this only decides where
// the compressed layout may apply â not who is in the experiment.
describe('DonationItem showTipFromBalanceVariant', () => {
	const showVariant = ({ tip = '3.75', ...context }) => DonationItem.computed
		.showTipFromBalanceVariant.call({ donation: { price: tip }, ...context });

	it('shows the variant styling for an eligible lender', () => {
		expect(showVariant({
			tipFromBalanceEligible: true,
			canHostTipFromBalanceToggle: true,
		})).toBe(true);
	});

	// One boolean now covers control, an unresolved assignment, no balance, no loans, a team
	// membership and the deposit ceiling â the page decides, this row just follows
	it('keeps the existing styling for anyone ineligible', () => {
		expect(showVariant({
			tipFromBalanceEligible: false,
			canHostTipFromBalanceToggle: true,
		})).toBe(false);
	});

	it('stays off wherever the toggle cannot be hosted, even when eligible', () => {
		expect(showVariant({
			tipFromBalanceEligible: true,
			canHostTipFromBalanceToggle: false,
		})).toBe(false);
	});

	// A zeroed tip keeps the treatment: the switch and its label go, but the copy and layout
	// staying put means the page never flips back to the control mid-checkout
	it('keeps the variant styling at a zero tip, where only the switch goes', () => {
		expect(showVariant({
			tipFromBalanceEligible: true,
			canHostTipFromBalanceToggle: true,
			tip: '0.00',
		})).toBe(true);
	});
});

// Exercised at the method level to keep the focus on the error branch rather than the rendered item.
describe('DonationItem.vue updating a donation while a checkout is running', () => {
	const createContext = errors => ({
		apollo: { mutate: vi.fn().mockResolvedValue({ errors }) },
		amount: '5.00',
		cachedAmount: '$3.00',
		donation: { isTip: true },
		editDonation: true,
		$emit: vi.fn(),
		$showTipMsg: vi.fn(),
		$kvTrackEvent: vi.fn(),
	});

	it.each([
		['checkout_in_progress'],
		['shop.checkoutInProgress'],
	])('shows the checkout in progress message for %s and reverts the amount', async code => {
		const { CHECKOUT_IN_PROGRESS_MESSAGE } = await import('#src/util/basketUtils');
		const context = createContext([{ message: 'engineer placeholder copy', extensions: { code } }]);

		DonationItem.methods.updateDonation.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith(CHECKOUT_IN_PROGRESS_MESSAGE, 'error');
		expect(context.amount).toBe('$3.00');
	});

	it('still shows the backend message for unrelated errors', async () => {
		const context = createContext([{ message: 'something else went wrong', extensions: { code: 'other' } }]);

		DonationItem.methods.updateDonation.call(context);
		await flushPromises();

		expect(context.$showTipMsg).toHaveBeenCalledWith('something else went wrong', 'error');
	});
});

describe('DonationItem checkout tip copy experiment', () => {
	const call = (name, context) => DonationItem.computed[name].call(context);

	const copyContext = ({
		experimentCopy = vi.fn(() => null),
		loanCount = 2,
		isCampaignDonation = false,
		showTipAskVariant = false,
		hasKivaCards = false,
	} = {}) => {
		const context = {
			experimentCopy,
			loanCount,
			isCampaignDonation,
			showTipAskVariant,
			hasKivaCards,
			hasLoans: loanCount > 0,
			tipAskHeader: 'Cover the cost of these loans?',
			tipAskTagline: '100% of your $50 goes toward these loans — your donation helps Kiva get it there.',
		};
		context.loanNoun = call('loanNoun', context);
		context.experimentTipTitle = call('experimentTipTitle', context);
		context.experimentTipTagline = call('experimentTipTagline', context);
		context.showsExperimentTipTitle = call('showsExperimentTipTitle', context);
		context.showsExperimentTipTagline = call('showsExperimentTipTagline', context);
		return context;
	};

	it('exposes the experiment copy helpers from setup', () => {
		const copy = vi.fn();
		const trackExposure = vi.fn();
		useCheckoutTipExperimentCopy.mockReturnValue({ copy, trackExposure });

		const setup = DonationItem.setup({ donation: { price: '5.00' }, loanReservationTotal: 25 });

		expect(setup).toMatchObject({ experimentCopy: copy, trackCopyExposure: trackExposure });
	});

	it('asks for the headline with the plural placeholder for several loans', () => {
		const experimentCopy = vi.fn(() => 'A better tip title');
		const context = { experimentCopy, loanCount: 2 };
		context.loanNoun = call('loanNoun', context);

		expect(call('experimentTipTitle', context)).toBe('A better tip title');
		expect(experimentCopy).toHaveBeenCalledWith('headline', { loans: 'loans' });
	});

	it('asks for the headline with the singular placeholder for one loan', () => {
		const experimentCopy = vi.fn(() => null);
		const context = { experimentCopy, loanCount: 1 };
		context.loanNoun = call('loanNoun', context);

		call('experimentTipTitle', context);
		expect(experimentCopy).toHaveBeenCalledWith('headline', { loans: 'loan' });
	});

	it('renders the experiment title for a basket with loans', () => {
		const context = copyContext({ experimentCopy: vi.fn(() => 'A better tip title') });
		expect(call('basketDonationHeader', context)).toBe('A better tip title');
	});

	it('falls back to the hardcoded title when there is no experiment copy', () => {
		expect(call('basketDonationHeader', copyContext())).toBe('Help cover the cost of your loans');
		expect(call('basketDonationHeader', copyContext({ loanCount: 1 }))).toBe('Help cover the cost of your loan');
	});

	it('keeps the giving fund and no-loans titles', () => {
		const campaign = copyContext({ experimentCopy: vi.fn(() => 'A better tip title'), isCampaignDonation: true });
		expect(call('basketDonationHeader', campaign)).toBe('Donate to a giving fund');

		const noLoans = copyContext({ experimentCopy: vi.fn(() => 'A better tip title'), loanCount: 0 });
		expect(call('basketDonationHeader', noLoans)).toBe('Donate to Kiva');
	});

	it('lets the tip ask variant win over the experiment title', () => {
		const context = copyContext({ experimentCopy: vi.fn(() => 'A better tip title'), showTipAskVariant: true });
		expect(call('basketDonationHeader', context)).toBe(context.tipAskHeader);
	});

	describe('exposure tracking in created', () => {
		const createdContext = (overrides = {}) => {
			const context = {
				donation: { price: '25.00' },
				loanCount: 2,
				hasLoans: true,
				isCampaignDonation: false,
				showTipAskVariant: false,
				experimentTipTitle: 'A better tip title',
				experimentTipTagline: null,
				trackCopyExposure: vi.fn(),
				$kvTrackEvent: vi.fn(),
				...overrides,
			};
			// created() reads the computeds, so derive them from the context like the component would
			context.showsExperimentTipTitle = call('showsExperimentTipTitle', context);
			context.showsExperimentTipTagline = call('showsExperimentTipTagline', context);
			return context;
		};

		it('sends one exposure event when the experiment title is shown and the tip is above zero', () => {
			const context = createdContext();
			DonationItem.created.call(context);

			expect(context.trackCopyExposure).toHaveBeenCalledTimes(1);
			expect(context.trackCopyExposure).toHaveBeenCalledWith('basket', 'EXP-MP-3264-Oct2026');
		});

		it('sends one exposure event when only the tagline carries experiment copy', () => {
			const context = createdContext({ experimentTipTitle: null, experimentTipTagline: 'A better tagline' });
			DonationItem.created.call(context);

			expect(context.trackCopyExposure).toHaveBeenCalledTimes(1);
			expect(context.trackCopyExposure).toHaveBeenCalledWith('basket', 'EXP-MP-3264-Oct2026');
		});

		it.each([
			['a zero tip', { donation: { price: '0.00' } }],
			['a giving fund donation', { isCampaignDonation: true }],
			['the tip ask variant', { showTipAskVariant: true }],
			['a basket without loans', { hasLoans: false, loanCount: 0 }],
			['the hardcoded title', { experimentTipTitle: null }],
		])('sends no exposure for %s', (name, overrides) => {
			const context = createdContext(overrides);
			DonationItem.created.call(context);

			expect(context.trackCopyExposure).not.toHaveBeenCalled();
		});
	});

	it('builds the loan noun from the count', () => {
		expect(call('loanNoun', { loanCount: 1 })).toBe('loan');
		expect(call('loanNoun', { loanCount: 2 })).toBe('loans');
		expect(call('loanNoun', { loanCount: 0 })).toBe('loans');
	});

	it('asks for the subHeadline with the loans placeholder filled', () => {
		const experimentCopy = vi.fn(() => 'A better tagline');
		const context = copyContext({ experimentCopy });

		expect(context.experimentTipTagline).toBe('A better tagline');
		expect(experimentCopy).toHaveBeenCalledWith('subHeadline', { loans: 'loans' });
	});

	it('renders the experiment tagline for a basket with loans', () => {
		const context = copyContext({ experimentCopy: vi.fn(() => 'A better tagline') });
		expect(call('basketDonationTagline', context)).toBe('A better tagline');
	});

	it('falls back to the hardcoded tagline when there is no experiment copy', () => {
		expect(call('basketDonationTagline', copyContext())).toBe(
			// eslint-disable-next-line max-len
			'100% of your loan supports borrowers — we never take a fee. As a nonprofit, we rely on donations to advance our mission of expanding financial access.',
		);
	});

	it('keeps the no-loans tagline hardcoded even with experiment copy present', () => {
		const context = copyContext({ experimentCopy: vi.fn(() => 'A better tagline'), loanCount: 0 });
		expect(call('basketDonationTagline', context)).toBe(
			// eslint-disable-next-line max-len
			'100% of loans support borrowers — we never take a fee. As a nonprofit, we rely on donations to advance our mission of expanding financial access.',
		);
	});

	it('keeps the giving fund, tip ask and kiva card taglines', () => {
		const copy = vi.fn(() => 'A better tagline');
		const campaign = copyContext({ experimentCopy: copy, isCampaignDonation: true });
		// eslint-disable-next-line max-len
		expect(call('basketDonationTagline', campaign)).toBe('Your donation will be lent out to a critical impact area.');

		const tipAsk = copyContext({ experimentCopy: copy, showTipAskVariant: true });
		expect(call('basketDonationTagline', tipAsk)).toBe(tipAsk.tipAskTagline);

		const kivaCards = copyContext({ experimentCopy: copy, loanCount: 0, hasKivaCards: true });
		expect(call('basketDonationTagline', kivaCards)).toBe(
			// eslint-disable-next-line max-len
			'100% of your Kiva Card money goes to the people you support — we never take a fee. As a nonprofit, we rely on donations to advance our mission.',
		);
	});
});

describe('DonationItem preset buttons in the new users checkout', () => {
	const NudgeStub = {
		name: 'DonationNudgeLightbox',
		props: ['visible', 'updateDonationTo'],
		methods: { expandNudgeLightbox() {} },
		template: `<div data-testid="nudge-lightbox" :data-visible="String(visible)">
			<button data-testid="nudge-no-donation" @click="updateDonationTo('0')">No donation</button>
		</div>`,
	};

	const renderItem = ({
		variant = true,
		price = '5.00',
		isUserEdited = true,
		loanCount = 1,
		campaignId = null,
		mutationResult = { data: {} },
	} = {}) => {
		useCheckoutTipExperimentCopy.mockReturnValue({ copy: () => null, trackExposure: vi.fn() });
		const kvTrackEvent = vi.fn();
		const mutate = vi.fn().mockResolvedValue(mutationResult);
		const utils = render(DonationItem, {
			props: {
				donation: {
					price, isTip: true, isUserEdited, metadata: campaignId ? { campaignId } : null,
				},
				loanCount,
				loanReservationTotal: 25,
			},
			global: {
				...globalOptions,
				provide: {
					...globalOptions.provide,
					apollo: { mutate },
					[NEW_USERS_CHECKOUT_EXP_INJECT_KEY]: ref(variant),
				},
				mocks: { ...globalOptions.mocks, $kvTrackEvent: kvTrackEvent, $showTipMsg: vi.fn() },
				stubs: { DonationNudgeLightbox: NudgeStub, KivaCreditTipToggle: true, DonateRepayments: true },
			},
		});
		return { ...utils, kvTrackEvent, mutate };
	};

	it('replaces the edit pencil with the presets in the variant', () => {
		const { queryByTestId } = renderItem();

		expect(queryByTestId('basket-donation-preset-2')).not.toBeNull();
		expect(queryByTestId('basket-donation-edit-button-combined')).toBeNull();
		expect(queryByTestId('basket-donation-edit-button-mobile-amount')).toBeNull();
	});

	it('keeps the existing donation copy and links in the variant row', () => {
		const { getByTestId } = renderItem();

		expect(getByTestId('basket-donation-title').textContent.trim()).toBe('Help cover the cost of your loan');
		expect(getByTestId('basket-donation-tagline').textContent).toContain('we never take a fee');
		expect(getByTestId('basket-donation-info-lightbox').textContent.trim())
			.toBe('Learn how Kiva uses your donation');
	});

	it.each([
		['control', { variant: false }],
		['a giving fund donation', { campaignId: 7 }],
		['a basket without loans', { loanCount: 0 }],
	])('keeps the current row for %s', (label, options) => {
		const { queryByTestId } = renderItem(options);

		expect(queryByTestId('basket-donation-preset-2')).toBeNull();
	});

	it('saves the preset the user picks and marks it selected', async () => {
		const { getByTestId, mutate } = renderItem();

		await fireEvent.click(getByTestId('basket-donation-preset-1'));
		await flushPromises();

		expect(mutate).toHaveBeenCalledWith(expect.objectContaining({
			variables: expect.objectContaining({ price: '3.75' }),
		}));
		expect(getByTestId('basket-donation-preset-1').getAttribute('aria-pressed')).toBe('true');
		expect(getByTestId('basket-donation-preset-1').disabled).toBe(false);
	});

	it('opens the donation modal from Other with the existing edit event', async () => {
		const { getByTestId, kvTrackEvent } = renderItem();

		await fireEvent.click(getByTestId('basket-donation-preset-other'));

		expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'Edit Donation');
		expect(getByTestId('nudge-lightbox').dataset.visible).toBe('true');
	});

	it('defaults a tip the user has not set to the higher preset once', async () => {
		const { mutate } = renderItem({ price: '3.00', isUserEdited: false });
		await flushPromises();

		expect(mutate).toHaveBeenCalledTimes(1);
		expect(mutate).toHaveBeenCalledWith(expect.objectContaining({
			variables: expect.objectContaining({ price: '5.00' }),
		}));
	});

	it('disables the presets while the default is saving', async () => {
		const { getByTestId } = renderItem({ price: '3.00', isUserEdited: false });
		await nextTick();

		expect(getByTestId('basket-donation-preset-1').disabled).toBe(true);
		await flushPromises();
		expect(getByTestId('basket-donation-preset-1').disabled).toBe(false);
	});

	it.each([
		['a preset', 'basket-donation-preset-1', '3.75'],
		['no donation in the modal', 'nudge-no-donation', '0.00'],
	])('keeps %s the user chose when the loan amount changes', async (label, testId, price) => {
		const { getByTestId, mutate, rerender } = renderItem({ price: '3.00', isUserEdited: false });
		await flushPromises();

		await fireEvent.click(getByTestId(testId));
		await flushPromises();
		expect(mutate).toHaveBeenLastCalledWith(expect.objectContaining({
			variables: expect.objectContaining({ price }),
		}));
		mutate.mockClear();
		await rerender({ loanReservationTotal: 50 });
		await flushPromises();

		expect(mutate).not.toHaveBeenCalled();
	});

	it.each([
		['a zero tip the user chose', { price: '0.00', isUserEdited: true }],
		['a tip already at the default', { price: '5.00', isUserEdited: false }],
		['control', { price: '3.00', isUserEdited: false, variant: false }],
	])('leaves %s alone', async (label, options) => {
		const { mutate } = renderItem(options);
		await flushPromises();

		expect(mutate).not.toHaveBeenCalled();
	});

	it('re-enables the presets and keeps the amount when the save fails', async () => {
		const { getByTestId, mutate } = renderItem({ mutationResult: { errors: [{ message: 'nope' }] } });

		await fireEvent.click(getByTestId('basket-donation-preset-1'));
		await flushPromises();

		expect(mutate).toHaveBeenCalledTimes(1);
		expect(getByTestId('basket-donation-preset-2').getAttribute('aria-pressed')).toBe('true');
		expect(getByTestId('basket-donation-preset-1').disabled).toBe(false);
	});

	it('shows neither presets nor an edit pencil while the preset amounts load', () => {
		const loaded = seasonalSetting.value;
		seasonalSetting.value = null;
		try {
			const { queryByTestId } = renderItem();

			expect(queryByTestId('basket-donation-preset-1')).toBeNull();
			expect(queryByTestId('basket-donation-edit-button-combined')).toBeNull();
		} finally {
			seasonalSetting.value = loaded;
		}
	});

	describe('giving fund row', () => {
		it('shows the fixed giving fund donation with a Remove link and no presets', () => {
			const { getByTestId, queryByTestId } = renderItem({ campaignId: 7, price: '25.00' });

			const row = getByTestId('basket-giving-fund-row');
			expect(row.textContent).toContain('Donate to a giving fund');
			expect(row.textContent).toContain('Your donation will be lent out to a critical impact area.');
			expect(row.textContent).toContain('Learn more about giving funds');
			expect(row.textContent).toContain('$25.00');
			expect(getByTestId('basket-giving-fund-remove').textContent.trim()).toBe('Remove');
			expect(queryByTestId('basket-donation-preset-1')).toBeNull();
		});

		it('removes the giving fund donation as a $0 donation to Kiva', async () => {
			const { getByTestId, mutate, emitted } = renderItem({ campaignId: 7, price: '25.00' });

			await fireEvent.click(getByTestId('basket-giving-fund-remove'));
			await flushPromises();

			expect(mutate).toHaveBeenCalledWith(expect.objectContaining({
				variables: expect.objectContaining({ price: '0.00', clearMetadata: true }),
			}));
			expect(emitted().refreshtotals).toHaveLength(1);
		});

		it('keeps the current giving fund row for control', () => {
			const { queryByTestId } = renderItem({ variant: false, campaignId: 7 });

			expect(queryByTestId('basket-giving-fund-row')).toBeNull();
		});
	});

	describe('donation-only row', () => {
		const donationOnly = { loanCount: 0, price: '100.00' };

		it('shows the donation amount with a pencil to edit it', () => {
			const { getByTestId, queryByTestId } = renderItem(donationOnly);

			const row = getByTestId('basket-donation-only-row');
			expect(getByTestId('basket-donation-title').textContent.trim()).toBe('Donate to Kiva');
			expect(row.textContent).toContain('100% of loans support borrowers');
			expect(getByTestId('basket-donation-edit-button-combined').textContent).toContain('$100.00');
			expect(queryByTestId('basket-donation-edit-input')).toBeNull();
		});

		it('sets the amount in the regular weight with an outlined pencil', () => {
			const { getByTestId } = renderItem(donationOnly);

			const edit = getByTestId('basket-donation-edit-button-combined');
			expect(edit.className).toContain('tw-font-light');
			expect(edit.querySelector('path').getAttribute('d')).toBe(mdiPencilOutline);
		});

		it('edits the amount in place and saves it with Update', async () => {
			const { getByTestId, mutate, kvTrackEvent } = renderItem(donationOnly);

			await fireEvent.click(getByTestId('basket-donation-edit-button-combined'));
			expect(kvTrackEvent).toHaveBeenCalledWith('basket', 'Edit Donation');

			await fireEvent.update(getByTestId('basket-donation-edit-input'), '50');
			await fireEvent.click(getByTestId('basket-donation-edit-submit'));
			await flushPromises();

			expect(mutate).toHaveBeenCalledWith(expect.objectContaining({
				variables: expect.objectContaining({ price: '50.00' }),
			}));
			expect(getByTestId('basket-donation-edit-button-combined').textContent).toContain('$50.00');
		});

		it.each([
			[1280, 'tw-min-h-4'],
			[390, 'tw-min-h-6'],
		])('sizes Update for a %ipx screen', async (width, heightClass) => {
			const original = window.innerWidth;
			window.innerWidth = width;
			try {
				const { getByTestId } = renderItem(donationOnly);

				await fireEvent.click(getByTestId('basket-donation-edit-button-combined'));

				expect(getByTestId('basket-donation-edit-submit').innerHTML).toContain(heightClass);
			} finally {
				window.innerWidth = original;
			}
		});

		it('resizes Update when the window crosses the large breakpoint while editing', async () => {
			const original = window.innerWidth;
			window.innerWidth = 390;
			try {
				const { getByTestId } = renderItem(donationOnly);
				await fireEvent.click(getByTestId('basket-donation-edit-button-combined'));

				window.innerWidth = 1280;
				window.dispatchEvent(new Event('resize'));
				await nextTick();

				expect(getByTestId('basket-donation-edit-submit').innerHTML).toContain('tw-min-h-4');
			} finally {
				window.innerWidth = original;
			}
		});

		it('keeps the Kiva Card copy for a basket of Kiva Cards and a donation', () => {
			const { getByTestId } = render(DonationItem, {
				props: {
					donation: {
						price: '5.00', isTip: true, isUserEdited: true, metadata: null
					},
					loanCount: 0,
					kivaCardsCount: 1,
				},
				global: {
					...globalOptions,
					provide: { ...globalOptions.provide, [NEW_USERS_CHECKOUT_EXP_INJECT_KEY]: ref(true) },
					stubs: { DonationNudgeLightbox: true, KivaCreditTipToggle: true, DonateRepayments: true },
				},
			});

			expect(getByTestId('basket-donation-only-row')).toBeTruthy();
			expect(getByTestId('basket-donation-tagline').textContent).toContain('your Kiva Card money');
		});

		it('keeps the current row for control', () => {
			const { queryByTestId } = renderItem({ ...donationOnly, variant: false });

			expect(queryByTestId('basket-donation-only-row')).toBeNull();
		});
	});
});
