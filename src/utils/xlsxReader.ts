import * as XLSX from '@e965/xlsx';
import type {
  ApplicationFormValues,
  ApplicationSource,
  ApplicationStatus,
  ApplicationType,
  H1BSponsorship,
  WorkMode,
} from '../types/application';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  APPLICATION_TYPES,
  H1B_OPTIONS,
  WORK_MODES,
  getTodayIsoDate,
  normalizeUrl,
} from './applicationLogic';

const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB

function toCleanString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function pickCell(row: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(row, key)) {
      const value = toCleanString(row[key]);
      if (value) return value;
    }
  }
  return '';
}

function matchEnum<T extends string>(
  raw: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const normalized = raw.trim().toLowerCase();
  const match = allowed.find((item) => item.toLowerCase() === normalized);
  return match ?? fallback;
}

function matchOptionalEnum<T extends string>(
  raw: string,
  allowed: readonly T[],
): T | '' {
  if (!raw) return '';
  const normalized = raw.trim().toLowerCase();
  return allowed.find((item) => item.toLowerCase() === normalized) ?? '';
}

function normalizeIsoDate(raw: string, fallback: string): string {
  if (!raw) return fallback;
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  if (isoMatch) return isoMatch[1];

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return getTodayIsoDate(parsed);
  }
  return fallback;
}

export async function parseXlsxBackup(file: File): Promise<ApplicationFormValues[]> {
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error('Excel file is too large (maximum 10 MB).');
  }
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    throw new Error('Please choose a valid .xlsx or .xls Excel file.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const sheetName =
    workbook.SheetNames.find((name) => name.toLowerCase() === 'applications') ??
    workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error('No worksheets were found in this Excel file.');
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error('Unable to read worksheet contents.');
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const today = getTodayIsoDate();

  return rows
    .map((row): ApplicationFormValues => {
      const companyName = pickCell(row, ['Company Name', 'Company', 'companyName', 'company']);
      const roleTitle = pickCell(row, ['Role', 'Role Title', 'Position', 'roleTitle', 'role']);
      const rawType = pickCell(row, ['Type', 'Application Type', 'applicationType', 'type']);
      const rawStatus = pickCell(row, ['Status', 'status']);
      const rawDate = pickCell(row, ['Date Applied', 'dateApplied', 'Date']);
      const rawH1b = pickCell(row, ['H-1B Sponsorship', 'H-1B', 'h1bSponsorship', 'sponsorship']);
      const sponsorshipNotes = pickCell(row, ['Sponsorship Notes', 'sponsorshipNotes']);
      const rawWorkMode = pickCell(row, ['Work Mode', 'workMode']);
      const location = pickCell(row, ['Location', 'location']);
      const compensation = pickCell(row, ['Compensation', 'Salary', 'compensation']);
      const rawSource = pickCell(row, ['Source', 'Application Source', 'source']);
      const referralContact = pickCell(row, [
        'Referral/Contact',
        'Referral / Recruiter Contact',
        'Referral',
        'referralContact',
      ]);
      const resumeVersion = pickCell(row, ['Resume Version', 'resumeVersion']);
      const rawFollowUp = pickCell(row, [
        'Next Follow-Up Date',
        'Follow-Up Date',
        'nextFollowUpDate',
      ]);
      const rawUrl = pickCell(row, ['Job URL', 'URL', 'jobUrl']);
      const notes = pickCell(row, ['Notes', 'notes']);

      return {
        companyName,
        roleTitle,
        applicationType: matchEnum<ApplicationType>(rawType, APPLICATION_TYPES, 'Internship'),
        status: matchEnum<ApplicationStatus>(rawStatus, APPLICATION_STATUSES, 'Applied'),
        dateApplied: normalizeIsoDate(rawDate, today),
        h1bSponsorship: matchEnum<H1BSponsorship>(rawH1b, H1B_OPTIONS, 'Unknown'),
        sponsorshipNotes,
        workMode: matchOptionalEnum<WorkMode>(rawWorkMode, WORK_MODES),
        location,
        compensation,
        source: matchOptionalEnum<ApplicationSource>(rawSource, APPLICATION_SOURCES),
        referralContact,
        resumeVersion,
        nextFollowUpDate: rawFollowUp ? normalizeIsoDate(rawFollowUp, '') : '',
        jobUrl: rawUrl ? normalizeUrl(rawUrl) : '',
        notes,
      };
    })
    .filter((item) => item.companyName.length > 0 && item.roleTitle.length > 0);
}
