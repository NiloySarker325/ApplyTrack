import type {
  ApplicationFormValues,
  ApplicationRecord,
  ApplicationSource,
  ApplicationStatus,
  ApplicationType,
  DashboardStats,
  FilterState,
  H1BSponsorship,
  PrimaryFilter,
  WorkMode,
} from '../types/application';

export const APPLICATION_TYPES: readonly ApplicationType[] = [
  'Internship',
  'Full-Time',
  'Co-op',
  'Part-Time',
  'Other',
];

export const FORM_APPLICATION_TYPES: readonly ApplicationType[] = [
  'Internship',
  'Full-Time',
  'Co-op',
  'Other',
];

export const APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  'Applied',
  'Pending Review',
  'Online Assessment',
  'Phone Screen',
  'Interviewing',
  'Final Round',
  'Offer',
  'Rejected',
  'Ghosted',
  'Withdrawn',
];

export const H1B_OPTIONS: readonly H1BSponsorship[] = ['Yes', 'No', 'Unknown'];

export const WORK_MODES: readonly WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

export const APPLICATION_SOURCES: readonly ApplicationSource[] = [
  'LinkedIn',
  'Handshake',
  'Company Website',
  'Referral',
  'Career Fair',
  'Indeed',
  'Other',
];

export const PRIMARY_FILTERS: readonly PrimaryFilter[] = [
  'All',
  'Applied',
  'All Pending',
  'Interview / OA',
  'Offers',
  'Rejected',
  'Ghosted / Withdrawn',
];

export const PENDING_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'Pending Review',
  'Online Assessment',
  'Phone Screen',
  'Interviewing',
  'Final Round',
]);

export const INTERVIEW_OA_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'Online Assessment',
  'Phone Screen',
  'Interviewing',
  'Final Round',
]);

export const GHOSTED_WITHDRAWN_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'Ghosted',
  'Withdrawn',
]);

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyFormValues(today: string = getTodayIsoDate()): ApplicationFormValues {
  return {
    companyName: '',
    roleTitle: '',
    applicationType: 'Internship',
    dateApplied: today,
    status: 'Applied',
    h1bSponsorship: 'Unknown',
    sponsorshipNotes: '',
    workMode: '',
    location: '',
    compensation: '',
    source: '',
    jobUrl: '',
    resumeVersion: '',
    referralContact: '',
    nextFollowUpDate: '',
    notes: '',
  };
}

export function createDefaultFilterState(): FilterState {
  return {
    searchQuery: '',
    primaryFilter: 'All',
    h1bFilter: 'All',
    typeFilter: 'All',
    workModeFilter: 'All',
    sortBy: 'date_desc',
  };
}

export function hasDraftContent(values: ApplicationFormValues): boolean {
  if (
    values.companyName.trim().length > 0 ||
    values.roleTitle.trim().length > 0 ||
    values.sponsorshipNotes.trim().length > 0 ||
    values.location.trim().length > 0 ||
    values.compensation.trim().length > 0 ||
    values.jobUrl.trim().length > 0 ||
    values.resumeVersion.trim().length > 0 ||
    values.referralContact.trim().length > 0 ||
    values.nextFollowUpDate.trim().length > 0 ||
    values.notes.trim().length > 0
  ) {
    return true;
  }

  return (
    values.h1bSponsorship !== 'Unknown' ||
    values.workMode !== '' ||
    values.source !== '' ||
    values.status !== 'Applied' ||
    values.applicationType !== 'Internship'
  );
}

export interface FormValidationErrors {
  companyName?: string;
  roleTitle?: string;
  dateApplied?: string;
  jobUrl?: string;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : '';
}

