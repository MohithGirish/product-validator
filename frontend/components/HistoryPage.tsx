// Validation history (stored on the server): staff see their own records,
// admins see everyone's with the user's name. Shows image thumbnails; tapping
// one opens the viewer and loads the full-size photo. Admins can clear all
// history. "Download report" (or Ctrl+P) prints a plain summary of the list
// (totals plus a table, no photos) through the browser's print dialog, which also
// saves PDFs. The totals and table rows come from utils/reportSummary.ts.

import React, { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useAuth } from '../hooks/useAuth';
import { ValidationRecord } from '../types';
import { summarizeHistory, reportTable, hasUnnamedAuthors } from '../utils/reportSummary';
import { KeyboardIcon } from './icons/KeyboardIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { databaseService } from '../services/databaseService';
import { XIcon } from './icons/XIcon';
import { useToast } from './common/Toast';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useEscapeKey } from '../hooks/useEscapeKey';
import Portal from './common/Portal';
import ConfirmDialog from './common/ConfirmDialog';

const ImageModal: React.FC<{ isOpen: boolean; onClose: () => void; imageUrl: string | null }> = ({ isOpen, onClose, imageUrl }) => {
  useBodyScrollLock(isOpen && !!imageUrl);
  useEscapeKey(isOpen, onClose);

  if (!isOpen || !imageUrl) return null;

  return (
    <Portal>
    <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-[60] p-4 animate-fade-in" onClick={onClose}>
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 h-11 w-11 rounded-full bg-white/90 flex items-center justify-center text-slate-700 hover:bg-white transition z-10 shadow"
          aria-label="Close image"
        >
          <XIcon className="h-4 w-4" />
        </button>
        <img src={imageUrl} alt="Full size preview" className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl" />
      </div>
    </div>
    </Portal>
  );
};

