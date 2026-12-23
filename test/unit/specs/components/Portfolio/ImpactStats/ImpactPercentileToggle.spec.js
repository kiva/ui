import { fireEvent, render } from '@testing-library/vue';
import { globalOptions } from '#src/../test/unit/specUtils';
import ImpactPercentileToggle from '#src/components/Portfolio/ImpactStats/ImpactPercentileToggle';

const renderToggle = (modelValue = 'year') => render(ImpactPercentileToggle, {
	props: { modelValue },
	global: { ...globalOptions },
});

describe('ImpactPercentileToggle', () => {
	it('groups the periods as "Percentile period"', () => {
		const { getByRole } = renderToggle();

		getByRole('group', { name: 'Percentile period' });
	});

	it.each(['year', 'lifetime'])('marks the selected period as pressed (%s)', period => {
		const { getByRole } = renderToggle(period);
		const pressed = name => getByRole('button', { name }).getAttribute('aria-pressed');

		expect(pressed('This year')).toBe(String(period === 'year'));
		expect(pressed('Lifetime')).toBe(String(period === 'lifetime'));
	});

	it('emits the period picked', async () => {
		const { getByRole, emitted } = renderToggle('year');

		await fireEvent.click(getByRole('button', { name: 'Lifetime' }));

		expect(emitted()['update:modelValue']).toEqual([['lifetime']]);
	});
});
