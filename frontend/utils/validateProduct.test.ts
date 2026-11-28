// Tests for the shelf-life check in validateFullCode: the printed expiry date
// must be exactly production date + shelf life, with no tolerance.
// Run with: npm test (from frontend/).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ProductData } from '../types';
import { validateFullCode } from './validateProduct.ts';

// Run in a timezone behind UTC: date-only strings parse as UTC midnight, and a
// local-time read there lands on the previous day. node --test runs each test
// file in its own process, so this doesn't leak into other files.
process.env.TZ = 'America/New_York';

const product = (overrides: Partial<ProductData> = {}): ProductData => ({
  id: 'p1',
  barcode: '8901234567890',
  productName: 'Test Biscuits',
  batchNumberFormat: '##:## ##@##',
  marketType: 'general',
  mrpApplicable: false,
  mrp: null,
  shelfLife: 179,
  shelfLifeUnit: 'days',
  ...overrides,
});

const validate = (p: ProductData, productionDate: string, expiryDate: string) => {
  const result = validateFullCode({
    product: p,
    batchCode: '16:47 01B11',
    barcode: p.barcode,
    productionDate,
    expiryDate,
    price: '',
    scannedInfoText: '',
  });
  return {
    isValid: result.isValid,
    dates: result.checks.find(c => c.key === 'dates'),
    shelfLife: result.checks.find(c => c.key === 'shelfLife'),
  };
};

const sixMonths = () => product({ shelfLife: 6, shelfLifeUnit: 'months' });

test('expiry exactly production plus shelf-life days passes', () => {
  // Given a 179-day product, when the label reads 27 Sep 2025 → 25 Mar 2026 (179 days)
  const { isValid, shelfLife } = validate(product(), '2025-09-27', '2026-03-25');
  // Then the shelf-life check and the verdict pass
  assert.equal(shelfLife?.passed, true, `shelf-life check should pass, got ${JSON.stringify(shelfLife)}`);
  assert.equal(isValid, true);
});

test('expiry one day late fails', () => {
  // Given a 179-day product, when the label's expiry is 180 days after production
  const { isValid, shelfLife } = validate(product(), '2025-09-27', '2026-03-26');
  // Then it fails
  assert.equal(shelfLife?.passed, false, 'a 180-day gap must fail a 179-day shelf life');
  assert.equal(isValid, false);
});

test('expiry one day early fails', () => {
  // Given a 179-day product, when the label's expiry is 178 days after production
  const { isValid, shelfLife } = validate(product(), '2025-09-27', '2026-03-24');
  // Then it fails
  assert.equal(shelfLife?.passed, false, 'a 178-day gap must fail a 179-day shelf life');
  assert.equal(isValid, false);
});

test('expiry exactly production plus shelf-life months passes', () => {
  // Given a 6-month product, when the label reads 27 Sep 2025 → 27 Mar 2026
  const { shelfLife } = validate(sixMonths(), '2025-09-27', '2026-03-27');
  // Then it passes
  assert.equal(shelfLife?.passed, true, `6 months from 27 Sep is 27 Mar, got ${JSON.stringify(shelfLife)}`);
});

test('expiry one day off a month-based shelf life fails', () => {
  // Given a 6-month product, when the label's expiry is one day short
  const { shelfLife } = validate(sixMonths(), '2025-09-27', '2026-03-26');
  // Then it fails
  assert.equal(shelfLife?.passed, false, 'one day short of 6 months must fail');
});

test('month-based shelf life from a month end lands on the last day of the target month', () => {
  // Given a 6-month product, when production is 31 Aug and expiry is 28 Feb
  const { shelfLife } = validate(sixMonths(), '2025-08-31', '2026-02-28');
  // Then it passes (February has no 31st)
  assert.equal(shelfLife?.passed, true, `31 Aug + 6 months is 28 Feb 2026, got ${JSON.stringify(shelfLife)}`);
});

test('month-only ISO dates are read as the first of that month', () => {
  // Given a 6-month product, when OCR returns month-only dates March → September
  const { shelfLife } = validate(sixMonths(), '2025-03', '2025-09');
  // Then 1 Mar + 6 months = 1 Sep passes
  assert.equal(shelfLife?.passed, true, `2025-03 + 6 months is 2025-09, got ${JSON.stringify(shelfLife)}`);
});

test('ISO dates with a UTC time are read by their written date', () => {
  // Given a 6-month product, when OCR returns dates with a UTC midnight time
  const { shelfLife } = validate(sixMonths(), '2025-03-01T00:00:00Z', '2025-09-01T00:00:00Z');
  // Then 1 Mar + 6 months = 1 Sep passes
  assert.equal(shelfLife?.passed, true, `got ${JSON.stringify(shelfLife)}`);
});

test('an impossible date is reported as unreadable, not rolled over', () => {
  // Given a 179-day product, when OCR misreads production as 31 September
  const { isValid, dates } = validate(product(), '2025-09-31', '2026-03-29');
  // Then the dates check fails instead of reading it as 1 October
  assert.equal(dates?.passed, false, `31 Sep doesn't exist, got ${JSON.stringify(dates)}`);
  assert.equal(isValid, false);
});

test('an out-of-range shelf life fails the check instead of throwing', () => {
  // Given a mistyped shelf life far beyond JavaScript's date range
  const huge = product({ shelfLife: 200_000_000 });
  // When a label is validated, then it fails cleanly
  const { isValid, shelfLife } = validate(huge, '2025-09-27', '2026-03-25');
  assert.equal(shelfLife?.passed, false);
  assert.equal(isValid, false);
});
