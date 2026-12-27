import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  MoreVertical,
  Share2,
  Upload,
} from 'lucide-react';
import type {
  ApplicationFormValues,
  ApplicationRecord,
  H1BSponsorship,
  PrimaryFilter,
} from '../types/application';
import {
  H1B_OPTIONS,
  PRIMARY_FILTERS,
  computeDashboardStats,
  filterForExport,
  formatDisplayDate,
} from '../utils/applicationLogic';
import {
  EXCEL_MIME_TYPE,
  buildExportFilename,
  generateApplicationsXlsx,
} from '../utils/xlsxWriter';
import { H1BBadge, StatusBadge } from './StatusBadge';

interface ExportViewProps {
  applications: readonly ApplicationRecord[];
  onLoadSampleData: () => void;
  onShowMessage: (msg: string) => void;
  onOpenAdd: () => void;
  onImportApplications: (
    records: readonly ApplicationFormValues[],
  ) => Promise<{ added: number; skipped: number }>;
}

export function ExportView({
  applications,
  onLoadSampleData,
  onShowMessage,
  onOpenAdd,
  onImportApplications,
}: ExportViewProps) {
  const [scope, setScope] = useState<'all' | 'filtered'>('all');
  const [statusFilter, setStatusFilter] = useState<PrimaryFilter>('All');
  const [h1bFilter, setH1bFilter] = useState<'All' | H1BSponsorship>('All');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const rowsToExport = useMemo(
    () => filterForExport(applications, scope, statusFilter, h1bFilter),
    [applications, h1bFilter, scope, statusFilter],
  );

  const exportStats = useMemo(() => computeDashboardStats(rowsToExport), [rowsToExport]);
  const filename = useMemo(() => buildExportFilename(), []);

  const scopeDescription =
    scope === 'all'
      ? 'All Applications'
      : `Status: ${statusFilter}, H-1B: ${h1bFilter}`;

  const triggerDownload = (bytes: Uint8Array, name: string) => {
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: EXCEL_MIME_TYPE });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleSaveToDevice = async () => {
    if (rowsToExport.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const xlsxBytes = generateApplicationsXlsx(rowsToExport, scopeDescription);
      triggerDownload(xlsxBytes, filename);
      onShowMessage(`Saved ${filename} (${rowsToExport.length} rows).`);
    } catch {
      onShowMessage('Unable to generate Excel file. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const processImportFile = async (file: File) => {
    if (isImporting) return;
    setIsImporting(true);
    try {
      const { parseXlsxBackup } = await import('../utils/xlsxReader');
      const records = await parseXlsxBackup(file);
      if (records.length === 0) {
        onShowMessage('No valid applications found (requires Company Name and Role columns).');
        return;
      }

      const { added, skipped } = await onImportApplications(records);
      if (added === 0 && skipped > 0) {
        onShowMessage(`All ${skipped} row(s) were already in ApplyTrack (skipped duplicates).`);
      } else if (skipped > 0) {
        onShowMessage(`Imported ${added} new application(s) (${skipped} duplicate skipped).`);
      } else {
        onShowMessage(`Imported ${added} application(s) from Excel!`);
      }
    } catch (err) {
      onShowMessage(err instanceof Error ? err.message : 'Failed to read Excel file.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processImportFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processImportFile(file);
    }
  };

  const handleShareExcel = async () => {
    if (rowsToExport.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const xlsxBytes = generateApplicationsXlsx(rowsToExport, scopeDescription);
      const buffer = xlsxBytes.buffer.slice(
        xlsxBytes.byteOffset,
        xlsxBytes.byteOffset + xlsxBytes.byteLength,
      ) as ArrayBuffer;
      const file = new File([buffer], filename, { type: EXCEL_MIME_TYPE });

      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: 'ApplyTrack Applications Export',
          text: `Exported ${rowsToExport.length} tracked applications (${scopeDescription}).`,
          files: [file],
        });
        onShowMessage('Opened system share sheet for Excel workbook.');
      } else {
        // Desktop fallback: download file and copy summary text
        triggerDownload(xlsxBytes, filename);
        const summaryText = `ApplyTrack Export (${filename}): ${exportStats.totalApplied} total, ${exportStats.activePending} active/pending, ${exportStats.offers} offers, ${exportStats.h1bSponsors} H-1B sponsors.`;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(summaryText).catch(() => {});
        }
        onShowMessage(`Downloaded ${filename} and copied summary for sharing.`);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      onShowMessage('Share cancelled or unavailable on this browser.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Shared hidden file input for keyboard-accessible triggers */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        aria-label="Choose Excel backup file to import"
        onChange={handleImportChange}
      />

      {/* Header with Overflow Menu */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Export &amp; Backup (.xlsx)
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate a standards-compliant Excel workbook or restore applications from an existing backup.
          </p>
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Export settings menu"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
          >
            <MoreVertical className="w-5 h-5" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLoadSampleData();
                }}
                className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Load Sample Data</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {applications.length === 0 ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl bg-white dark:bg-slate-900 border-2 border-dashed px-6 py-12 text-center space-y-4 transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
            <FileSpreadsheet className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              Nothing to export yet
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Add an application, drag and drop an existing <span className="font-mono text-xs">.xlsx</span> backup here, or load sample data from the menu.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenAdd}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              Add Application
            </button>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{isImporting ? 'Importing...' : 'Import .xlsx Backup'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Export Scope Selector */}
            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="space-y-2.5">
                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                  Export Scope
                </span>
                <div
                  role="radiogroup"
                  aria-label="Export scope"
                  className="grid grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={scope === 'all'}
                    onClick={() => setScope('all')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                      scope === 'all'
                        ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    All Applications
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={scope === 'filtered'}
                    onClick={() => setScope('filtered')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                      scope === 'filtered'
                        ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Filtered Subset
                  </button>
                </div>
              </div>

              {scope === 'filtered' && (
                <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="export-status-filter"
                      className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Filter by Status
                    </label>
                    <select
                      id="export-status-filter"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as PrimaryFilter)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {PRIMARY_FILTERS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Filter by H-1B Sponsorship
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Filter export by H-1B sponsorship"
                      className="grid grid-cols-4 gap-2"
                    >
                      {(['All', ...H1B_OPTIONS] as ReadonlyArray<'All' | H1BSponsorship>).map((opt) => {
                        const active = h1bFilter === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setH1bFilter(opt)}
                            className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Primary Export & Share Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <button
                  type="button"
                  disabled={rowsToExport.length === 0 || isExporting}
                  onClick={handleSaveToDevice}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{isExporting ? 'Generating Workbook...' : 'Save to Device (.xlsx)'}</span>
                </button>

                <button
                  type="button"
                  disabled={rowsToExport.length === 0 || isExporting}
                  onClick={handleShareExcel}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Share Excel File</span>
                </button>
              </div>
            </div>

            {/* Right Column: Live Preview Summary */}
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Workbook Preview
                    </h3>
                    <p
                      data-testid="export-filename"
                      className="mt-1 text-xs sm:text-sm font-mono text-indigo-700 dark:text-indigo-300 break-all"
                    >
                      {filename}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      data-testid="export-row-count"
                      className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                    >
                      {rowsToExport.length}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rowsToExport.length === 1 ? 'row to export' : 'rows to export'}
                    </p>
                  </div>
                </div>

                {/* 2 Sheets overview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Sheet 1: Applications</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      17 columns, bold header row, frozen top row, and auto-filter enabled.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/50">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Sheet 2: Summary</span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                      <span className="whitespace-nowrap">{exportStats.totalApplied} total</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{exportStats.activePending} pending</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{exportStats.offers} offers</span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{exportStats.h1bSponsors} H-1B</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Compact row preview */}
              <div className="p-5 sm:p-6 space-y-3">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Sample Rows Included ({Math.min(5, rowsToExport.length)} of {rowsToExport.length})
                </p>

                {rowsToExport.length === 0 ? (
                  <p className="text-sm text-slate-600 dark:text-slate-400 py-4">
                    No applications match this export filter. Broaden the status or H-1B selection to include rows.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rowsToExport.slice(0, 5).map((app) => (
                      <div
                        key={app.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {app.companyName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {app.roleTitle} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatDisplayDate(app.dateApplied)}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <H1BBadge sponsorship={app.h1bSponsorship} />
                          <StatusBadge status={app.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Dedicated Restore / Import Card with Drag & Drop */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Import from Excel Backup
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Drag and drop an <span className="font-mono text-xs">.xlsx</span> file here or browse to merge new rows. Duplicate entries are skipped automatically.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{isImporting ? 'Importing...' : 'Choose .xlsx File'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
