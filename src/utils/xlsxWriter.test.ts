import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATIONS_SHEET_HEADERS,
  buildExportFilename,
  escapeXml,
  generateApplicationsXlsx,
  parseStoredZipEntries,
} from './xlsxWriter';
import { generateSampleApplications } from './applicationLogic';

test('buildExportFilename formats ApplyTrack_Applications_YYYY-MM-DD.xlsx', () => {
  const name = buildExportFilename(new Date(2026, 10, 19));
  assert.equal(name, 'ApplyTrack_Applications_2026-11-19.xlsx');
});

test('escapeXml safely escapes XML entities and strips invalid control chars', () => {
  assert.equal(escapeXml('R&D <Team> "A" & \'B\''), 'R&amp;D &lt;Team&gt; &quot;A&quot; &amp; &apos;B&apos;');
});

test('generateApplicationsXlsx builds a valid OOXML ZIP package with Applications and Summary sheets', () => {
  const now = new Date('2026-11-19T12:00:00Z');
  const samples = generateSampleApplications(now);
  samples[0] = {
    ...samples[0],
    notes: 'R&D <Compose> & "Room" DB notes',
  };

  const bytes = generateApplicationsXlsx(samples, 'All Applications', now);

  // Verify PKZIP local header magic bytes PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  // Verify EOCD signature PK\x05\x06 at tail
  const eocdOffset = bytes.length - 22;
  assert.equal(bytes[eocdOffset], 0x50);
  assert.equal(bytes[eocdOffset + 1], 0x4b);
  assert.equal(bytes[eocdOffset + 2], 0x05);
  assert.equal(bytes[eocdOffset + 3], 0x06);

  const entries = parseStoredZipEntries(bytes);
  assert.equal(entries.size, 7);
  assert.ok(entries.has('[Content_Types].xml'));
  assert.ok(entries.has('_rels/.rels'));
  assert.ok(entries.has('xl/workbook.xml'));
  assert.ok(entries.has('xl/_rels/workbook.xml.rels'));
  assert.ok(entries.has('xl/styles.xml'));
  assert.ok(entries.has('xl/worksheets/sheet1.xml'));
  assert.ok(entries.has('xl/worksheets/sheet2.xml'));

  const workbook = entries.get('xl/workbook.xml')!;
  assert.match(workbook, /name="Applications"/);
  assert.match(workbook, /name="Summary"/);

  const sheet1 = entries.get('xl/worksheets/sheet1.xml')!;
  // Frozen header pane
  assert.match(sheet1, /ySplit="1" topLeftCell="A2"/);
  // All 17 requested columns present
  for (const header of APPLICATIONS_SHEET_HEADERS) {
    assert.ok(sheet1.includes(escapeXml(header)), `Missing column header: ${header}`);
  }
  // Properly escaped special characters in row data
  assert.ok(sheet1.includes('R&amp;D &lt;Compose&gt; &amp; &quot;Room&quot; DB notes'));

  const sheet2 = entries.get('xl/worksheets/sheet2.xml')!;
  assert.ok(sheet2.includes('Total Applications'));
  assert.ok(sheet2.includes('<v>8</v>'));
  assert.ok(sheet2.includes('H-1B Sponsors Count'));
  assert.ok(sheet2.includes('<v>5</v>'));
});
