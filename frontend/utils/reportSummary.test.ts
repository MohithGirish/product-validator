// Tests for the data behind the printable History report: summarizeHistory (the
// pass/fail totals) and reportTable (which columns each role gets and how a
// record becomes a row).
// Run with: npm test (from frontend/).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeHistory, reportTable, hasUnnamedAuthors } from './reportSummary.ts';
import type { ReportRecord } from './reportSummary.ts';

const records = (...results: boolean[]) => results.map(isValid => ({ isValid }));

test('counts passed and failed records separately', () => {
  const summary = summarizeHistory(records(true, false, true, true, false));

  assert.deepEqual(
    { total: summary.total, passed: summary.passed, failed: summary.failed },
    { total: 5, passed: 3, failed: 2 },
  );
});

test('pass rate is a whole-number percentage rounded to the nearest', () => {
  assert.equal(summarizeHistory(records(true, true, false)).passRate, 67);
});

test('empty history has a pass rate of 0, not NaN', () => {
  const summary = summarizeHistory([]);

  assert.deepEqual(summary, { total: 0, passed: 0, failed: 0, passRate: 0 });
});

const record = (overrides: Partial<ReportRecord> = {}): ReportRecord => ({
  id: 'r1',
  userId: 'user-001',
  timestamp: '2026-12-16T09:00:00.000Z',
  isValid: true,
  productName: 'Test Biscuits',
  extractedBatch: '16:47 01B10',
  extractedBarcode: '8901234567810',
  ...overrides,
});

const users = new Map([['user-001', 'User1']]);

test('staff table has no By column', () => {
  assert.deepEqual(
    reportTable([record()]).headings,
    ['Time', 'Product', 'Batch No.', 'Barcode', 'Result', 'Reason'],
  );
});

test('admin table adds a By column right after Time', () => {
  assert.deepEqual(
    reportTable([record()], users).headings,
    ['Time', 'By', 'Product', 'Batch No.', 'Barcode', 'Result', 'Reason'],
  );
});

test('an admin row shows the name of the user who ran the check', () => {
  assert.equal(reportTable([record({ userId: 'user-001' })], users).rows[0].cells[1], 'User1');
});

test('a record whose author is not in the user list shows Unknown', () => {
  assert.equal(reportTable([record({ userId: 'user-999' })], users).rows[0].cells[1], 'Unknown');
});

test('a staff report never has unnamed authors, because it has no By column', () => {
  assert.equal(hasUnnamedAuthors([record({ userId: 'user-999' })]), false);
});

test('an admin report with every author in the user list has no unnamed authors', () => {
  assert.equal(hasUnnamedAuthors([record({ userId: 'user-001' })], users), false);
});

test('an admin report is flagged when an author is not in the user list, for example when the list failed to load', () => {
  assert.equal(hasUnnamedAuthors([record({ userId: 'user-001' }), record({ userId: 'user-999' })], users), true);
  assert.equal(hasUnnamedAuthors([record()], new Map()), true);
});

test('a failed record reads FAIL with its reason', () => {
  const [row] = reportTable([record({ isValid: false, failureReason: 'Expiry date is wrong' })]).rows;

  assert.deepEqual(row.cells.slice(-2), ['FAIL', 'Expiry date is wrong']);
});

test('a passed record reads PASS with an empty reason', () => {
  const [row] = reportTable([record({ isValid: true })]).rows;

  assert.deepEqual(row.cells.slice(-2), ['PASS', '']);
});

test('missing product, batch and barcode show a dash, not a blank', () => {
  const [row] = reportTable([record({ productName: undefined, extractedBatch: '', extractedBarcode: '' })]).rows;

  assert.deepEqual(row.cells.slice(1, 4), ['—', '—', '—']);
});

test('every row has one cell per heading, for staff and for admins', () => {
  const records = [record(), record({ id: 'r2', isValid: false })];

  for (const table of [reportTable(records), reportTable(records, users)]) {
    assert.deepEqual(table.rows.map(r => r.cells.length), [table.headings.length, table.headings.length]);
  }
});

test('rows keep the record ids and the order given', () => {
  const rows = reportTable([record({ id: 'newest' }), record({ id: 'older' })]).rows;

  assert.deepEqual(rows.map(r => r.id), ['newest', 'older']);
});
