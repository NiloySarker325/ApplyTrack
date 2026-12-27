export type ApplicationType = 'Internship' | 'Full-Time' | 'Co-op' | 'Part-Time' | 'Other';

export type ApplicationStatus =
  | 'Applied'
  | 'Pending Review'
  | 'Online Assessment'
  | 'Phone Screen'
  | 'Interviewing'
  | 'Final Round'
  | 'Offer'
  | 'Rejected'
  | 'Ghosted'
  | 'Withdrawn';

export type H1BSponsorship = 'Yes' | 'No' | 'Unknown';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type ApplicationSource =
  | 'LinkedIn'
  | 'Handshake'
  | 'Company Website'
  | 'Referral'
  | 'Career Fair'
  | 'Indeed'
  | 'Other';

export interface ApplicationRecord {
  id: string;
  companyName: string;
  roleTitle: string;
  applicationType: ApplicationType;
  dateApplied: string; // YYYY-MM-DD
  status: ApplicationStatus;
  h1bSponsorship: H1BSponsorship;
  sponsorshipNotes: string;
  workMode: WorkMode | '';
  location: string;
  compensation: string;
  source: ApplicationSource | '';
  jobUrl: string;
  resumeVersion: string;
  referralContact: string;
  nextFollowUpDate: string; // YYYY-MM-DD or ''
  notes: string;
  createdAt: string; // ISO string
  lastUpdated: string; // ISO string
}

export interface ApplicationFormValues {
  companyName: string;
  roleTitle: string;
  applicationType: ApplicationType;
  dateApplied: string;
  status: ApplicationStatus;
  h1bSponsorship: H1BSponsorship;
  sponsorshipNotes: string;
  workMode: WorkMode | '';
  location: string;
  compensation: string;
  source: ApplicationSource | '';
  jobUrl: string;
  resumeVersion: string;
  referralContact: string;
  nextFollowUpDate: string;
  notes: string;
}

export interface SavedDraft {
  values: ApplicationFormValues;
  updatedAt: string;
}

export type PrimaryFilter =
  | 'All'
  | 'Applied'
  | 'All Pending'
  | 'Interview / OA'
  | 'Offers'
  | 'Rejected'
  | 'Ghosted / Withdrawn';

export type SortOption =
  | 'date_desc'
  | 'date_asc'
  | 'updated_desc'
  | 'company_asc';

export interface FilterState {
  searchQuery: string;
  primaryFilter: PrimaryFilter;
  h1bFilter: 'All' | H1BSponsorship;
  typeFilter: 'All' | ApplicationType;
  workModeFilter: 'All' | WorkMode;
  sortBy: SortOption;
}

export interface DashboardStats {
  totalApplied: number;
  activePending: number;
  appliedOnly: number;
  interviewsOa: number;
  offers: number;
  rejected: number;
  ghostedWithdrawn: number;
  h1bSponsors: number;
}

export type NavTab = 'home' | 'progress' | 'add' | 'export';

export type AppScreen =
  | { tab: 'home' }
  | { tab: 'progress' }
  | { tab: 'add'; editId?: string }
  | { tab: 'export' }
  | { tab: 'detail'; applicationId: string };

export type ThemePreference = 'system' | 'light' | 'dark';

export interface SnackbarMessage {
  id: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}
