import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  FileText,
  Globe,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  ApplicationFormValues,
  ApplicationRecord,
  ApplicationSource,
  ApplicationStatus,
  ApplicationType,
  H1BSponsorship,
  WorkMode,
} from '../types/application';
import type { DraftSaveStatus } from '../hooks/useApplyTrack';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  FORM_APPLICATION_TYPES,
  H1B_OPTIONS,
  WORK_MODES,
  FormValidationErrors,
  getCompanySuggestions,
  validateApplicationForm,
} from '../utils/applicationLogic';

interface DataEntryViewProps {
  existingApplications: readonly ApplicationRecord[];
  editingRecord: ApplicationRecord | null;
  draftValues: ApplicationFormValues;
  draftSaveStatus: DraftSaveStatus;
  hasSavedDraft: boolean;
  isSaving: boolean;
  onUpdateDraft: (updater: (prev: ApplicationFormValues) => ApplicationFormValues) => void;
  onClearDraft: () => void;
  onSave: (values: ApplicationFormValues, editId?: string) => Promise<boolean>;
  onCancelEdit: () => void;
}

function recordToFormValues(record: ApplicationRecord): ApplicationFormValues {
  return {
    companyName: record.companyName,
    roleTitle: record.roleTitle,
    applicationType: record.applicationType,
    dateApplied: record.dateApplied,
    status: record.status,
    h1bSponsorship: record.h1bSponsorship,
    sponsorshipNotes: record.sponsorshipNotes,
    workMode: record.workMode,
    location: record.location,
    compensation: record.compensation,
    source: record.source,
    jobUrl: record.jobUrl,
    resumeVersion: record.resumeVersion,
    referralContact: record.referralContact,
    nextFollowUpDate: record.nextFollowUpDate,
    notes: record.notes,
  };
}

