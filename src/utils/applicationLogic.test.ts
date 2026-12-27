import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDuplicateKey,
  computeDashboardStats,
  createDefaultFilterState,
  createEmptyFormValues,
  filterAndSortApplications,
  filterForExport,
  generateSampleApplications,
  getCompanySuggestions,
  getFollowUpUrgency,
  getUpcomingFollowUps,
  hasDraftContent,
  isSafeHttpUrl,
  normalizeUrl,
  validateApplicationForm,
} from './applicationLogic';

test('computeDashboardStats counts total, active/pending, interviews, offers, rejected, and H-1B sponsors accurately', () => {
  const samples = generateSampleApplications(new Date('2026-11-19T12:00:00Z'));
  const stats = computeDashboardStats(samples);

  assert.equal(stats.totalApplied, 8);
  assert.equal(stats.appliedOnly, 1);
  // Pending Review (Ramp) + OA (Linear) + Interviewing (Datadog) + Final Round (Cloudflare) = 4
  assert.equal(stats.activePending, 4);
  // OA (Linear) + Interviewing (Datadog) + Final Round (Cloudflare) = 3
  assert.equal(stats.interviewsOa, 3);
  assert.equal(stats.offers, 1);
  assert.equal(stats.rejected, 1);
  assert.equal(stats.ghostedWithdrawn, 1);
  // Datadog, Figma, Ramp, Atlassian, Cloudflare = 5
  assert.equal(stats.h1bSponsors, 5);
});

test('filterAndSortApplications supports case-insensitive search, status groups, advanced filters, and sorting', () => {
  const samples = generateSampleApplications(new Date('2026-11-19T12:00:00Z'));

  // Primary filter: All Pending
  const pending = filterAndSortApplications(samples, {
    ...createDefaultFilterState(),
    primaryFilter: 'All Pending',
  });
  assert.equal(pending.length, 4);

  // Search by location or notes
  const nyc = filterAndSortApplications(samples, {
    ...createDefaultFilterState(),
    searchQuery: 'new york',
  });
  assert.equal(nyc.length, 2);

  // Advanced filter: H-1B Yes + Internship + Hybrid
  const h1bInternHybrid = filterAndSortApplications(samples, {
    ...createDefaultFilterState(),
    h1bFilter: 'Yes',
    typeFilter: 'Internship',
    workModeFilter: 'Hybrid',
  });
  assert.equal(h1bInternHybrid.length, 2); // Datadog & Cloudflare

  // Sort by Company Name A-Z
  const sortedAz = filterAndSortApplications(samples, {
    ...createDefaultFilterState(),
    sortBy: 'company_asc',
  });
  assert.equal(sortedAz[0].companyName, 'Atlassian');
  assert.equal(sortedAz[sortedAz.length - 1].companyName, 'Rivian');
});

test('getCompanySuggestions returns deduplicated prefix-prioritized company matches', () => {
  const samples = generateSampleApplications(new Date('2026-11-19T12:00:00Z'));
  const suggestions = getCompanySuggestions(samples, 'da');
  assert.deepEqual(suggestions, ['Datadog']);

  const allSuggestions = getCompanySuggestions(samples, '', 3);
  assert.equal(allSuggestions.length, 3);
  assert.equal(allSuggestions[0], 'Atlassian');
});

test('hasDraftContent and validateApplicationForm enforce required fields and detect dirty drafts', () => {
  const pristine = createEmptyFormValues('2026-11-19');
  assert.equal(hasDraftContent(pristine), false);

  const validation = validateApplicationForm(pristine);
  assert.ok(validation.companyName);
  assert.ok(validation.roleTitle);

  const partial = { ...pristine, companyName: 'Stripe' };
  assert.equal(hasDraftContent(partial), true);

  const valid = {
    ...partial,
    roleTitle: 'Software Engineer Intern',
    jobUrl: 'stripe.com/jobs/123',
  };
  assert.deepEqual(validateApplicationForm(valid), {});

  const badUrl = { ...valid, jobUrl: 'not a url' };
  assert.ok(validateApplicationForm(badUrl).jobUrl);

  // Reject unsafe schemes to prevent XSS on imported or entered links
  const jsUrl = { ...valid, jobUrl: 'javascript:alert(1)' };
  assert.ok(validateApplicationForm(jsUrl).jobUrl);
  const dataUrl = { ...valid, jobUrl: 'data:text/html,<script>alert(1)</script>' };
  assert.ok(validateApplicationForm(dataUrl).jobUrl);
});

test('isSafeHttpUrl and normalizeUrl block dangerous protocols', () => {
  assert.equal(isSafeHttpUrl('https://stripe.com/jobs/123'), true);
  assert.equal(isSafeHttpUrl('http://example.org/career'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
  assert.equal(isSafeHttpUrl('file:///etc/passwd'), false);
  assert.equal(normalizeUrl('javascript:alert(1)'), '');
  assert.equal(normalizeUrl('example.com/jobs'), 'https://example.com/jobs');
});

test('follow-up helpers classify urgency and sort upcoming entries', () => {
  assert.equal(getFollowUpUrgency('2026-11-18', '2026-11-19'), 'overdue');
  assert.equal(getFollowUpUrgency('2026-11-19', '2026-11-19'), 'today');
  assert.equal(getFollowUpUrgency('2026-11-23', '2026-11-19'), 'upcoming');
  assert.equal(getFollowUpUrgency('2026-12-10', '2026-11-19'), 'later');
  assert.equal(getFollowUpUrgency('', '2026-11-19'), null);

  const samples = generateSampleApplications(new Date('2026-11-19T12:00:00Z'));
  const upcoming = getUpcomingFollowUps(samples, 4, '2026-11-19');
  assert.ok(upcoming.length > 0);
  assert.equal(upcoming[0].companyName, 'Linear');
});

test('buildDuplicateKey normalizes whitespace and casing', () => {
  assert.equal(
    buildDuplicateKey('  Stripe ', 'SWE Intern', '2026-11-19'),
    buildDuplicateKey('stripe', 'swe intern', '2026-11-19'),
  );
});

test('filterForExport respects all vs filtered scope', () => {
  const samples = generateSampleApplications(new Date('2026-11-19T12:00:00Z'));
  assert.equal(filterForExport(samples, 'all', 'Offers', 'No').length, 8);
  assert.equal(filterForExport(samples, 'filtered', 'Offers', 'Yes').length, 1);
  assert.equal(filterForExport(samples, 'filtered', 'Rejected', 'No').length, 1);
});
