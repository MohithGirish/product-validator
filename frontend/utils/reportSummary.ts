// Data behind the printable History report: the totals at the top (how many
// checks, how many passed or failed, the pass rate) and the table (which columns
// each role gets, and how a record becomes a row of text).

import type { ValidationRecord } from '../types';

export type ReportRecord = Pick<
  ValidationRecord,
  'id' | 'userId' | 'timestamp' | 'isValid' | 'productName' | 'extractedBatch' | 'extractedBarcode' | 'failureReason'
>;

export const summarizeHistory = (records: Pick<ValidationRecord, 'isValid'>[]) => {
  const total = records.length;
  const passed = records.filter(r => r.isValid).length;
  return {
    total,
    passed,
    failed: total - passed,
    // An empty history is 0%, not NaN.
    passRate: total === 0 ? 0 : Math.round((passed / total) * 100),
  };
};

// True when an admin report would show "Unknown" for some author: the user list
// failed to load, or the user was deleted. Lets the printout say so.
export const hasUnnamedAuthors = (records: Pick<ReportRecord, 'userId'>[], usernames?: Map<string, string>) =>
  !!usernames && records.some(r => !usernames.get(r.userId));

// Pass `usernames` (admins only) to add a "By" column after Time; staff only
// ever have their own records, so they don't get one.
export const reportTable = (records: ReportRecord[], usernames?: Map<string, string>) => ({
  headings: ['Time', ...(usernames ? ['By'] : []), 'Product', 'Batch No.', 'Barcode', 'Result', 'Reason'],
  rows: records.map(r => ({
    id: r.id,
    cells: [
      new Date(r.timestamp).toLocaleString(),
      ...(usernames ? [usernames.get(r.userId) || 'Unknown'] : []),
      r.productName || '—',
      r.extractedBatch || '—',
      r.extractedBarcode || '—',
      r.isValid ? 'PASS' : 'FAIL',
      r.failureReason || '',
    ],
  })),
});
