import { expect, it } from 'vitest';
import { formatPeriod } from '../src/i18n/format';

it('shows a period inside one year as that year', () => {
  expect(formatPeriod('2024-09', '2024-12', 'en')).toBe('2024');
  expect(formatPeriod('2024-09', '2024-12', 'es')).toBe('2024');
});
