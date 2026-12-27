import type { ApplicationStatus, H1BSponsorship } from '../types/application';

export function getStatusStyle(status: ApplicationStatus): string {
  switch (status) {
    case 'Applied':
      return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70';
    case 'Pending Review':
      return 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70';
    case 'Online Assessment':
    case 'Phone Screen':
    case 'Interviewing':
    case 'Final Round':
      return 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70';
    case 'Offer':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70';
    case 'Rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70';
    case 'Ghosted':
    case 'Withdrawn':
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

export function StatusBadge({
  status,
  size = 'sm',
}: {
  status: ApplicationStatus;
  size?: 'sm' | 'md';
}) {
  const sizeClass =
    size === 'md'
      ? 'px-2.5 py-1 text-xs font-semibold'
      : 'px-2 py-0.5 text-[11px] font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-md border whitespace-nowrap shrink-0 leading-tight ${sizeClass} ${getStatusStyle(status)}`}
    >
      {status}
    </span>
  );
}

export function H1BBadge({
  sponsorship,
  size = 'sm',
}: {
  sponsorship: H1BSponsorship;
  size?: 'sm' | 'md';
}) {
  const palette =
    sponsorship === 'Yes'
      ? 'bg-emerald-50/90 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
      : sponsorship === 'No'
        ? 'bg-rose-50/80 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70'
        : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/90 dark:text-slate-300 dark:border-slate-700';

  const sizeClass =
    size === 'md'
      ? 'px-2.5 py-1 text-xs font-semibold'
      : 'px-2 py-0.5 text-[11px] font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-md border whitespace-nowrap shrink-0 leading-tight ${sizeClass} ${palette}`}
    >
      H-1B: {sponsorship}
    </span>
  );
}