const StatusBadge: React.FC<{ isValid: boolean }> = ({ isValid }) => (
  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono text-[11px] font-bold uppercase tracking-widest border ${
    isValid
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-red-50 text-red-700 border-red-200'
  }`}>
    <span className={`h-1.5 w-1.5 rounded-full ${isValid ? 'bg-emerald-500' : 'bg-red-500'}`} />
    {isValid ? 'Pass' : 'Fail'}
  </span>
);

const HistoryCard: React.FC<{ record: ValidationRecord; username?: string }> = ({ record, username }) => {
  const [imageModalUrl, setImageModalUrl] = useState<string | null>(null);

  // Show the thumbnail at once, then swap in the full-size photo from the server.
  const openImage = (which: 'barcode' | 'batch', thumbnail: string) => {
    setImageModalUrl(thumbnail);
    databaseService.getHistoryImage(record.id, which)
      .then(full => { if (full) setImageModalUrl(current => (current === thumbnail ? full : current)); })
      .catch(err => console.warn('Could not load the full-size image:', err));
  };
  const hasImages = record.validationMethod === 'ocr' && (record.barcodeImageUrl || record.batchImageUrl);

  return (
    <>
      <ImageModal isOpen={!!imageModalUrl} onClose={() => setImageModalUrl(null)} imageUrl={imageModalUrl} />

      <div className={`bg-white rounded-xl border shadow-card overflow-hidden flex flex-col sm:flex-row hover:shadow-card-hover transition-shadow duration-200 ${
        record.isValid ? 'border-slate-200/70' : 'border-red-200'
      }`}>
        {/* Thumbnail column */}
        <div className="sm:w-36 min-h-[96px] flex-shrink-0 bg-slate-50 border-b sm:border-b-0 sm:border-r border-slate-100 flex flex-row sm:flex-col">
          {hasImages ? (
            <>
              {record.barcodeImageUrl && (
                <button
                  onClick={() => openImage('barcode', record.barcodeImageUrl!)}
                  className="relative flex-1 overflow-hidden bg-slate-100 hover:bg-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                  aria-label="View barcode image"
                >
                  <img src={record.barcodeImageUrl} className="absolute inset-0 w-full h-full object-contain" alt="Barcode scan" />
                  <span className="absolute bottom-1 left-1 text-[11px] font-semibold text-white bg-slate-900/75 px-1.5 py-0.5 rounded">Barcode</span>
                </button>
              )}
              {record.batchImageUrl && (
                <button
                  onClick={() => openImage('batch', record.batchImageUrl!)}
                  className="relative flex-1 overflow-hidden bg-slate-100 hover:bg-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                  aria-label="View batch code image"
                >
                  <img src={record.batchImageUrl} className="absolute inset-0 w-full h-full object-contain" alt="Batch scan" />
                  <span className="absolute bottom-1 left-1 text-[11px] font-semibold text-white bg-slate-900/75 px-1.5 py-0.5 rounded">Batch</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-1.5 w-full h-full p-5 min-h-[72px]">
              <KeyboardIcon className="h-7 w-7 text-slate-400" />
              <span className="eyebrow !text-slate-500">No photo</span>
            </div>
          )}
        </div>

        {/* Details column */}
        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-start justify-between gap-2 mb-2">
              <StatusBadge isValid={record.isValid} />
              <time className="text-xs text-slate-500 whitespace-nowrap tabular-nums">{new Date(record.timestamp).toLocaleString()}</time>
            </div>
            {record.productName && (
              <h2 className="text-sm font-bold text-slate-900 leading-snug mb-2.5">{record.productName}</h2>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
              {[
                { label: 'Batch No.', value: record.extractedBatch },
                { label: 'Barcode',   value: record.extractedBarcode },
                record.extractedProductionDate ? { label: 'Prod. Date', value: record.extractedProductionDate } : null,
                record.extractedExpiryDate      ? { label: 'Exp. Date',  value: record.extractedExpiryDate }      : null,
                record.extractedPrice           ? { label: 'Price',      value: record.extractedPrice }           : null,
              ].filter(Boolean).map(d => d && (
                <div key={d.label} className="flex flex-col">
                  <dt className="eyebrow !text-slate-500">{d.label}</dt>
                  <dd className="text-[13px] font-mono text-slate-800 truncate">{d.value || 'N/A'}</dd>
                </div>
              ))}
            </dl>
          </div>

          {username && (
            <div className="pt-2.5 border-t border-slate-100 text-right">
              <p className="text-xs text-slate-500">By <span className="font-semibold text-slate-600">{username}</span></p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// Print-only report (hidden on screen). `usernames` is passed for admins and
// adds a "By" column; staff only ever have their own records.
const ReportSheet: React.FC<{
  records: ValidationRecord[];
  generatedAt: Date;
  generatedBy: string;
  usernames?: Map<string, string>;
}> = ({ records, generatedAt, generatedBy, usernames }) => {
  const { total, passed, failed, passRate } = summarizeHistory(records);
  const { headings, rows } = reportTable(records, usernames);
  const unnamed = hasUnnamedAuthors(records, usernames);
  // Styled by the .print-report rules in index.html (plain CSS, so the first print
  // does not wait for the Tailwind CDN to build classes for a freshly mounted report).
  // Free text (product, reason) wraps anywhere; code columns never split mid-word.
  const columnClass: Record<string, string> = {
    Product: 'report-free',
    Reason: 'report-free',
    'Batch No.': 'report-nowrap',
    Barcode: 'report-nowrap',
    Result: 'report-nowrap report-result',
  };

  return (
    <section className="print-report">
      <h1>Validation Report</h1>
      <p className="report-meta">
        Generated {generatedAt.toLocaleString()} by {generatedBy}. {usernames ? 'All users.' : 'Own records only.'}
      </p>
      <p className="report-totals">
        {total} checked · {passed} passed · {failed} failed · {passRate}% pass rate
      </p>
      {unnamed && <p className="report-meta">Some users could not be named and show as Unknown.</p>}
      <table>
        <thead>
          <tr>
            {headings.map(h => <th key={h} className={columnClass[h]}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.id}>
              {row.cells.map((text, i) => (
                <td key={headings[i]} className={columnClass[headings[i]]}>{text}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const HistoryPage: React.FC = () => {
  const { history, user, clearHistory } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<Map<string, string>>(new Map());
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [reportAt, setReportAt] = useState<Date | null>(null);

  // The report is only in the page while printing. beforeprint mounts it, so Ctrl+P
  // and the browser's Print menu get the report too (the rest of the page is hidden
  // for print); afterprint, which fires on print and on cancel, removes it.
  useEffect(() => {
    const show = () => flushSync(() => setReportAt(shown => shown ?? new Date()));
    const hide = () => setReportAt(null);
    window.addEventListener('beforeprint', show);
    window.addEventListener('afterprint', hide);
    return () => {
      window.removeEventListener('beforeprint', show);
      window.removeEventListener('afterprint', hide);
    };
  }, []);

  // flushSync mounts the report first because some browsers skip beforeprint.
  const handlePrintReport = () => {
    flushSync(() => setReportAt(new Date()));
    window.print();
  };

  useEffect(() => {
    if (user?.role !== 'admin') return;
    databaseService.getUsers()
      .then(data => setUsers(new Map(data.map(u => [u.id, u.username]))))
      .catch(err => console.error('Failed to fetch users:', err));
  }, [user]);

  const handleClearHistory = async () => {
    setShowClearConfirm(false);
    try {
      await clearHistory();
      showToast('Validation history cleared', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear history.', 'error');
    }
  };

  return (
    <>
    <ConfirmDialog
      isOpen={showClearConfirm}
      title="Clear All History?"
      message="This will permanently delete all validation records for every user. This cannot be undone."
      confirmLabel="Yes, Clear All"
      onConfirm={handleClearHistory}
      onCancel={() => setShowClearConfirm(false)}
    />
    <div className="print:hidden max-w-7xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200/70 rounded-xl shadow-card px-6 py-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="eyebrow !text-blue-700 mb-1">Validation Log</p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {user?.role === 'admin' ? 'Global Validation History' : 'My Validation History'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.role === 'admin'
              ? 'All validation attempts across all users.'
              : 'Your past validation attempts.'}
          </p>
        </div>
        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:flex-shrink-0">
            <button
              onClick={handlePrintReport}
              className="flex items-center gap-1.5 px-3.5 py-3 sm:py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
            >
              <DownloadIcon className="w-4 h-4" /> Download report
            </button>
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-1.5 px-3.5 py-3 sm:py-2 rounded-lg text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear All
              </button>
            )}
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200/70 rounded-xl shadow-card px-6 py-16 text-center">
          <div className="h-14 w-14 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <svg className="h-7 w-7 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold text-slate-800">No history yet</h2>
          <p className="text-sm text-slate-500 mt-1">Validate a product to see it appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {history.map(record => (
            <HistoryCard
              key={record.id}
              record={record}
              username={user?.role === 'admin' ? (users.get(record.userId) || 'Unknown') : undefined}
            />
          ))}
        </div>
      )}
    </div>
    {reportAt && (
      <ReportSheet
        records={history}
        generatedAt={reportAt}
        generatedBy={user?.username || 'unknown'}
        usernames={user?.role === 'admin' ? users : undefined}
      />
    )}
    </>
  );
};

export default HistoryPage;