export function validateApplicationForm(values: ApplicationFormValues): FormValidationErrors {
  const errors: FormValidationErrors = {};

  if (!values.companyName.trim()) {
    errors.companyName = 'Company name is required.';
  }
  if (!values.roleTitle.trim()) {
    errors.roleTitle = 'Role or job title is required.';
  }
  if (!values.dateApplied.trim()) {
    errors.dateApplied = 'Date applied is required.';
  }

  const trimmedUrl = values.jobUrl.trim();
  if (trimmedUrl.length > 0) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmedUrl) && !/^https?:\/\//i.test(trimmedUrl)) {
      errors.jobUrl = 'Only http:// and https:// web addresses are allowed.';
    } else {
      const candidate = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
      if (!isSafeHttpUrl(candidate)) {
        errors.jobUrl = 'Enter a valid web address (e.g. https://company.com/jobs/123).';
      }
    }
  }

  return errors;
}

export type FollowUpUrgency = 'overdue' | 'today' | 'upcoming' | 'later';

export function getFollowUpUrgency(
  followUpDate: string,
  todayIso: string = getTodayIsoDate(),
): FollowUpUrgency | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(followUpDate)) return null;
  if (followUpDate < todayIso) return 'overdue';
  if (followUpDate === todayIso) return 'today';

  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const targetMs = Date.parse(`${followUpDate}T00:00:00Z`);
  const diffDays = Math.round((targetMs - todayMs) / 86_400_000);
  return diffDays <= 7 ? 'upcoming' : 'later';
}

export function getUpcomingFollowUps(
  applications: readonly ApplicationRecord[],
  limit: number = 4,
  todayIso: string = getTodayIsoDate(),
): ApplicationRecord[] {
  const closedStatuses = new Set<ApplicationStatus>(['Rejected', 'Ghosted', 'Withdrawn']);
  return applications
    .filter((app) => {
      if (closedStatuses.has(app.status)) return false;
      const urgency = getFollowUpUrgency(app.nextFollowUpDate, todayIso);
      return urgency === 'overdue' || urgency === 'today' || urgency === 'upcoming';
    })
    .sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate))
    .slice(0, limit);
}

export function buildDuplicateKey(
  companyName: string,
  roleTitle: string,
  dateApplied: string,
): string {
  return `${companyName.trim().toLowerCase()}|${roleTitle.trim().toLowerCase()}|${dateApplied.trim()}`;
}

export function computeDashboardStats(applications: readonly ApplicationRecord[]): DashboardStats {
  let activePending = 0;
  let appliedOnly = 0;
  let interviewsOa = 0;
  let offers = 0;
  let rejected = 0;
  let ghostedWithdrawn = 0;
  let h1bSponsors = 0;

  for (const app of applications) {
    if (app.status === 'Applied') appliedOnly += 1;
    if (PENDING_STATUSES.has(app.status)) activePending += 1;
    if (INTERVIEW_OA_STATUSES.has(app.status)) interviewsOa += 1;
    if (app.status === 'Offer') offers += 1;
    if (app.status === 'Rejected') rejected += 1;
    if (GHOSTED_WITHDRAWN_STATUSES.has(app.status)) ghostedWithdrawn += 1;
    if (app.h1bSponsorship === 'Yes') h1bSponsors += 1;
  }

  return {
    totalApplied: applications.length,
    activePending,
    appliedOnly,
    interviewsOa,
    offers,
    rejected,
    ghostedWithdrawn,
    h1bSponsors,
  };
}

export function matchesPrimaryFilter(status: ApplicationStatus, filter: PrimaryFilter): boolean {
  switch (filter) {
    case 'All':
      return true;
    case 'Applied':
      return status === 'Applied';
    case 'All Pending':
      return PENDING_STATUSES.has(status);
    case 'Interview / OA':
      return INTERVIEW_OA_STATUSES.has(status);
    case 'Offers':
      return status === 'Offer';
    case 'Rejected':
      return status === 'Rejected';
    case 'Ghosted / Withdrawn':
      return GHOSTED_WITHDRAWN_STATUSES.has(status);
  }
}

