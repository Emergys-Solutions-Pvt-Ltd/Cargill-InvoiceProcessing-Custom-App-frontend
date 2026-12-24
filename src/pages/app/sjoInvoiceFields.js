import { formatDate, formatDateTime } from '../../utils/dateTime';

/*
 * SJO Invoice Details (legacy screen): the 59 fields of the field-access catalog (screen invoice_details), grouped in sections.
 * Source: shared/project-details/field-access/SJO-field-map.csv + the catalog in postgres/seed/field_access_visibility_sjo.sql.
 *
 * field: [id, label (English fallback of `sjoDetails.fields.<id>`), options]
 *   id     = camelCase of the column = the catalog `uiFieldId` = the save body key. GET .../field-access answers the snake_case column
 *            (`fieldKey`): snakeOf(id) is the key to look up.
 *   type   text | number | date | bool | country | bu | erp | process | user  (only used when the field has `save`)
 *   save   true when the id is one of the 25 keys of PUT .../details (H-BE-FE-006). A field without it is never editable.
 *   value  (invoice) => text shown read-only; stored values come from the invoice, invoice.sjoFields and invoice.sjoDetails (detail GET, H-PB-PF-008).
 */

export const snakeOf = (id) => id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/([a-z])(\d)/g, '$1_$2');

const lookup = (ref) => (ref ? (ref.code && ref.code !== ref.name ? `${ref.name} (${ref.code})` : ref.name) : null);
const text = (v) => (v === null || v === undefined || v === '' ? null : String(v));
const yes = (t) => (v) => (v ? t('yes', 'Yes') : t('no', 'No'));

// value readers: the invoice detail (base columns) or invoice.sjoFields (the SJO columns); `extra` = invoice.sjoDetails if the API adds it
const base = (key) => (invoice) => text(invoice[key] ?? invoice.sjoFields?.[key] ?? invoice.sjoDetails?.[key]);
const sd = (key) => (invoice) => invoice[key] ?? invoice.sjoFields?.[key] ?? invoice.sjoDetails?.[key];
const userRef = (key) => (invoice) => invoice.sjoDetails?.[key] ?? invoice[key] ?? invoice.sjoFields?.[key];
const userName = (key) => (invoice) => text(userRef(key)(invoice)?.name);
const dateOnly = (key) => (invoice) => formatDate(invoice[key] ?? invoice.sjoFields?.[key] ?? invoice.sjoDetails?.[key], null);

// [id, label, { type, save, read }] ; `read` = (invoice) => stored value used by the edit control (strings / lookup id / boolean)
const F = (id, label, options = {}) => ({ id, label, key: snakeOf(id), ...options });

