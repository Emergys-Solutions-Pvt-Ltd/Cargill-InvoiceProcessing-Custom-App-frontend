/*
 * Bulk invoice upload (General Payments): reading a CSV / TXT / JSON file into rows, the sample template and the checks before sending.
 * Nothing is invented: a column the file does not have stays empty (and an empty optional field is left out of the request).
 * The server sets the initial status, so a Status column in a file is read (the template keeps the column) but never shown or sent.
 * Template columns, in this order: Invoice ID, Vendor Name, CUIT, Country Station, 1a Invoice, 2a Invoice, Amount, Status, Reception Date.
 */

/** Row fields in template order (the API names). */
export const BULK_FIELDS = ['id', 'vendorName', 'cuit', 'countryStation', 'invoice1a', 'invoice2a', 'amount', 'status', 'receptionDate'];

/** Fields shown and sent: everything except the status (the server sets it). */
export const BULK_SEND_FIELDS = BULK_FIELDS.filter((field) => field !== 'status');

/** Fields a row cannot be uploaded without. */
export const BULK_REQUIRED = ['id', 'vendorName', 'cuit', 'countryStation'];

export const emptyBulkRow = () => Object.fromEntries(BULK_FIELDS.map((field) => [field, '']));

const text = (value) => (value === undefined || value === null ? '' : String(value).trim());

/** Sample CSV the "Template" button downloads. */
export const bulkTemplateCsv = (appId) => [
  'Invoice ID,Vendor Name,CUIT,Country Station,1a Invoice,2a Invoice,Amount,Status,Reception Date',
  `INV-${appId.toUpperCase()}-8801,Molinos Agro S.A.,30-50001234-9,ARG - Rosario Port,0001-000501,0001-000502,18500.00,Pending,2026-07-22`,
  `INV-${appId.toUpperCase()}-8802,Vicentin S.A.I.C.,30-61234567-2,ARG - Bahía Blanca,0001-000503,0001-000504,22400.50,Approved,2026-07-23`,
  `INV-${appId.toUpperCase()}-8803,Terminal Quequén S.A.,30-71122334-5,BRA - Santos Terminal,0001-000505,0001-000506,12800.00,Pending,2026-07-24`
].join('\n');

/** One CSV line into cells: the delimiter is outside double quotes, a doubled quote inside quotes is one quote. */
const splitLine = (line, delimiter) => {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) { cells.push(cell); cell = ''; } else cell += char;
  }
  cells.push(cell);
  return cells.map((value) => value.trim());
};

/** The delimiter (comma, semicolon or tab) that splits the first line into the most cells. */
const detectDelimiter = (line) => [',', ';', '\t'].reduce((best, candidate) => (splitLine(line, candidate).length > splitLine(line, best).length ? candidate : best), ',');

const fromCsv = (content) => {
  const lines = content.replace(/^﻿/, '').split(/\r?\n/).filter((line) => line.trim().length > 0);
  const delimiter = lines.length ? detectDelimiter(lines[0]) : ',';
  const hasHeader = lines.length > 0 && /invoice|vendor/i.test(lines[0]);
  return (hasHeader ? lines.slice(1) : lines).map((line) => {
    const cells = splitLine(line, delimiter);
    return Object.fromEntries(BULK_FIELDS.map((field, index) => [field, text(cells[index])]));
  });
};

const fromJson = (content) => {
  const parsed = JSON.parse(content);
  const list = Array.isArray(parsed) ? parsed : (parsed.invoices || [parsed]);
  return list.map((item) => Object.fromEntries(BULK_FIELDS.map((field) => [field, text(item?.[field])])));
};

/**
 * Rows of a chosen file. Throws an Error whose message is a code the caller turns into text:
 *   'pdf'      PDF cannot be read in the browser
 *   'empty'    the file has no invoice rows
 *   'invalid'  the file is not valid CSV / JSON
 */
export const parseBulkFile = (fileName, content) => {
  const name = fileName.toLowerCase();
  if (name.endsWith('.pdf')) throw new Error('pdf');
  let rows;
  try {
    rows = name.endsWith('.json') ? fromJson(content) : fromCsv(content);
  } catch {
    throw new Error('invalid');
  }
  if (rows.length === 0) throw new Error('empty');
  return rows;
};

/** Fields of the row that are required and empty. */
export const missingBulkFields = (row) => BULK_REQUIRED.filter((field) => !text(row[field]));

/** 1-based numbers of the rows that miss a required field. */
export const incompleteBulkRows = (rows) => rows.flatMap((row, index) => (missingBulkFields(row).length > 0 ? [index + 1] : []));

/** The request body rows: empty optional fields are left out. */
export const bulkPayload = (rows) => rows.map((row) => Object.fromEntries(BULK_SEND_FIELDS.flatMap((field) => (text(row[field]) ? [[field, text(row[field])]] : []))));