export function filterAndSortApplications(
  applications: readonly ApplicationRecord[],
  filters: FilterState,
): ApplicationRecord[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = applications.filter((app) => {
    if (!matchesPrimaryFilter(app.status, filters.primaryFilter)) {
      return false;
    }

    if (filters.h1bFilter !== 'All' && app.h1bSponsorship !== filters.h1bFilter) {
      return false;
    }

    if (filters.typeFilter !== 'All' && app.applicationType !== filters.typeFilter) {
      return false;
    }

    if (filters.workModeFilter !== 'All' && app.workMode !== filters.workModeFilter) {
      return false;
    }

    if (query.length > 0) {
      const haystack = `${app.companyName} ${app.roleTitle} ${app.location} ${app.notes}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'date_desc': {
        const cmp = b.dateApplied.localeCompare(a.dateApplied);
        return cmp !== 0 ? cmp : b.lastUpdated.localeCompare(a.lastUpdated);
      }
      case 'date_asc': {
        const cmp = a.dateApplied.localeCompare(b.dateApplied);
        return cmp !== 0 ? cmp : a.lastUpdated.localeCompare(b.lastUpdated);
      }
      case 'updated_desc':
        return b.lastUpdated.localeCompare(a.lastUpdated);
      case 'company_asc': {
        const cmp = a.companyName.localeCompare(b.companyName, undefined, { sensitivity: 'base' });
        return cmp !== 0 ? cmp : b.dateApplied.localeCompare(a.dateApplied);
      }
    }
  });
}

export function countActiveAdvancedFilters(filters: FilterState): number {
  let count = 0;
  if (filters.h1bFilter !== 'All') count += 1;
  if (filters.typeFilter !== 'All') count += 1;
  if (filters.workModeFilter !== 'All') count += 1;
  if (filters.sortBy !== 'date_desc') count += 1;
  return count;
}

export function getCompanySuggestions(
  applications: readonly ApplicationRecord[],
  input: string,
  limit: number = 6,
): string[] {
  const uniqueMap = new Map<string, string>();
  for (const app of applications) {
    const trimmed = app.companyName.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, trimmed);
    }
  }

  const query = input.trim().toLowerCase();
  const candidates = Array.from(uniqueMap.values());

  const matches = query
    ? candidates.filter((name) => name.toLowerCase().includes(query) && name.toLowerCase() !== query)
    : candidates;

  return matches
    .sort((a, b) => {
      if (query) {
        const aStarts = a.toLowerCase().startsWith(query) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(query) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
      }
      return a.localeCompare(b, undefined, { sensitivity: 'base' });
    })
    .slice(0, limit);
}

export function getRecentApplications(
  applications: readonly ApplicationRecord[],
  limit: number = 5,
): ApplicationRecord[] {
  return [...applications]
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .slice(0, limit);
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (monthIndex < 0 || monthIndex > 11) return isoDate;
  return `${months[monthIndex]} ${day}, ${year}`;
}

export function formatTimestampShort(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function filterForExport(
  applications: readonly ApplicationRecord[],
  scope: 'all' | 'filtered',
  statusFilter: PrimaryFilter,
  h1bFilter: 'All' | H1BSponsorship,
): ApplicationRecord[] {
  const base =
    scope === 'all'
      ? [...applications]
      : applications.filter((app) => {
          if (!matchesPrimaryFilter(app.status, statusFilter)) return false;
          if (h1bFilter !== 'All' && app.h1bSponsorship !== h1bFilter) return false;
          return true;
        });

  return base.sort((a, b) => b.dateApplied.localeCompare(a.dateApplied));
}

export function createApplicationRecord(
  values: ApplicationFormValues,
  existing?: ApplicationRecord,
  now: Date = new Date(),
): ApplicationRecord {
  const isoNow = now.toISOString();
  const id =
    existing?.id ??
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `app_${now.getTime()}_${Math.random().toString(36).slice(2, 9)}`);

  return {
    id,
    companyName: values.companyName.trim(),
    roleTitle: values.roleTitle.trim(),
    applicationType: values.applicationType,
    dateApplied: values.dateApplied.trim() || getTodayIsoDate(now),
    status: values.status,
    h1bSponsorship: values.h1bSponsorship,
    sponsorshipNotes: values.sponsorshipNotes.trim(),
    workMode: values.workMode,
    location: values.location.trim(),
    compensation: values.compensation.trim(),
    source: values.source,
    jobUrl: values.jobUrl.trim() ? normalizeUrl(values.jobUrl) : '',
    resumeVersion: values.resumeVersion.trim(),
    referralContact: values.referralContact.trim(),
    nextFollowUpDate: values.nextFollowUpDate.trim(),
    notes: values.notes.trim(),
    createdAt: existing?.createdAt ?? isoNow,
    lastUpdated: isoNow,
  };
}

export function generateSampleApplications(now: Date = new Date()): ApplicationRecord[] {
  const daysAgo = (days: number): string => {
    const d = new Date(now.getTime() - days * 86_400_000);
    return getTodayIsoDate(d);
  };
  const isoHoursAgo = (hours: number): string =>
    new Date(now.getTime() - hours * 3_600_000).toISOString();
  const daysAhead = (days: number): string => {
    const d = new Date(now.getTime() + days * 86_400_000);
    return getTodayIsoDate(d);
  };

  return [
    {
      id: 'sample-1',
      companyName: 'Datadog',
      roleTitle: 'Software Engineer Intern (Android & Mobile)',
      applicationType: 'Internship',
      dateApplied: daysAgo(12),
      status: 'Interviewing',
      h1bSponsorship: 'Yes',
      sponsorshipNotes: 'CPT/OPT & H-1B sponsorship confirmed by recruiter',
      workMode: 'Hybrid',
      location: 'New York, NY',
      compensation: '$58/hr + housing stipend',
      source: 'Referral',
      jobUrl: 'https://careers.datadoghq.com',
      resumeVersion: 'SWE_Mobile_v3',
      referralContact: 'Maya Lin (Senior Android Eng)',
      nextFollowUpDate: daysAhead(3),
      notes: 'Completed OA with 100% test cases. Technical round focuses on Jetpack Compose state hoisting and system design.',
      createdAt: isoHoursAgo(280),
      lastUpdated: isoHoursAgo(2),
    },
    {
      id: 'sample-2',
      companyName: 'Figma',
      roleTitle: 'Software Engineer, Early Career',
      applicationType: 'Full-Time',
      dateApplied: daysAgo(19),
      status: 'Offer',
      h1bSponsorship: 'Yes',
      sponsorshipNotes: 'Full visa transfer and H-1B lottery support',
      workMode: 'Hybrid',
      location: 'San Francisco, CA',
      compensation: '$148,000 + equity',
      source: 'Company Website',
      jobUrl: 'https://www.figma.com/careers',
      resumeVersion: 'SWE_NewGrad_2027_v2',
      referralContact: 'jordan.patel@figma.com',
      nextFollowUpDate: daysAhead(5),
      notes: 'Verbal offer received after final architecture loop. Review written offer packet by Friday.',
      createdAt: isoHoursAgo(450),
      lastUpdated: isoHoursAgo(5),
    },
    {
      id: 'sample-3',
      companyName: 'Linear',
      roleTitle: 'Product Engineer Intern',
      applicationType: 'Internship',
      dateApplied: daysAgo(6),
      status: 'Online Assessment',
      h1bSponsorship: 'Unknown',
      sponsorshipNotes: 'Need to confirm CPT eligibility during phone screen',
      workMode: 'Remote',
      location: 'Remote (US)',
      compensation: '$52/hr',
      source: 'Company Website',
      jobUrl: 'https://linear.app/careers',
      resumeVersion: 'SWE_Product_v2',
      referralContact: '',
      nextFollowUpDate: daysAhead(2),
      notes: 'Take-home local-first sync mini-project due in 48 hours.',
      createdAt: isoHoursAgo(144),
      lastUpdated: isoHoursAgo(11),
    },
    {
      id: 'sample-4',
      companyName: 'Palantir Technologies',
      roleTitle: 'Forward Deployed Software Engineer',
      applicationType: 'Full-Time',
      dateApplied: daysAgo(24),
      status: 'Rejected',
      h1bSponsorship: 'No',
      sponsorshipNotes: 'US work authorization required without sponsorship',
      workMode: 'On-site',
      location: 'Washington, DC',
      compensation: '$135,000',
      source: 'Career Fair',
      jobUrl: 'https://www.palantir.com/careers',
      resumeVersion: 'SWE_NewGrad_2027_v1',
      referralContact: 'Campus Recruiting Booth',
      nextFollowUpDate: '',
      notes: 'Feedback: strong algorithms, team prioritized cleared candidates for federal track.',
      createdAt: isoHoursAgo(576),
      lastUpdated: isoHoursAgo(26),
    },
    {
      id: 'sample-5',
      companyName: 'Ramp',
      roleTitle: 'Backend Engineering Co-op',
      applicationType: 'Co-op',
      dateApplied: daysAgo(3),
      status: 'Pending Review',
      h1bSponsorship: 'Yes',
      sponsorshipNotes: 'Sponsors F-1 CPT and H-1B for returning offers',
      workMode: 'Hybrid',
      location: 'New York, NY',
      compensation: '$55/hr',
      source: 'Handshake',
      jobUrl: 'https://ramp.com/careers',
      resumeVersion: 'Backend_Systems_v4',
      referralContact: '',
      nextFollowUpDate: daysAhead(7),
      notes: 'Applied directly through university Handshake portal with cover note on distributed queues.',
      createdAt: isoHoursAgo(72),
      lastUpdated: isoHoursAgo(18),
    },
    {
      id: 'sample-6',
      companyName: 'Atlassian',
      roleTitle: 'Software Developer Intern',
      applicationType: 'Internship',
      dateApplied: daysAgo(2),
      status: 'Applied',
      h1bSponsorship: 'Yes',
      sponsorshipNotes: 'Standard OPT & H-1B sponsorship',
      workMode: 'Remote',
      location: 'Austin, TX',
      compensation: '$50/hr',
      source: 'LinkedIn',
      jobUrl: 'https://www.atlassian.com/company/careers',
      resumeVersion: 'SWE_Mobile_v3',
      referralContact: '',
      nextFollowUpDate: '',
      notes: 'Submitted via Workday portal. Confirmation email received.',
      createdAt: isoHoursAgo(48),
      lastUpdated: isoHoursAgo(40),
    },
    {
      id: 'sample-7',
      companyName: 'Cloudflare',
      roleTitle: 'Systems Engineer Intern',
      applicationType: 'Internship',
      dateApplied: daysAgo(15),
      status: 'Final Round',
      h1bSponsorship: 'Yes',
      sponsorshipNotes: 'Sponsors international students',
      workMode: 'Hybrid',
      location: 'Austin, TX',
      compensation: '$54/hr',
      source: 'Referral',
      jobUrl: 'https://www.cloudflare.com/careers',
      resumeVersion: 'Backend_Systems_v4',
      referralContact: 'Devon Brooks',
      nextFollowUpDate: daysAhead(4),
      notes: 'Final hiring manager conversation scheduled. Prepare questions on edge routing reliability.',
      createdAt: isoHoursAgo(360),
      lastUpdated: isoHoursAgo(8),
    },
    {
      id: 'sample-8',
      companyName: 'Rivian',
      roleTitle: 'Embedded Software Intern',
      applicationType: 'Internship',
      dateApplied: daysAgo(31),
      status: 'Ghosted',
      h1bSponsorship: 'Unknown',
      sponsorshipNotes: '',
      workMode: 'On-site',
      location: 'Palo Alto, CA',
      compensation: '$46/hr',
      source: 'Indeed',
      jobUrl: 'https://careers.rivian.com',
      resumeVersion: 'SWE_General_v1',
      referralContact: '',
      nextFollowUpDate: '',
      notes: 'Followed up twice after initial recruiter email; no response after 3 weeks.',
      createdAt: isoHoursAgo(744),
      lastUpdated: isoHoursAgo(96),
    },
  ];
}