export function DataEntryView({
  existingApplications,
  editingRecord,
  draftValues,
  draftSaveStatus,
  hasSavedDraft,
  isSaving,
  onUpdateDraft,
  onClearDraft,
  onSave,
  onCancelEdit,
}: DataEntryViewProps) {
  const isEditing = Boolean(editingRecord);

  // Local state strictly for Edit mode; New mode binds directly to auto-saved draftValues
  const [editValues, setEditValues] = useState<ApplicationFormValues>(() =>
    editingRecord ? recordToFormValues(editingRecord) : draftValues,
  );
  const [errors, setErrors] = useState<FormValidationErrors>({});
  const [companyFocused, setCompanyFocused] = useState(false);

  useEffect(() => {
    if (editingRecord) {
      setEditValues(recordToFormValues(editingRecord));
      setErrors({});
    }
  }, [editingRecord]);

  const values = isEditing ? editValues : draftValues;

  const setField = <K extends keyof ApplicationFormValues>(
    field: K,
    value: ApplicationFormValues[K],
  ) => {
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field as keyof FormValidationErrors];
      return next;
    });

    if (isEditing) {
      setEditValues((prev) => ({ ...prev, [field]: value }));
    } else {
      onUpdateDraft((prev) => ({ ...prev, [field]: value }));
    }
  };

  const suggestions = useMemo(
    () => getCompanySuggestions(existingApplications, values.companyName),
    [existingApplications, values.companyName],
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationErrors = validateApplicationForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      const fieldEl = document.getElementById(`field-${firstKey}`);
      fieldEl?.focus();
      return;
    }

    await onSave(values, editingRecord?.id);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-24 md:pb-12">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="hidden md:inline-flex min-h-[36px] px-2.5 -ml-2.5 mb-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to details</span>
            </button>
          )}
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isEditing ? `Edit ${editingRecord?.companyName}` : 'New Application'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isEditing
              ? 'Update details below and save your changes.'
              : 'Your progress saves automatically so you can leave and resume anytime.'}
          </p>
        </div>

        {/* Auto-save indicator + Clear Draft */}
        {!isEditing && (
          <div className="flex items-center gap-2.5">
            {draftSaveStatus !== 'idle' && (
              <span
                data-testid="draft-status-indicator"
                className="text-xs font-medium text-slate-600 dark:text-slate-400 inline-flex items-center gap-1.5"
              >
                {draftSaveStatus === 'saved' && (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                )}
                <span>
                  {draftSaveStatus === 'saving' ? 'Saving draft...' : 'Draft auto-saved'}
                </span>
              </span>
            )}

            {hasSavedDraft && (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  onClearDraft();
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Draft</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Section 1: Essential Info */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              1. Essential Info
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Required fields to identify and track the role.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Company Name with Autocomplete */}
          <div className="relative space-y-1.5">
            <label
              htmlFor="field-companyName"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Company Name <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              id="field-companyName"
              type="text"
              required
              autoComplete="off"
              value={values.companyName}
              onFocus={() => setCompanyFocused(true)}
              onBlur={() => window.setTimeout(() => setCompanyFocused(false), 160)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setCompanyFocused(false);
              }}
              onChange={(e) => setField('companyName', e.target.value)}
              placeholder="e.g. Stripe, Datadog, Figma"
              aria-invalid={Boolean(errors.companyName)}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.companyName
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.companyName && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.companyName}
              </p>
            )}

            {companyFocused && suggestions.length > 0 && (
              <ul
                role="listbox"
                aria-label="Previously entered companies"
                className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 z-20 max-h-48 overflow-y-auto"
              >
                {suggestions.map((company) => (
                  <li key={company} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setField('companyName', company);
                        setCompanyFocused(false);
                      }}
                      className="w-full min-h-[40px] px-3.5 py-2 text-left text-sm text-slate-800 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                    >
                      {company}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Role / Job Title */}
          <div className="space-y-1.5">
            <label
              htmlFor="field-roleTitle"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Role / Job Title <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              id="field-roleTitle"
              type="text"
              required
              value={values.roleTitle}
              onChange={(e) => setField('roleTitle', e.target.value)}
              placeholder="e.g. Software Engineer Intern"
              aria-invalid={Boolean(errors.roleTitle)}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.roleTitle
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.roleTitle && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.roleTitle}
              </p>
            )}
          </div>
        </div>

        {/* Application Type Segmented Toggle */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
            Application Type
          </span>
          <div
            role="radiogroup"
            aria-label="Application Type"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {FORM_APPLICATION_TYPES.map((type: ApplicationType) => {
              const selected = values.applicationType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setField('applicationType', type)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Date Applied */}
          <div className="space-y-1.5">
            <label
              htmlFor="field-dateApplied"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Date Applied
            </label>
            <input
              id="field-dateApplied"
              type="date"
              required
              value={values.dateApplied}
              onChange={(e) => setField('dateApplied', e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            {errors.dateApplied && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.dateApplied}
              </p>
            )}
          </div>

          {/* Application Status */}
          <div className="space-y-1.5">
            <label
              htmlFor="field-status"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Application Status
            </label>
            <select
              id="field-status"
              value={values.status}
              onChange={(e) => setField('status', e.target.value as ApplicationStatus)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Section 2: Visa & Sponsorship */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              2. Visa &amp; Sponsorship
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track H-1B, CPT/OPT, and work authorization eligibility.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              H-1B / Visa Sponsorship Available?
            </span>
            <div
              role="radiogroup"
              aria-label="H-1B Visa Sponsorship Available"
              className="grid grid-cols-3 gap-2"
            >
              {H1B_OPTIONS.map((opt: H1BSponsorship) => {
                const selected = values.h1bSponsorship === opt;
                const activeClass =
                  opt === 'Yes'
                    ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500'
                    : opt === 'No'
                      ? 'bg-rose-600 border-rose-600 text-white dark:bg-rose-500 dark:border-rose-500'
                      : 'bg-slate-700 border-slate-700 text-white dark:bg-slate-600 dark:border-slate-600';

                return (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setField('h1bSponsorship', opt)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                      selected
                        ? activeClass
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="field-sponsorshipNotes"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Sponsorship Notes
            </label>
            <input
              id="field-sponsorshipNotes"
              type="text"
              value={values.sponsorshipNotes}
              onChange={(e) => setField('sponsorshipNotes', e.target.value)}
              placeholder="e.g. CPT/OPT eligible, US citizens only"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Role & Logistics (Optional) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              3. Role &amp; Logistics
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Optional work arrangement, location, compensation, and job posting link.
            </p>
          </div>
        </div>

        {/* Work Mode */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
            Work Mode
          </span>
          <div role="radiogroup" aria-label="Work Mode" className="grid grid-cols-3 gap-2 max-w-md">
            {WORK_MODES.map((mode: WorkMode) => {
              const selected = values.workMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setField('workMode', selected ? '' : mode)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="field-location"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Location
            </label>
            <input
              id="field-location"
              type="text"
              value={values.location}
              onChange={(e) => setField('location', e.target.value)}
              placeholder="e.g. Seattle, WA"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="field-compensation"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Compensation
            </label>
            <input
              id="field-compensation"
              type="text"
              value={values.compensation}
              onChange={(e) => setField('compensation', e.target.value)}
              placeholder="e.g. $55/hr or $140,000/yr"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Application Source Chips */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
            Application Source
          </span>
          <div className="flex flex-wrap gap-2">
            {APPLICATION_SOURCES.map((source: ApplicationSource) => {
              const selected = values.source === source;
              return (
                <button
                  key={source}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setField('source', selected ? '' : source)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-indigo-500 dark:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  {source}
                </button>
              );
            })}
          </div>
        </div>

        {/* Job Posting URL */}
        <div className="space-y-1.5">
          <label
            htmlFor="field-jobUrl"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Job Posting URL
          </label>
          <input
            id="field-jobUrl"
            type="url"
            value={values.jobUrl}
            onChange={(e) => setField('jobUrl', e.target.value)}
            placeholder="https://company.com/careers/job-123"
            aria-invalid={Boolean(errors.jobUrl)}
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              errors.jobUrl
                ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
            }`}
          />
          {errors.jobUrl && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.jobUrl}
            </p>
          )}
        </div>
      </section>

      {/* Section 4: Follow-Up & Notes (Optional) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              4. Follow-Up &amp; Notes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Optional resume tracking, contacts, interview dates, and prep notes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="field-resumeVersion"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Resume Version Used
            </label>
            <input
              id="field-resumeVersion"
              type="text"
              value={values.resumeVersion}
              onChange={(e) => setField('resumeVersion', e.target.value)}
              placeholder="e.g. SWE_Internship_v2"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="field-referralContact"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Referral / Recruiter Contact
            </label>
            <input
              id="field-referralContact"
              type="text"
              value={values.referralContact}
              onChange={(e) => setField('referralContact', e.target.value)}
              placeholder="Name or email"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="field-nextFollowUpDate"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Next Follow-Up / Interview Date
            </label>
            <input
              id="field-nextFollowUpDate"
              type="date"
              value={values.nextFollowUpDate}
              onChange={(e) => setField('nextFollowUpDate', e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="field-notes"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Notes
          </label>
          <textarea
            id="field-notes"
            rows={4}
            value={values.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="Technical prep topics, interviewer names, role details, or feedback... (Do not store passwords or API keys.)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-y"
          />
        </div>
      </section>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-safe-nav md:bottom-4 z-20 pt-2">
        <div className="p-3 sm:p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-lg flex items-center justify-end gap-3">
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {isSaving
              ? 'Saving...'
              : isEditing
                ? 'Save Changes'
                : 'Save Application'}
          </button>
        </div>
      </div>
    </form>
  );
}
