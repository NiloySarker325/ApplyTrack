import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  FileSpreadsheet,
  Globe,
  ListChecks,
  Moon,
  PlusCircle,
  Sun,
} from 'lucide-react';
import type { ApplicationRecord, DashboardStats, PrimaryFilter } from '../types/application';
import {
  formatDisplayDate,
  getFollowUpUrgency,
  getUpcomingFollowUps,
} from '../utils/applicationLogic';
import { H1BBadge, StatusBadge } from './StatusBadge';

interface HomeViewProps {
  stats: DashboardStats;
  applications: readonly ApplicationRecord[];
  recentApplications: readonly ApplicationRecord[];
  hasSavedDraft: boolean;
  isLoading: boolean;
  isDarkMode: boolean;
  onStatClick: (filter: PrimaryFilter) => void;
  onOpenProgress: () => void;
  onOpenAdd: () => void;
  onOpenExport: () => void;
  onOpenDetail: (id: string) => void;
  onToggleTheme: () => void;
}

export function HomeView({
  stats,
  applications,
  recentApplications,
  hasSavedDraft,
  isLoading,
  isDarkMode,
  onStatClick,
  onOpenProgress,
  onOpenAdd,
  onOpenExport,
  onOpenDetail,
  onToggleTheme,
}: HomeViewProps) {
  const upcomingFollowUps = useMemo(
    () => getUpcomingFollowUps(applications, 4),
    [applications],
  );

  const statCards: ReadonlyArray<{
    label: string;
    value: number;
    helper: string;
    filter: PrimaryFilter;
    valueColor: string;
    accentBar: string;
  }> = [
    {
      label: 'Total Applied',
      value: stats.totalApplied,
      helper: 'All tracked roles',
      filter: 'All',
      valueColor: 'text-slate-900 dark:text-white',
      accentBar: 'bg-indigo-500',
    },
    {
      label: 'Active / Pending',
      value: stats.activePending,
      helper: 'Review, OA & interviews',
      filter: 'All Pending',
      valueColor: 'text-violet-700 dark:text-violet-300',
      accentBar: 'bg-violet-500',
    },
    {
      label: 'Offers',
      value: stats.offers,
      helper: 'Offers received',
      filter: 'Offers',
      valueColor: 'text-emerald-700 dark:text-emerald-300',
      accentBar: 'bg-emerald-500',
    },
    {
      label: 'Rejected',
      value: stats.rejected,
      helper: 'Closed roles',
      filter: 'Rejected',
      valueColor: 'text-rose-700 dark:text-rose-300',
      accentBar: 'bg-rose-500',
    },
  ];

  const pipelineSegments = [
    { label: 'Applied', count: stats.appliedOnly, color: 'bg-blue-500' },
    { label: 'Active / Interviews', count: stats.activePending, color: 'bg-violet-500' },
    { label: 'Offers', count: stats.offers, color: 'bg-emerald-500' },
    { label: 'Rejected', count: stats.rejected, color: 'bg-rose-500' },
    { label: 'Ghosted / Withdrawn', count: stats.ghostedWithdrawn, color: 'bg-slate-400 dark:bg-slate-600' },
  ].filter((seg) => seg.count > 0);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Application Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track internships and full-time roles locally with draft protection and Excel export.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="hidden md:inline-flex min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium items-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            )}
            <span>{isDarkMode ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdd}
            className="hidden sm:inline-flex min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{hasSavedDraft ? 'Resume Draft' : 'New Application'}</span>
          </button>
        </div>
      </div>

      {/* Live Summary Stats Grid */}
      <section aria-label="Application summary statistics" className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {statCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => onStatClick(card.filter)}
              className="group relative overflow-hidden text-left p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <span className={`absolute top-0 inset-x-0 h-1 ${card.accentBar} opacity-75`} aria-hidden="true" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
                  {card.label}
                </span>
                <ArrowRight
                  className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5 shrink-0"
                  aria-hidden="true"
                />
              </div>
              {isLoading ? (
                <div className="mt-3 h-9 w-16 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ) : (
                <p
                  data-testid={`stat-${card.filter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  className={`mt-2.5 text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight ${card.valueColor}`}
                >
                  {card.value}
                </p>
              )}
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {card.helper}
              </p>
            </button>
          ))}
        </div>

        {/* Pipeline Breakdown Bar */}
        {!isLoading && stats.totalApplied > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Pipeline Breakdown
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-mono tabular-nums">{stats.h1bSponsors}</span>
                <span>H-1B friendly</span>
              </span>
            </div>

            <div
              className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5"
              role="img"
              aria-label={`Pipeline distribution across ${stats.totalApplied} applications`}
            >
              {pipelineSegments.map((seg) => (
                <div
                  key={seg.label}
                  className={`${seg.color} h-full first:rounded-l-full last:rounded-r-full transition-all`}
                  style={{ width: `${(seg.count / stats.totalApplied) * 100}%` }}
                  title={`${seg.label}: ${seg.count}`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {pipelineSegments.map((seg) => (
                <span key={seg.label} className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${seg.color}`} aria-hidden="true" />
                  <span>{seg.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {seg.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Upcoming Follow-Ups */}
      {!isLoading && upcomingFollowUps.length > 0 && (
        <section aria-label="Upcoming follow-ups" className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Upcoming Follow-Ups
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {upcomingFollowUps.map((app) => {
              const urgency = getFollowUpUrgency(app.nextFollowUpDate);
              const urgencyBadge =
                urgency === 'overdue'
                  ? { label: 'Overdue', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800' }
                  : urgency === 'today'
                    ? { label: 'Today', cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' }
                    : { label: formatDisplayDate(app.nextFollowUpDate), cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800' };

              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onOpenDetail(app.id)}
                  className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-indigo-600"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {app.companyName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {app.roleTitle}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold font-mono whitespace-nowrap shrink-0 ${urgencyBadge.cls}`}>
                    {urgencyBadge.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Primary Quick-Action Cards */}
      <section aria-label="Quick actions" className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          {/* 1. View Progress */}
          <button
            type="button"
            aria-label="View Progress — Search, filter by status or H-1B sponsorship, and update entries"
            onClick={onOpenProgress}
            className="group text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm transition-all flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <ListChecks className="w-5 h-5" aria-hidden="true" />
              </div>
              <ChevronRight
                className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                View Progress
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Search, filter by status or H-1B sponsorship, and update entries.
              </p>
            </div>
          </button>

          {/* 2. New Application / Resume Draft */}
          <button
            type="button"
            aria-label={
              hasSavedDraft
                ? 'Resume Draft — Continue your auto-saved application entry'
                : 'New Application — Log a new company, role, visa sponsorship, and follow-up date'
            }
            onClick={onOpenAdd}
            className="group text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm transition-all flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <PlusCircle className="w-5 h-5" aria-hidden="true" />
              </div>
              {hasSavedDraft ? (
                <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70">
                  Draft saved
                </span>
              ) : (
                <ChevronRight
                  className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              )}
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                {hasSavedDraft ? 'Resume Draft' : 'New Application'}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {hasSavedDraft
                  ? 'Continue your auto-saved application entry right where you left off.'
                  : 'Log a new company, role, visa sponsorship, and follow-up date.'}
              </p>
            </div>
          </button>

          {/* 3. Download Excel Sheet */}
          <button
            type="button"
            aria-label="Download Excel Sheet — Export an .xlsx workbook with Applications and Summary sheets"
            onClick={onOpenExport}
            className="group text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm transition-all flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </div>
              <ChevronRight
                className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Download Excel Sheet
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Export an .xlsx workbook with Applications and Summary sheets.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recent Activity Section */}
      <section aria-label="Recent activity" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Recent Activity
          </h3>
          {recentApplications.length > 0 && (
            <button
              type="button"
              onClick={onOpenProgress}
              className="min-h-[40px] px-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap"
            >
              View all
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {[1, 2, 3].map((row) => (
              <div key={row} className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-36 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                  <div className="h-3.5 w-52 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                </div>
                <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : recentApplications.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-10 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No applications tracked yet
            </p>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Start by logging your first internship or full-time application. Everything is stored locally on your device.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenAdd}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {hasSavedDraft ? 'Resume Draft' : 'Add First Application'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {recentApplications.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onOpenDetail(app.id)}
                className="w-full text-left px-4 sm:px-5 py-4 hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-indigo-600"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                      {app.companyName}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                      {app.applicationType}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 truncate mt-0.5">
                    {app.roleTitle}
                  </p>
                </div>

                <div className="flex items-center flex-wrap sm:flex-nowrap gap-2 shrink-0">
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
                    {formatDisplayDate(app.dateApplied)}
                  </span>
                  <H1BBadge sponsorship={app.h1bSponsorship} />
                  <StatusBadge status={app.status} />
                  <ChevronRight className="hidden sm:block w-4 h-4 text-slate-400 ml-0.5" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
