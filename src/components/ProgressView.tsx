import { useEffect, useState } from 'react';
import {
  CalendarClock,
  ChevronRight,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  ApplicationRecord,
  ApplicationType,
  FilterState,
  H1BSponsorship,
  SortOption,
  WorkMode,
} from '../types/application';
import {
  APPLICATION_TYPES,
  H1B_OPTIONS,
  PRIMARY_FILTERS,
  WORK_MODES,
  countActiveAdvancedFilters,
  formatDisplayDate,
  getFollowUpUrgency,
} from '../utils/applicationLogic';
import { H1BBadge, StatusBadge } from './StatusBadge';

interface ProgressViewProps {
  applications: readonly ApplicationRecord[];
  filteredApplications: readonly ApplicationRecord[];
  filters: FilterState;
  isLoading: boolean;
  onChangeFilters: (updater: (prev: FilterState) => FilterState) => void;
  onResetFilters: () => void;
  onOpenDetail: (id: string) => void;
  onOpenAdd: () => void;
}

const SORT_LABELS: ReadonlyArray<{ value: SortOption; label: string }> = [
  { value: 'date_desc', label: 'Date Applied (Newest First)' },
  { value: 'date_asc', label: 'Date Applied (Oldest First)' },
  { value: 'updated_desc', label: 'Last Updated' },
  { value: 'company_asc', label: 'Company Name (A–Z)' },
];

