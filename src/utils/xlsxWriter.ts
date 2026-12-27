import type { ApplicationRecord } from '../types/application';
import { computeDashboardStats, getTodayIsoDate } from './applicationLogic';

export const EXCEL_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const APPLICATIONS_SHEET_HEADERS = [
  'Company Name',
  'Role',
  'Type',
  'Status',
  'Date Applied',
  'H-1B Sponsorship',
  'Sponsorship Notes',
  'Work Mode',
  'Location',
  'Compensation',
  'Source',
  'Referral/Contact',
  'Resume Version',
  'Next Follow-Up Date',
  'Job URL',
  'Last Updated',
  'Notes',
] as const;

export function buildExportFilename(now: Date = new Date()): string {
  return `ApplyTrack_Applications_${getTodayIsoDate(now)}.xlsx`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnIndexToLetter(index: number): string {
  let n = index + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function inlineStringCell(colIndex: number, rowNumber: number, value: string, styleIndex: number): string {
  const ref = `${columnIndexToLetter(colIndex)}${rowNumber}`;
  const escaped = escapeXml(value);
  return `<c r="${ref}" t="inlineStr" s="${styleIndex}"><is><t xml:space="preserve">${escaped}</t></is></c>`;
}

function numericCell(colIndex: number, rowNumber: number, value: number, styleIndex: number): string {
  const ref = `${columnIndexToLetter(colIndex)}${rowNumber}`;
  return `<c r="${ref}" s="${styleIndex}"><v>${value}</v></c>`;
}

function buildApplicationsSheetXml(applications: readonly ApplicationRecord[]): string {
  const colWidths = [22, 28, 14, 19, 14, 18, 28, 12, 20, 18, 16, 22, 20, 18, 32, 22, 42];
  const colsXml = colWidths
    .map((width, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`)
    .join('');

  const headerCells = APPLICATIONS_SHEET_HEADERS.map((header, idx) =>
    inlineStringCell(idx, 1, header, 1),
  ).join('');
  const rows: string[] = [`<row r="1" ht="24" customHeight="1">${headerCells}</row>`];

  applications.forEach((app, rowIdx) => {
    const rowNumber = rowIdx + 2;
    const values = [
      app.companyName,
      app.roleTitle,
      app.applicationType,
      app.status,
      app.dateApplied,
      app.h1bSponsorship,
      app.sponsorshipNotes,
      app.workMode,
      app.location,
      app.compensation,
      app.source,
      app.referralContact,
      app.resumeVersion,
      app.nextFollowUpDate,
      app.jobUrl,
      app.lastUpdated,
      app.notes,
    ];

    const cellsXml = values.map((val, colIdx) => inlineStringCell(colIdx, rowNumber, val, 0)).join('');
    rows.push(`<row r="${rowNumber}">${cellsXml}</row>`);
  });

  const lastCol = columnIndexToLetter(APPLICATIONS_SHEET_HEADERS.length - 1);
  const lastRow = Math.max(1, applications.length + 1);

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    `<dimension ref="A1:${lastCol}${lastRow}"/>`,
    '<sheetViews>',
    '<sheetView tabSelected="1" workbookViewId="0">',
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>',
    '</sheetView>',
    '</sheetViews>',
    '<sheetFormatPr defaultRowHeight="20"/>',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${rows.join('')}</sheetData>`,
    `<autoFilter ref="A1:${lastCol}${lastRow}"/>`,
    '</worksheet>',
  ].join('');
}

function buildSummarySheetXml(
  applications: readonly ApplicationRecord[],
  scopeDescription: string,
  exportedOn: string,
): string {
  const stats = computeDashboardStats(applications);

  const metricRows: Array<[string, number]> = [
    ['Total Applications', stats.totalApplied],
    ['Applied', stats.appliedOnly],
    ['Pending / In Progress', stats.activePending],
    ['Interview / OA', stats.interviewsOa],
    ['Offers', stats.offers],
    ['Rejected', stats.rejected],
    ['Ghosted / Withdrawn', stats.ghostedWithdrawn],
    ['H-1B Sponsors Count', stats.h1bSponsors],
  ];

  const rows: string[] = [
    `<row r="1" ht="24" customHeight="1">${inlineStringCell(0, 1, 'Metric', 1)}${inlineStringCell(1, 1, 'Value', 1)}</row>`,
  ];

  metricRows.forEach(([label, count], idx) => {
    const rowNumber = idx + 2;
    rows.push(
      `<row r="${rowNumber}">${inlineStringCell(0, rowNumber, label, 2)}${numericCell(1, rowNumber, count, 3)}</row>`,
    );
  });

  const scopeRow = metricRows.length + 3;
  const dateRow = metricRows.length + 4;
  rows.push(
    `<row r="${scopeRow}">${inlineStringCell(0, scopeRow, 'Export Scope', 2)}${inlineStringCell(1, scopeRow, scopeDescription, 0)}</row>`,
  );
  rows.push(
    `<row r="${dateRow}">${inlineStringCell(0, dateRow, 'Exported Date', 2)}${inlineStringCell(1, dateRow, exportedOn, 0)}</row>`,
  );

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    `<dimension ref="A1:B${dateRow}"/>`,
    '<sheetViews>',
    '<sheetView workbookViewId="0">',
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>',
    '</sheetView>',
    '</sheetViews>',
    '<sheetFormatPr defaultRowHeight="20"/>',
    '<cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="30" customWidth="1"/></cols>',
    `<sheetData>${rows.join('')}</sheetData>`,
    '</worksheet>',
  ].join('');
}

const CONTENT_TYPES_XML = [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
  '<Default Extension="xml" ContentType="application/xml"/>',
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
  '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
  '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
  '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
  '</Types>',
].join('');

const ROOT_RELS_XML = [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
  '</Relationships>',
].join('');

const WORKBOOK_XML = [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
  '<sheets>',
  '<sheet name="Applications" sheetId="1" r:id="rId1"/>',
  '<sheet name="Summary" sheetId="2" r:id="rId2"/>',
  '</sheets>',
  '</workbook>',
].join('');

const WORKBOOK_RELS_XML = [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>',
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>',
  '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
  '</Relationships>',
].join('');

const STYLES_XML = [
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
  '<fonts count="3">',
  '<font><sz val="11"/><name val="Calibri"/></font>',
  '<font><b/><sz val="11"/><color rgb="FF1E1B4B"/><name val="Calibri"/></font>',
  '<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>',
  '</fonts>',
  '<fills count="3">',
  '<fill><patternFill patternType="none"/></fill>',
  '<fill><patternFill patternType="gray125"/></fill>',
  '<fill><patternFill patternType="solid"><fgColor rgb="FFE0E7FF"/><bgColor indexed="64"/></patternFill></fill>',
  '</fills>',
  '<borders count="2">',
  '<border><left/><right/><top/><bottom/><diagonal/></border>',
  '<border><left/><right/><top/><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>',
  '</borders>',
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
  '<cellXfs count="4">',
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>',
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
  '<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"><alignment horizontal="right"/></xf>',
  '</cellXfs>',
  '</styleSheet>',
].join('');

// CRC-32 lookup table for PKZIP compliance
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function createZipArchive(entries: readonly ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature PK\x03\x04
    lv.setUint16(4, 20, true); // version needed to extract
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression method: 0 (STORE)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature PK\x01\x02
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralDirectorySize = centralParts.reduce((sum, part) => sum + part.length, 0);

  // End of Central Directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // signature PK\x05\x06
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirectorySize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralDirectorySize + eocd.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;

  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);

  return output;
}

export function generateApplicationsXlsx(
  applications: readonly ApplicationRecord[],
  scopeDescription: string = 'All Applications',
  now: Date = new Date(),
): Uint8Array {
  const encoder = new TextEncoder();
  const exportedOn = getTodayIsoDate(now);

  const sheet1Xml = buildApplicationsSheetXml(applications);
  const sheet2Xml = buildSummarySheetXml(applications, scopeDescription, exportedOn);

  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: encoder.encode(CONTENT_TYPES_XML) },
    { name: '_rels/.rels', data: encoder.encode(ROOT_RELS_XML) },
    { name: 'xl/workbook.xml', data: encoder.encode(WORKBOOK_XML) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(WORKBOOK_RELS_XML) },
    { name: 'xl/styles.xml', data: encoder.encode(STYLES_XML) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet1Xml) },
    { name: 'xl/worksheets/sheet2.xml', data: encoder.encode(sheet2Xml) },
  ];

  return createZipArchive(entries);
}

/**
 * Helper used in tests and diagnostics to inspect stored ZIP entries.
 */
export function parseStoredZipEntries(zipBytes: Uint8Array): Map<string, string> {
  const decoder = new TextDecoder();
  const result = new Map<string, string>();
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let cursor = 0;

  while (cursor + 30 <= zipBytes.length) {
    const signature = view.getUint32(cursor, true);
    if (signature !== 0x04034b50) break;
    const compSize = view.getUint32(cursor + 18, true);
    const nameLen = view.getUint16(cursor + 26, true);
    const extraLen = view.getUint16(cursor + 28, true);
    const nameStart = cursor + 30;
    const name = decoder.decode(zipBytes.subarray(nameStart, nameStart + nameLen));
    const dataStart = nameStart + nameLen + extraLen;
    const content = decoder.decode(zipBytes.subarray(dataStart, dataStart + compSize));
    result.set(name, content);
    cursor = dataStart + compSize;
  }

  return result;
}
