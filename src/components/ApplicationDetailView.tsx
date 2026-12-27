import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { ApplicationRecord, ApplicationStatus } from '../types/application';
import {
  APPLICATION_STATUSES,
  formatDisplayDate,
  formatTimestampShort,
  getFollowUpUrgency,
  isSafeHttpUrl,
} from '../utils/applicationLogic';
import { H1BBadge, StatusBadge } from './StatusBadge';

interface ApplicationDetailViewProps {
  application: ApplicationRecord | null;
  onBack: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onQuickUpdateStatus: (id: string, status: ApplicationStatus) => void;
}

export function ApplicationDetailView({
  application,
  onBack,
  onEdit,
  onDelete,
  onQuickUpdateStatus,
}: ApplicationDetailViewProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!confirmDeleteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDeleteOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmDeleteOpen]);

  if (!application) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          Application not found
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          This entry may have been removed.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          Back to Progress
        </button>
      </div>
    );
  }

  const safeJobUrl = isSafeHttpUrl(application.jobUrl) ? application.jobUrl : null;
  const followUpUrgency =
    application.status === 'Rejected' ||
    application.status === 'Ghosted' ||
    application.status === 'Withdrawn'
      ? null
      : getFollowUpUrgency(application.nextFollowUpDate);

  const handleCopyUrl = async () => {
    if (!safeJobUrl) return;
    try {
      await navigator.clipboard.writeText(safeJobUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="hidden md:inline-flex min-h-[44px] px-3 py-2 -ml-3 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => onEdit(application.id)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-950/70 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Follow-Up Urgency Banner */}
      {followUpUrgency &&
        (followUpUrgency === 'overdue' ||
          followUpUrgency === 'today' ||
          followUpUrgency === 'upcoming') && (
          <div
            className={`rounded-2xl border px-4 py-3 flex items-center gap-3 text-sm font-medium ${
              followUpUrgency === 'overdue'
                ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800/70 dark:text-rose-200'
                : followUpUrgency === 'today'
                  ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-800/70 dark:text-amber-200'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-800/70 dark:text-indigo-200'
            }`}
          >
            <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {followUpUrgency === 'overdue'
                ? `Follow-up was due on ${formatDisplayDate(application.nextFollowUpDate)}.`
                : followUpUrgency === 'today'
                  ? 'Follow-up or interview is scheduled for today.'
                  : `Upcoming follow-up / interview on ${formatDisplayDate(application.nextFollowUpDate)}.`}
            </span>
          </div>
        )}

      {/* Main Record Container */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {/* Hero Summary Block */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {application.companyName}
              </h2>
              <p className="mt-1 text-base font-medium text-slate-700 dark:text-slate-300">
                {application.roleTitle}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span>{application.applicationType}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Applied {formatDisplayDate(application.dateApplied)}
                </span>
                {application.workMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{application.workMode}</span>
                  </>
                )}
                {application.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{application.location}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={application.status} size="md" />
              <H1BBadge sponsorship={application.h1bSponsorship} size="md" />
            </div>
          </div>

          {application.jobUrl && (
            <div className="pt-1 flex flex-wrap items-center gap-2">
              {safeJobUrl ? (
                <>
                  <a
                    href={safeJobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 items-center gap-2 transition-colors"
                  >
                    <span>Open Job Posting</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 items-center gap-1.5 transition-colors"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 px-3 py-2 rounded-xl">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Stored link blocked because it is not a valid http/https URL.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* One-Tap Update Status */}
        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Update Status
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Last updated {formatTimestampShort(application.lastUpdated)}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Update application status"
            className="flex flex-wrap gap-2"
          >
            {APPLICATION_STATUSES.map((statusOption) => {
              const isSelected = application.status === statusOption;
              return (
                <button
                  key={statusOption}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onQuickUpdateStatus(application.id, statusOption)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {statusOption}
                </button>
              );
            })}
          </div>
        </div>

        {/* Structured Details Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          <DetailItem
            label="H-1B / Visa Sponsorship"
            value={application.h1bSponsorship}
            subValue={application.sponsorshipNotes || undefined}
          />
          <DetailItem
            label="Compensation"
            value={application.compensation || 'Not specified'}
          />
          <DetailItem
            label="Application Source"
            value={application.source || 'Not specified'}
          />
          <DetailItem
            label="Resume Version"
            value={application.resumeVersion || 'Not specified'}
            mono
          />
          <DetailItem
            label="Referral / Recruiter Contact"
            value={application.referralContact || 'None listed'}
          />
          <DetailItem
            label="Next Follow-Up / Interview"
            value={
              application.nextFollowUpDate
                ? formatDisplayDate(application.nextFollowUpDate)
                : 'None scheduled'
            }
            mono={Boolean(application.nextFollowUpDate)}
          />
        </div>

        {/* Notes */}
        <div className="p-5 sm:p-6 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Notes &amp; Preparation
          </h3>
          {application.notes ? (
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {application.notes}
            </p>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No notes added yet. Tap Edit to record interview prep, role details, or recruiter feedback.
            </p>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <h3
              id="delete-dialog-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Delete application?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Remove{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {application.companyName}
              </span>{' '}
              ({application.roleTitle}) from ApplyTrack? You can undo right after deleting.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  onDelete(application.id);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailItem({
  label,
  value,
  subValue,
  mono = false,
}: {
  label: string;
  value: string;
  subValue?: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={`text-sm font-semibold text-slate-900 dark:text-slate-100 ${
          mono ? 'font-mono tabular-nums' : ''
        }`}
      >
        {value}
      </p>
      {subValue && (
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {subValue}
        </p>
      )}
    </div>
  );
}