export function ProgressView({
  applications,
  filteredApplications,
  filters,
  isLoading,
  onChangeFilters,
  onResetFilters,
  onOpenDetail,
  onOpenAdd,
}: ProgressViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sheetOpen]);

  const activeAdvancedCount = countActiveAdvancedFilters(filters);
  const hasAnyFilter =
    filters.searchQuery.trim().length > 0 ||
    filters.primaryFilter !== 'All' ||
    activeAdvancedCount > 0;

  return (
    <div className="space-y-5">
      {/* Header + Search + Filter Trigger */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Application Progress
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Search and filter every tracked company in one place.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdd}
            className="hidden sm:inline-flex min-h-[44px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold items-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </div>

        {/* Search + Advanced Filter Button */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="progress-search" className="sr-only">
              Search applications by company, role, location, or notes
            </label>
            <input
              id="progress-search"
              type="search"
              value={filters.searchQuery}
              onChange={(e) =>
                onChangeFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder="Search company, role, location, or notes..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            {filters.searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onChangeFilters((prev) => ({ ...prev, searchQuery: '' }))}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Open advanced filters and sort"
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              activeAdvancedCount > 0
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-500/15 dark:border-indigo-700 dark:text-indigo-300'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filter &amp; Sort</span>
            {activeAdvancedCount > 0 && (
              <span className="font-mono tabular-nums text-xs px-1.5 py-0.5 rounded bg-indigo-600 text-white dark:bg-indigo-400 dark:text-slate-950">
                {activeAdvancedCount}
              </span>
            )}
          </button>
        </div>

        {/* Horizontal Scrollable Primary Filter Chips */}
        <div
          role="tablist"
          aria-label="Filter applications by status"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1"
        >
          {PRIMARY_FILTERS.map((chip) => {
            const selected = filters.primaryFilter === chip;
            return (
              <button
                key={chip}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() =>
                  onChangeFilters((prev) => ({ ...prev, primaryFilter: chip }))
                }
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                  selected
                    ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Active Advanced Filter Pills */}
        {activeAdvancedCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.h1bFilter !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeFilters((prev) => ({ ...prev, h1bFilter: 'All' }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-800 dark:text-indigo-200"
              >
                <span>H-1B: {filters.h1bFilter}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {filters.typeFilter !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeFilters((prev) => ({ ...prev, typeFilter: 'All' }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-800 dark:text-indigo-200"
              >
                <span>Type: {filters.typeFilter}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {filters.workModeFilter !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeFilters((prev) => ({ ...prev, workModeFilter: 'All' }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-800 dark:text-indigo-200"
              >
                <span>Mode: {filters.workModeFilter}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {filters.sortBy !== 'date_desc' && (
              <button
                type="button"
                onClick={() => onChangeFilters((prev) => ({ ...prev, sortBy: 'date_desc' }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>
                  Sort: {SORT_LABELS.find((s) => s.value === filters.sortBy)?.label}
                </span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Live Result Counter & Active Filter Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <p
            data-testid="progress-result-counter"
            className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums"
          >
            Showing{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {filteredApplications.length}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {applications.length}
            </span>{' '}
            {applications.length === 1 ? 'application' : 'applications'}
          </p>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Application List */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="h-5 w-40 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 w-56 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-6 w-32 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            </div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Your application list is empty
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Add your first job or internship application to start tracking interviews, sponsorship eligibility, and offers.
          </p>
          <button
            type="button"
            onClick={onOpenAdd}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            Add First Application
          </button>
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-12 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No matching applications
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Try adjusting your search query or clearing your active status and H-1B filters.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredApplications.map((app) => {
            const followUpUrgency =
              app.status === 'Rejected' || app.status === 'Ghosted' || app.status === 'Withdrawn'
                ? null
                : getFollowUpUrgency(app.nextFollowUpDate);

            return (
              <button
                key={app.id}
                type="button"
                onClick={() => onOpenDetail(app.id)}
                className="group text-left p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm transition-all flex flex-col justify-between gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {app.companyName}
                    </h3>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate mt-0.5">
                      {app.roleTitle}
                    </p>
                  </div>
                  <ChevronRight
                    className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>

                {/* Clean unboxed typographic metadata line */}
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {app.applicationType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Applied {formatDisplayDate(app.dateApplied)}
                  </span>
                  {app.workMode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{app.workMode}</span>
                    </>
                  )}
                  {app.location && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[160px]">{app.location}</span>
                    </>
                  )}
                  {app.compensation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[160px]">
                        {app.compensation}
                      </span>
                    </>
                  )}
                </div>

                {followUpUrgency && (followUpUrgency === 'overdue' || followUpUrgency === 'today' || followUpUrgency === 'upcoming') && (
                  <div
                    className={`inline-flex w-fit items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      followUpUrgency === 'overdue'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : followUpUrgency === 'today'
                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    <CalendarClock className="w-3 h-3" aria-hidden="true" />
                    <span>
                      Follow-up:{' '}
                      {followUpUrgency === 'overdue'
                        ? `Overdue (${formatDisplayDate(app.nextFollowUpDate)})`
                        : followUpUrgency === 'today'
                          ? 'Today'
                          : formatDisplayDate(app.nextFollowUpDate)}
                    </span>
                  </div>
                )}

                {/* Bottom badges: Status + Prominent H-1B Sponsorship */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                  <StatusBadge status={app.status} size="md" />
                  <H1BBadge sponsorship={app.h1bSponsorship} size="md" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Advanced Filter & Sort Bottom Sheet / Modal */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="advanced-filter-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] pb-safe bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            {/* Drag handle on mobile */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3
                id="advanced-filter-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Filter &amp; Sort
              </h3>
              <button
                type="button"
                aria-label="Close filter sheet"
                onClick={() => setSheetOpen(false)}
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-6 overflow-y-auto">
              {/* H-1B Sponsorship */}
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  H-1B / Visa Sponsorship
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {(['All', ...H1B_OPTIONS] as ReadonlyArray<'All' | H1BSponsorship>).map((opt) => {
                    const active = filters.h1bFilter === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChangeFilters((prev) => ({ ...prev, h1bFilter: opt }))
                        }
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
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

              {/* Position Type */}
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Position Type
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['All', ...APPLICATION_TYPES] as ReadonlyArray<'All' | ApplicationType>).map(
                    (opt) => {
                      const active = filters.typeFilter === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            onChangeFilters((prev) => ({ ...prev, typeFilter: opt }))
                          }
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Work Mode */}
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Work Mode
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {(['All', ...WORK_MODES] as ReadonlyArray<'All' | WorkMode>).map((opt) => {
                    const active = filters.workModeFilter === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChangeFilters((prev) => ({ ...prev, workModeFilter: opt }))
                        }
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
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

              {/* Sort By */}
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sort By
                </p>
                <div role="radiogroup" aria-label="Sort applications by" className="space-y-2">
                  {SORT_LABELS.map((item) => {
                    const active = filters.sortBy === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() =>
                          onChangeFilters((prev) => ({ ...prev, sortBy: item.value }))
                        }
                        className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-left text-sm font-medium border flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-800 dark:bg-indigo-500/15 dark:border-indigo-500 dark:text-indigo-200'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            active
                              ? 'border-indigo-600 dark:border-indigo-400'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Sheet Actions */}
            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition-colors"
              >
                Show {filteredApplications.length}{' '}
                {filteredApplications.length === 1 ? 'Result' : 'Results'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