export const SJO_SECTIONS = [
  {
    id: 'invoice',
    title: 'Invoice',
    fields: [
      F('id', 'Invoice ID', { value: (i) => text(i.id) }),
      F('invoiceCode', 'Invoice code', { value: (i) => text(i.id) }),
      F('invoiceDate', 'Invoice date', { save: true, type: 'date', value: dateOnly('invoiceDate'), raw: (i) => i.invoiceDate }),
      F('secondInvoiceNumber', 'Invoice number', { save: true, type: 'text', value: base('secondInvoiceNumber'), raw: (i) => i.secondInvoiceNumber }),
      F('invoice1a', '1a Invoice', { value: base('invoice1a') }),
      F('invoice2a', '2a Invoice', { value: base('invoice2a') }),
      F('numeroDocumento', 'Document number', { value: base('numeroDocumento') }),
      F('documentType', 'Document type', { save: true, type: 'text', value: base('documentType'), raw: sd('documentType') }),
      F('processId', 'Record type', { save: true, type: 'process', value: (i) => text(i.process?.name), raw: (i) => i.process?.id }),
      F('subProcess', 'Sub-process', { save: true, type: 'text', value: base('subProcess'), raw: sd('subProcess') }),
      F('amount', 'Invoice total', { save: true, type: 'number', value: base('amount'), raw: (i) => i.amount }),
      F('currencyCode', 'Invoice currency', { save: true, type: 'text', value: base('currencyCode'), raw: (i) => i.currencyCode }),
      F('invoiceSubtotalWithTax', 'Subtotal with tax', { value: base('invoiceSubtotalWithTax') }),
      F('paymentTerm', 'Payment term', { value: base('paymentTerm') }),
      F('paymentInstrument', 'Payment instrument', { value: base('paymentInstrument') }),
    ],
  },
  {
    id: 'fiscal',
    title: 'Country, BU and fiscal data',
    fields: [
      F('countryId', 'Country', { save: true, type: 'country', value: (i) => lookup(i.sjoFields?.country), raw: (i) => i.sjoFields?.country?.id }),
      F('businessUnitId', 'BU', { save: true, type: 'bu', value: (i) => lookup(i.sjoFields?.businessUnit), raw: (i) => i.sjoFields?.businessUnit?.id }),
      F('erpSystemId', 'ERP', { save: true, type: 'erp', value: (i) => lookup(i.sjoFields?.erpSystem), raw: (i) => i.sjoFields?.erpSystem?.id }),
      F('idFiscal', 'ID Fiscal', { save: true, type: 'text', value: (i) => text(i.sjoFields?.idFiscal), raw: (i) => i.sjoFields?.idFiscal }),
      F('abNumber', 'CUIT AB Number', { save: true, type: 'text', value: (i) => text(i.sjoFields?.abNumber), raw: (i) => i.sjoFields?.abNumber }),
      F('abName', 'CUIT AB Name', { save: true, type: 'text', value: (i) => text(i.sjoFields?.abName), raw: (i) => i.sjoFields?.abName }),
      F('cuit', 'CUIT', { value: base('cuit') }),
      F('cuitDueDate', 'CUIT due date', { value: dateOnly('cuitDueDate') }),
      F('vendorId', 'Vendor', { value: (i) => text(i.vendorLegalName ?? i.vendorName) }),
      F('stationId', 'Country station', { value: base('countryStation') }),
    ],
  },
  {
    id: 'assignment',
    title: 'Status and assignment',
    fields: [
      F('status', 'Status', { value: (i, c) => c.statusLabel }),
      F('stage', 'Stage', { value: (i) => text(i.stage?.name) }),
      F('assignedUserId', 'Assign to', { assign: true, value: (i) => text(i.assignedUser?.name), raw: (i) => i.assignedUser?.id }),
      F('buUserId', 'BU user', { save: true, type: 'user', value: userName('buUser'), raw: (i) => userRef('buUser')(i)?.id }),
      F('codingUserId', 'Coding user (specific user)', { save: true, type: 'user', value: userName('codingUser'), raw: (i) => userRef('codingUser')(i)?.id }),
      F('approverId', 'Approver', { value: userName('approver') }),
      F('ofApproverId', 'OF approver 1', { value: userName('ofApprover1') }),
      F('ofNumber', 'OF number', { save: true, type: 'number', value: base('ofNumber'), raw: sd('ofNumber') }),
      F('instruction', 'Business instructions', { value: base('instruction') }),
    ],
  },
  {
    id: 'flags',
    title: 'Flags',
    fields: [
      F('flowTurnDown', 'Flow Turn Down', { save: true, type: 'bool', value: (i, c) => yes(c.t)(i.sjoFields?.flowTurnDown), raw: (i) => !!i.sjoFields?.flowTurnDown }),
      F('criticalVendor', 'Critical Vendor', { save: true, type: 'bool', value: (i, c) => yes(c.t)(i.sjoFields?.criticalVendor), raw: (i) => !!i.sjoFields?.criticalVendor }),
      F('urgentInvoice', 'Urgent Invoice', { save: true, type: 'bool', value: (i, c) => yes(c.t)(i.sjoFields?.urgentInvoice), raw: (i) => !!i.sjoFields?.urgentInvoice }),
    ],
  },
  {
    id: 'comments',
    title: 'Comments and reasons',
    fields: [
      F('generalComment', 'General comments', { save: true, type: 'text', value: base('generalComment'), raw: sd('generalComment') }),
      F('exceptionCategory', 'Exception category', { save: true, type: 'text', value: base('exceptionCategory'), raw: sd('exceptionCategory') }),
      F('exceptionComment', 'Exception comment', { save: true, type: 'text', value: base('exceptionComment'), raw: sd('exceptionComment') }),
      F('pendingExceptionComment', 'Pending exception comment', { save: true, type: 'text', value: base('pendingExceptionComment'), raw: sd('pendingExceptionComment') }),
      F('rejectionCategory', 'Rejection category', { save: true, type: 'text', value: base('rejectionCategory'), raw: sd('rejectionCategory') }),
      F('rejectReason', 'Reject reason', { save: true, type: 'text', value: base('rejectReason'), raw: sd('rejectReason') }),
      F('approverComments', 'Approver comments', { value: base('approverComments') }),
      F('additionalInfo', 'Additional info', { value: base('additionalInfo') }),
      F('claimNumber', 'Claim number', { value: base('claimNumber') }),
    ],
  },
  {
    id: 'onbase',
    title: 'On Base',
    fields: [
      F('rfcReceptor', 'RFC receptor', { value: base('rfcReceptor') }),
      F('receivingCompany', 'Receiving company', { value: base('receivingCompany') }),
      F('folio', 'Folio', { value: base('folio') }),
      F('invoiceSubtotal', 'Subtotal', { value: base('invoiceSubtotal') }),
      F('paymentForm', 'Payment form', { value: base('paymentForm') }),
      F('paymentMethod', 'Payment method', { value: base('paymentMethod') }),
      F('statusAp', 'Status AP', { value: base('statusAp') }),
      F('onbaseFolder', 'OnBase folder', { value: base('onbaseFolder') }),
    ],
  },
  {
    id: 'reception',
    title: 'Reception',
    fields: [
      F('receptionDate', 'Reception date', { value: dateOnly('receptionDate') }),
      F('emailReceptionDate', 'Email reception date', { value: (i) => formatDateTime(i.emailReceptionDateTime ?? i.emailReceptionDate, null) }),
      F('filenetId', 'ID FileNet', { value: base('filenetId') }),
      F('originCityId', 'Origin', { value: (i) => text(i.origin?.name) }),
      F('destinationCityId', 'Destination', { value: (i) => text(i.destination?.name) }),
    ],
  },
];

