import { formatDate, formatDateTime } from '../../utils/dateTime';
import { snakeOf } from './sjoInvoiceFields';

/*
 * ROSPBU Invoice Details (legacy screen): the 90 fields of the ROSPBU field-access catalog (screen invoice_details), grouped in sections.
 * Source: postgres/common/workflow/reference/field_access_visibility_rospbu.sql (catalog) + shared/project-details/field-access/ROSPBU-field-map.csv.
 * Same shape as sjoInvoiceFields.js:
 *   id     = camelCase of the column = the catalog `uiFieldId` = the save body key. GET .../field-access answers the snake_case column (`fieldKey`).
 *   type   text | number | date | bool | country | bu | erp | process | user  (only used when the field has `save`)
 *   save   true when the id is one of the 62 keys of PUT .../details (H-PB-PF-009). A field without it is never editable.
 *   assign the assigned user: own route (PUT .../assignees/:roleCode), not part of the patch.
 *   value  (invoice) => text shown read-only; stored values come from the invoice, invoice.rospbuFields and invoice.rospbuDetails.
 */

const lookup = (ref) => (ref ? (ref.code && ref.code !== ref.name ? `${ref.name} (${ref.code})` : ref.name) : null);
const text = (v) => (v === null || v === undefined || v === '' ? null : String(v));
const yes = (t) => (v) => (v ? t('yes', 'Yes') : t('no', 'No'));

// stored value: the invoice itself, invoice.rospbuFields, then invoice.rospbuDetails (all null-safe)
const sd = (key) => (invoice) => invoice[key] ?? invoice.rospbuFields?.[key] ?? invoice.rospbuDetails?.[key];
const base = (key) => (invoice) => text(sd(key)(invoice));
const dateOnly = (key) => (invoice) => formatDate(sd(key)(invoice), null);
const userRef = (key) => (invoice) => invoice.rospbuDetails?.[key] ?? invoice[key] ?? invoice.rospbuFields?.[key];
const userName = (key) => (invoice) => text(userRef(key)(invoice)?.name);
const flag = (key) => (invoice, c) => {
  const v = sd(key)(invoice);
  return v === null || v === undefined ? null : yes(c.t)(v);
};
const refOf = (key) => (invoice) => invoice.rospbuFields?.[key];

const F = (id, label, options = {}) => ({ id, label, key: snakeOf(id), ...options });
const text_ = (id, label, extra = {}) => F(id, label, { save: true, type: 'text', value: base(id), raw: sd(id), ...extra });
const number_ = (id, label, extra = {}) => F(id, label, { save: true, type: 'number', value: base(id), raw: sd(id), ...extra });
const bool_ = (id, label) => F(id, label, { save: true, type: 'bool', value: flag(id), raw: (i) => !!sd(id)(i) });
const view_ = (id, label, value) => F(id, label, { value: value || base(id) });

