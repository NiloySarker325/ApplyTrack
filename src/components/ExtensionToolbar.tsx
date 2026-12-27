import { useEffect, useState } from 'react';
import { Sparkles, Mail, RefreshCw, Square, Plus } from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus } from '../types/application';
import {
  captureActiveJobPage,
  isCapturableUrl,
  scanOpenGmailTab,
  type CapturedPageData,
} from '../utils/pageCapture';
import { fetchGmailViaApi } from '../utils/gmailApiSync';
import {
  parseSessionWithAI,
  classifyEmailsWithAI,
  type ParsedJob,
} from '../utils/aiParser';

interface ChromeTabChangeInfo {
  status?: string;
}

interface ChromeTab {
  active?: boolean;
  url?: string;
}

declare const chrome:
  | {
      tabs?: {
        onUpdated: {
          addListener: (
            cb: (tabId: number, changeInfo: ChromeTabChangeInfo, tab: ChromeTab) => void,
          ) => void;
          removeListener: (
            cb: (tabId: number, changeInfo: ChromeTabChangeInfo, tab: ChromeTab) => void,
          ) => void;
        };
      };
    }
  | undefined;

interface ExtensionToolbarProps {
  applications: readonly ApplicationRecord[];
  onCaptureComplete: (parsed: ParsedJob) => void;
  onStatusUpdate: (appId: string, newStatus: ApplicationStatus) => Promise<void>;
  onShowMessage: (msg: string) => void;
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function findBestCompanyMatch(
  applications: readonly ApplicationRecord[],
  targetCompany: string,
): ApplicationRecord | undefined {
  const normalized = targetCompany.trim().toLowerCase();
  if (!normalized) return undefined;

  const exact = applications.find((a) => a.companyName.trim().toLowerCase() === normalized);
  if (exact) return exact;

  // Fallback to word-boundary / whole-substring match only for reasonably specific names
  if (normalized.length < 3) return undefined;
  return applications.find((a) => {
    const name = a.companyName.trim().toLowerCase();
    return name.length >= 3 && (name.includes(normalized) || normalized.includes(name));
  });
}

export function ExtensionToolbar({
  applications,
  onCaptureComplete,
  onStatusUpdate,
  onShowMessage,
}: ExtensionToolbarProps) {
  const [busy, setBusy] = useState<'capture' | 'tab' | 'api' | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [capturedPages, setCapturedPages] = useState<CapturedPageData[]>([]);

  const isExtension = typeof chrome !== 'undefined' && Boolean(chrome?.tabs);

  // Auto-capture whenever you navigate to a new page/portal while Tracking is ON
  useEffect(() => {
    if (!isExtension || !isTracking || !chrome?.tabs) return;

    const handleTabUpdate = async (
      _tabId: number,
      changeInfo: ChromeTabChangeInfo,
      tab: ChromeTab,
    ) => {
      if (changeInfo.status !== 'complete' || !tab.active) return;
      if (!isCapturableUrl(tab.url) || tab.url?.includes('mail.google.com')) return;

      try {
        const page = await captureActiveJobPage();
        setCapturedPages((prev) => {
          if (prev.length >= 5) return prev;
          const alreadyCaptured = prev.some(
            (p) => p.url === page.url && p.text.slice(0, 120) === page.text.slice(0, 120),
          );
          return alreadyCaptured ? prev : [...prev, page];
        });
      } catch {
        // Ignore restricted/background tabs
      }
    };

    const tabsApi = chrome.tabs;
    tabsApi.onUpdated.addListener(handleTabUpdate);
    return () => {
      tabsApi.onUpdated.removeListener(handleTabUpdate);
    };
  }, [isExtension, isTracking]);

  if (!isExtension) return null;

  const handleStartTracking = async () => {
    setBusy('capture');
    try {
      const firstPage = await captureActiveJobPage();
      setCapturedPages([firstPage]);
      setIsTracking(true);
      onShowMessage('Tracking started! Apply normally, then click "Finish & Fill".');
    } catch (err) {
      onShowMessage(getErrorMessage(err, 'Could not start tracking on this page.'));
    } finally {
      setBusy(null);
    }
  };

  const handleCaptureExtraStep = async () => {
    try {
      const page = await captureActiveJobPage();
      const alreadyCaptured = capturedPages.some(
        (p) => p.url === page.url && p.text.slice(0, 120) === page.text.slice(0, 120),
      );
      if (alreadyCaptured) {
        onShowMessage('This step is already captured.');
        return;
      }
      const nextPages = [...capturedPages.slice(0, 4), page];
      setCapturedPages(nextPages);
      onShowMessage(`Added step (${nextPages.length} ${nextPages.length === 1 ? 'page' : 'pages'} captured).`);
    } catch (err) {
      onShowMessage(getErrorMessage(err, 'Could not capture this step.'));
    }
  };

  const handleFinishTracking = async () => {
    setIsTracking(false);
    setBusy('capture');
    try {
      const allPages = [...capturedPages];
      try {
        const finalPage = await captureActiveJobPage();
        if (
          !allPages.some(
            (p) =>
              p.url === finalPage.url &&
              p.text.slice(0, 120) === finalPage.text.slice(0, 120),
          )
        ) {
          allPages.push(finalPage);
        }
      } catch {
        // Use already captured pages
      }

      const parsed = await parseSessionWithAI(allPages);
      setCapturedPages([]);
      onCaptureComplete(parsed);
      onShowMessage(
        `Merged ${allPages.length} page(s) for ${parsed.company || 'application'} — review and save!`,
      );
    } catch (err) {
      onShowMessage(getErrorMessage(err, 'Failed to merge captured pages.'));
    } finally {
      setBusy(null);
    }
  };

  const runEmailSync = async (mode: 'tab' | 'api') => {
    const companyNames = Array.from(
      new Set(applications.map((a) => a.companyName.trim()).filter(Boolean)),
    );

    if (companyNames.length === 0) {
      onShowMessage('Add at least one application before syncing Gmail.');
      return;
    }

    setBusy(mode);
    try {
      const emails =
        mode === 'tab' ? await scanOpenGmailTab() : await fetchGmailViaApi(companyNames);

      if (emails.length === 0) {
        onShowMessage('No matching emails found.');
        return;
      }

      const updates = await classifyEmailsWithAI(emails, companyNames);
      let updatedCount = 0;

      for (const update of updates) {
        const match = findBestCompanyMatch(applications, update.company);
        if (match && match.status !== update.newStatus) {
          await onStatusUpdate(match.id, update.newStatus);
          updatedCount += 1;
        }
      }

      onShowMessage(
        updatedCount > 0
          ? `Updated ${updatedCount} application${updatedCount > 1 ? 's' : ''} from Gmail!`
          : `Scanned ${emails.length} emails — no new status changes found.`,
      );
    } catch (err) {
      onShowMessage(getErrorMessage(err, 'Gmail sync failed.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mb-5 p-3 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80 flex flex-wrap items-center gap-2">
      {!isTracking ? (
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleStartTracking}
          className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          {busy === 'capture' ? 'Merging Pages...' : 'Start Tracking'}
        </button>
      ) : (
        <>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleFinishTracking}
            className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            <Square className="w-3 h-3 fill-current" aria-hidden="true" />
            Finish &amp; Fill ({capturedPages.length}{' '}
            {capturedPages.length === 1 ? 'page' : 'pages'})
          </button>
          <button
            type="button"
            onClick={handleCaptureExtraStep}
            className="min-h-[38px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 hover:bg-indigo-200/70 dark:hover:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Step
          </button>
        </>
      )}

      <button
        type="button"
        disabled={busy !== null || isTracking}
        onClick={() => runEmailSync('tab')}
        className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors"
      >
        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
        {busy === 'tab' ? 'Scanning Tab...' : 'Scan Open Gmail Tab'}
      </button>

      <button
        type="button"
        disabled={busy !== null || isTracking}
        onClick={() => runEmailSync('api')}
        className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${busy === 'api' ? 'animate-spin' : ''}`} aria-hidden="true" />
        {busy === 'api' ? 'Syncing API...' : 'Auto-Sync Gmail'}
      </button>
    </div>
  );
}