export const SJO_FIELDS = SJO_SECTIONS.flatMap((section) => section.fields);
export const SJO_WRITABLE = SJO_FIELDS.filter((field) => field.save || field.assign);
export const SJO_FIELD_KEYS = new Set(SJO_FIELDS.map((field) => field.key));

/*
 * The form of the Figma SJO Invoice Details (frame 418:108771): four sections in the drawn order, then "Other details"
 * with every catalog field Figma does not draw, so nothing a user could see or edit before is lost.
 * Extra flags per field: flag = drawn as a priority-flag card; full = takes the whole row.
 */
const BY_ID = new Map(SJO_FIELDS.map((field) => [field.id, field]));
const pick = (ids) => ids.map((id) => BY_ID.get(id));
const flag = (id) => ({ ...BY_ID.get(id), flag: true });
const full = (id) => ({ ...BY_ID.get(id), full: true });
// drawn in Figma, but the API has no value for it yet: no `key`, so it is always shown read-only as "-"
const noData = (id, label, options) => ({ id, label, value: () => null, ...options });

const FIGMA_SECTIONS = [
  {
    id: 'details',
    title: 'Invoice Details',
    fields: [
      ...pick(['id', 'assignedUserId']),
      flag('flowTurnDown'), flag('criticalVendor'), flag('urgentInvoice'),
      ...pick(['countryId', 'businessUnitId', 'erpSystemId', 'idFiscal', 'abNumber', 'abName', 'secondInvoiceNumber', 'invoiceDate', 'documentType', 'processId']),
      full('subProcess'),
    ],
  },
  {
    id: 'onbase',
    title: 'OnBase',
    fields: pick(['rfcReceptor', 'receivingCompany', 'folio', 'invoiceSubtotal', 'paymentForm', 'paymentMethod', 'statusAp', 'onbaseFolder']),
  },
  {
    id: 'payment',
    title: 'Invoice Payment Details',
    fields: [
      ...pick(['currencyCode', 'amount', 'paymentInstrument', 'paymentTerm']),
      noData('dueDate', 'Invoice due date', { full: true }),
      full('generalComment'),
    ],
  },
  {
    id: 'statusDetails',
    title: 'Invoice Status Details',
    fields: [...pick(['status']), noData('responsibleUser', 'Responsible User'), full('instruction')],
  },
];

const DRAWN = new Set(FIGMA_SECTIONS.flatMap((section) => section.fields.map((field) => field.id)));

export const SJO_FIGMA_SECTIONS = [
  ...FIGMA_SECTIONS,
  { id: 'other', title: 'Other details', fields: SJO_FIELDS.filter((field) => !DRAWN.has(field.id)) },
];