export const ROSPBU_SECTIONS = [
  {
    id: 'invoice',
    title: 'Invoice',
    fields: [
      view_('id', 'Invoice ID', (i) => text(i.id)),
      view_('invoiceCode', 'Invoice code', (i) => text(i.id)),
      F('invoiceDate', 'Invoice date', { save: true, type: 'date', value: dateOnly('invoiceDate'), raw: sd('invoiceDate') }),
      text_('secondInvoiceNumber', 'Invoice number'),
      view_('invoice1a', '1a Invoice'),
      view_('invoice2a', '2a Invoice'),
      text_('numeroDocumento', 'Document number'),
      text_('documentType', 'Document type'),
      F('processId', 'Record type', { save: true, type: 'process', value: (i) => text(i.process?.name), raw: (i) => i.process?.id }),
      view_('recordType', 'Record type (text)', (i) => text(i.process?.name)),
      text_('subProcess', 'Sub-process'),
      number_('amount', 'Invoice total'),
      text_('currencyCode', 'Invoice currency', { value: (i) => text(i.currencyCode ?? i.rospbuFields?.currency), raw: (i) => i.currencyCode ?? i.rospbuFields?.currency }),
      view_('invoiceSubtotalWithTax', 'Subtotal with tax'),
      F('dueDate', 'Due date', { save: true, type: 'date', value: dateOnly('dueDate'), raw: sd('dueDate') }),
      text_('instrumentoPago', 'Payment instrument'),
      text_('timbrado', 'Timbrado'),
      bool_('containsVat', 'Contains VAT'),
    ],
  },
  {
    id: 'fiscal',
    title: 'Country, BU and fiscal data',
    fields: [
      F('countryId', 'Country', { save: true, type: 'country', value: (i) => lookup(refOf('country')(i)), raw: (i) => refOf('country')(i)?.id }),
      F('businessUnitId', 'BU', { save: true, type: 'bu', value: (i) => lookup(refOf('businessUnit')(i)), raw: (i) => refOf('businessUnit')(i)?.id }),
      F('erpSystemId', 'ERP', { save: true, type: 'erp', value: (i) => lookup(refOf('erpSystem')(i)), raw: (i) => refOf('erpSystem')(i)?.id }),
      text_('cuit', 'ID Fiscal', { value: (i) => text(i.cuit), raw: (i) => i.cuit }),
      view_('cuitAbNumber', 'CUIT AB Number', (i) => text(sd('cuitAbNumber')(i) ?? sd('abNumber')(i))),
      view_('vendorName', 'CUIT AB Name', (i) => text(i.vendorLegalName ?? i.vendorName)),
      view_('vendorId', 'Vendor', (i) => text(i.vendorLegalName ?? i.vendorName)),
      view_('stationId', 'Country station', (i) => text(i.countryStation)),
      text_('bpNumber', 'BP Number'),
    ],
  },
  {
    id: 'assignment',
    title: 'Status and assignment',
    fields: [
      view_('status', 'Status', (i, c) => c.statusLabel),
      view_('stage', 'Stage', (i) => text(i.stage?.name)),
      F('assignedUserId', 'Assign to', { assign: true, value: (i) => text(i.assignedUser?.name), raw: (i) => i.assignedUser?.id }),
      view_('userId', 'User', (i) => userName('user')(i) ?? text(i.assignedUser?.name)),
      F('buUserId', 'BU user', { save: true, type: 'user', value: userName('buUser'), raw: (i) => userRef('buUser')(i)?.id }),
      F('codingUserId', 'Coding user (specific user)', { save: true, type: 'user', value: userName('codingUser'), raw: (i) => userRef('codingUser')(i)?.id }),
      F('approverId', 'Approver', { save: true, type: 'user', value: userName('approver'), raw: (i) => userRef('approver')(i)?.id }),
      number_('ofNumber', 'OF number'),
      ...Array.from({ length: 10 }, (_, n) => F(`ofApprover${n + 1}Id`, `OF approver ${n + 1}`, {
        save: true, type: 'user', value: userName(`ofApprover${n + 1}`), raw: (i) => userRef(`ofApprover${n + 1}`)(i)?.id,
      })),
      view_('isException', 'Is exception', flag('isException')),
      view_('isPendingException', 'Is pending exception', flag('isPendingException')),
    ],
  },
  {
    id: 'flags',
    title: 'Flags',
    fields: [
      bool_('flowTurnDown', 'Flow Turn Down'),
      bool_('urgent', 'Urgent invoice'),
      bool_('advancePayment', 'Advance payment'),
    ],
  },
  {
    id: 'rospbu',
    title: 'ROSPBU information',
    fields: [
      text_('retencion', 'Withholding'),
      text_('codigoImputacion', 'Imputation code'),
      text_('nroAr', 'AR number'),
      number_('cantidad', 'Quantity'),
      text_('producto', 'Product'),
      text_('np', 'NP'),
      text_('nroRemito', 'Delivery note number'),
      text_('filial', 'Branch (FILIAL)'),
      text_('centroEmisor', 'Issuing center'),
      text_('poNumber', 'PO number'),
      text_('numeroLiquidacion', 'Settlement number'),
      text_('branchPlant', 'Branch plant'),
      text_('tipoOperacion', 'Operation type (G_TIPO_OPER)'),
      text_('authorizationCode', 'Authorization code'),
      text_('controlCode', 'Control code'),
      text_('advanceNumber', 'Advance number'),
      number_('paymentTerm', 'Payment term'),
      F('benefAlternativo', 'Alternative beneficiary', { save: true, type: 'text', choices: ['Si', 'No'], value: base('benefAlternativo'), raw: sd('benefAlternativo') }),
      text_('benefAlternativoName', 'Alternative beneficiary name'),
      number_('discountAmount', 'Discount amount'),
      number_('exemptAmount', 'Exempt amount'),
      view_('accountingAccount', 'Accounting account'),
    ],
  },
  {
    id: 'comments',
    title: 'Comments and reasons',
    fields: [
      text_('generalComment', 'General comments'),
      text_('additionalInfo', 'Additional info'),
      text_('exceptionCategory', 'Exception category'),
      text_('exceptionComment', 'Exception comment'),
      text_('pendingExceptionComment', 'Pending exception comment'),
      text_('rejectionCategory', 'Rejection category'),
      text_('rejectReason', 'Reject reason'),
      view_('approverComments', 'Approver comments'),
      view_('claimNumber', 'Claim number'),
    ],
  },
  {
    id: 'reception',
    title: 'Reception',
    fields: [
      view_('receptionDate', 'Reception date', dateOnly('receptionDate')),
      view_('emailReceptionDate', 'Email reception date', (i) => formatDateTime(i.emailReceptionDateTime ?? i.emailReceptionDate, null)),
      view_('emailSubject', 'Email subject', (i) => text(i.sourceEmail?.subject)),
      view_('clientEmail', 'Client email'),
      view_('receivingCompany', 'Receiving company'),
      view_('filenetId', 'ID FileNet'),
      view_('serviceRequestId', 'Service request ID'),
      view_('originCityId', 'Origin', (i) => text(i.origin?.name)),
      view_('destinationCityId', 'Destination', (i) => text(i.destination?.name)),
    ],
  },
];

export const ROSPBU_FIELDS_ALL = ROSPBU_SECTIONS.flatMap((section) => section.fields);
export const ROSPBU_WRITABLE = ROSPBU_FIELDS_ALL.filter((field) => field.save || field.assign);
export const ROSPBU_FIELD_KEYS = new Set(ROSPBU_FIELDS_ALL.map((field) => field.key));
