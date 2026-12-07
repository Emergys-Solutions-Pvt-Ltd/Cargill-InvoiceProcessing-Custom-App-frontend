import { formatDate, formatDateTime } from '../../utils/dateTime';

/*
 * Layout of the General Payments Invoice Details form: Figma "LATAM Invoice Workflow" > Invoice Details (nodes 49:11793 / 49:11795).
 * 11 sections of two-column rows, in the order of the design. The labels are the Figma ones; each is the English fallback of the key
 * `gpDetails.fields.<id>` (section titles: `gpDetails.sections.<id>`) in src/locales.
 *
 * field:
 *   id     key of the label and React key (unique)
 *   label  English text of Figma
 *   icon   'chevron' | 'calendar': the end icon Figma draws in the box (the control type it stands for)
 *   value  (ctx) => text | null shown in the read-only box; null shows "-" as in Figma
 *   edit   the form key of the six fields the API can save today (PUT /apps/:appId/invoices/:id/details): these render as live
 *          controls (see GpInvoiceDetails.jsx); every other field is read-only
 * ctx = { t, invoice, sf, statusLabel }: `sf` is invoice.sfFields (the legacy Salesforce columns, read-only until a write path exists).
 *
 * Fields with no data in the API yet show "-": abNumberPlain, concatenateCuitInvoiceNumber, expenseTypeDeprecated,
 * descriptionDeprecated, areaDeprecated, scheduleTime, emailNotificationCount, filePendingEmailNotification.
 * Date-only columns (YYYY-MM-DD) are shown as MM/DD/YYYY, timestamps as MM/DD/YYYY hh:mm AM (utils/dateTime.js; Figma draws DD/MM/YYYY).
 */

// null for an empty value so the read-only box shows "-"; booleans as Yes / No
const show = ({ t }, value) => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value ? t('yes', 'Yes') : t('no', 'No');
  return String(value);
};

const yesNo = ({ t }, value) => (value ? t('yes', 'Yes') : t('no', 'No'));

const money = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(value);
};

const f = (id, label, value, options = {}) => ({ id, label, value, ...options });

// columns of invoice.sfFields
const sfText = (key) => (c) => show(c, c.sf[key]);
const sfFlag = (key) => (c) => yesNo(c, c.sf[key]);
const sfDate = (key) => (c) => formatDate(c.sf[key], null);
const sfDateTime = (key) => (c) => formatDateTime(c.sf[key], null);
const none = () => null;

const CHEVRON = { icon: 'chevron' };
const CALENDAR = { icon: 'calendar' };

export const GP_SECTIONS = [
  {
    id: 'identification',
    title: 'Invoice Identification & Details',
    fields: [
      f('invoice1a2aCancel', '1° and 2° Invoice Number Cancel', sfText('invoice1a2aCancel'), CHEVRON),
      f('firstInvoiceNumber', '1° Invoice Number', (c) => show(c, c.invoice.firstInvoiceNumber)),
      f('firstInvoiceNumberCancel', '1° Invoice Number Cancel', sfText('firstInvoiceNumberCancel'), CHEVRON),
      f('secondInvoiceNumber', '2° Invoice Number', (c) => show(c, c.invoice.secondInvoiceNumber)),
      f('secondInvoiceNumberCancel', '2° Invoice Number Cancel', sfText('secondInvoiceNumberCancel'), CHEVRON),
      f('dueDateInvoice', 'Due Date Invoice', sfDate('dueDateInvoice'), CALENDAR),
      f('gpInvoiceNumber', 'GP Invoice Number', (c) => show(c, c.invoice.formattedInvoiceId)),
      f('invoiceDate', 'Invoice Date', (c) => formatDate(c.invoice.invoiceDate, null), CALENDAR),
      f('invoiceId', 'Invoice Id', (c) => show(c, c.invoice.id)),
      f('invoiceType', 'Invoice Type', sfText('invoiceType'), CHEVRON),
    ],
  },
  {
    id: 'vendor',
    title: 'Vendor & Business Information',
    fields: [
      f('claimNumber', 'Claim Number', none, { edit: 'claimNumber' }),
      f('vendorName', 'Vendor Name', (c) => show(c, c.invoice.vendorLegalName)),
    ],
  },
  {
    id: 'purchaseOrder',
    title: 'Purchase Order & Receipt Details',
    fields: [
      f('branchPlant', 'Branch Plant', sfText('branchPlant'), CHEVRON),
      f('cantidad', 'Cantidad', sfText('cantidad')),
      f('countryStation', 'Country Station', (c) => show(c, c.invoice.countryStation), CHEVRON),
      f('destination', 'Destination', none, { ...CHEVRON, edit: 'destinationCityId' }),
      f('havePo', 'Have PO', sfFlag('hasPo'), CHEVRON),
      f('orderType', 'Order Type', sfText('orderType'), CHEVRON),
      f('origin', 'Origin', none, { ...CHEVRON, edit: 'originCityId' }),
      f('poAttached', 'PO Attached', sfFlag('poAttached'), CHEVRON),
      f('poNumber', 'PO Number', sfText('poNumber'), CHEVRON),
      f('jdeProducto', 'JDE Producto', sfText('producto'), CHEVRON),
      f('receptionDate', 'Reception Date', (c) => formatDate(c.invoice.receptionDate, null), CALENDAR),
    ],
  },
  {
    id: 'financial',
    title: 'Financial & Accounting Information',
    fields: [
      f('abNumber', 'A.B. Number', sfText('abNumber')),
      f('abNumberPlain', 'AB Number', none),
      f('accountingRegister', 'Accounting Register', sfText('accountingRegister')),
      f('center', 'Center', sfText('center'), CHEVRON),
      f('codeOfImputation', 'Code of Imputation', sfText('codeOfImputation')),
      f('codeOfImputationStr', 'Code of Imputation', sfText('codeOfImputationStr')),
      f('codeType', 'Code Type', sfText('codeType'), CHEVRON),
      f('computationFormula', 'Computation Formula', sfText('computationFormula')),
      f('concatenateCuitInvoiceNumber', 'Concatenate CUIT Invoice Number', none),
      f('costCenter', 'Cost center', sfText('costCenter'), CHEVRON),
      f('distribution', 'Distribution', sfFlag('isDistribution')),
      f('distributionType', 'Distribution Type', sfText('distributionType'), CHEVRON),
      f('exchangeRate', 'Exchange Rate', sfText('exchangeRate')),
      f('expenseType', 'Expense Type', sfText('expenseType')),
      f('expenseTypeDeprecated', 'Expense Type (Deprecated)', none),
      f('gpCodeOfImputation', 'GP Code of Imputation', sfText('gpCodeOfImputation')),
      f('installmentPayment', 'Inst Payment', sfText('installmentPayment'), CHEVRON),
      f('invoiceCurrency', 'Invoice currency', (c) => show(c, c.invoice.currencyCode), CHEVRON),
      f('invoiceTotal', 'Invoice Total', (c) => money(c.invoice.amount)),
      f('jdeNumber', 'JDE Number', sfText('jdeNumber')),
      f('paymentTerm', 'Payment Term', sfText('paymentTerm'), CHEVRON),
    ],
  },
  {
    id: 'tax',
    title: 'Tax & Regulatory Information',
    fields: [
      f('caeExpirationDate', 'CAE Expiration Date', sfDate('caeExpirationDate'), CALENDAR),
      f('caeNumber', 'CAE Number', sfText('caeNumber')),
      f('cuit', 'CUIT', (c) => show(c, c.invoice.cuit)),
      f('drei', 'D.R.E.I.', sfText('drei'), CHEVRON),
    ],
  },
  {
    id: 'approval',
    title: 'Approval & Workflow Management',
    fields: [
      f('adminApprovedDate', 'Admin Approved Date', sfDateTime('adminApprovedDate'), CALENDAR),
      f('approvalDate', 'Approval Date', sfDateTime('approvalDate'), CALENDAR),
      f('adjustmentApproval', 'Aprobacion ajuste', sfText('adjustmentApproval'), CHEVRON),
      f('assignedUser', 'Assigned User', none, { ...CHEVRON, edit: 'assignedUserId' }),
      f('buEmployeeApproverDone', 'BU Employee Approver Done', sfFlag('buEmployeeApproverDone'), CHEVRON),
      f('changeProcess', 'Change Process', none, { ...CHEVRON, edit: 'processId' }),
      f('currentOwner', 'Current Owner', (c) => show(c, c.invoice.assignedUser?.name || c.invoice.stage?.name), CHEVRON),
      f('highPriority', 'High Priority', sfFlag('isHighPriority'), CHEVRON),
      f('invoicePaid', 'Invoice Paid', sfFlag('isInvoicePaid'), CHEVRON),
      f('isCcppLinked', 'Is CCPP Linked', (c) => yesNo(c, c.invoice.ccpps?.length > 0), CHEVRON),
      f('isManual', 'Is Manual', (c) => yesNo(c, c.invoice.isManual), CHEVRON),
      f('needApproval', 'Need Approval', sfFlag('needApproval'), CHEVRON),
      f('owner', 'Owner', sfText('ownerLegacyId'), CHEVRON),
      f('pendingReason', 'Pending reason', sfText('pendingReason'), CHEVRON),
      f('rejectionDate', 'Rejection Date', sfDateTime('rejectionDate'), CALENDAR),
      f('stage', 'Stage', (c) => show(c, c.invoice.stage?.name), CHEVRON),
      f('status', 'Status', (c) => show(c, c.statusLabel), CHEVRON),
      f('subProcess', 'Sub Process', sfText('subProcess'), CHEVRON),
    ],
  },
  {
    id: 'legacyAmounts',
    title: 'Legacy Amounts',
    fields: [
      f('legacyCaeNumber', 'CAE Number', sfText('caeNumber')),
      f('legacyExchangeRate', 'Exchange Rate', sfText('exchangeRate'), CHEVRON),
      f('legacyPaymentTerm', 'Payment Term', sfText('paymentTerm'), CHEVRON),
      f('legacyCantidad', 'Cantidad', sfText('cantidad'), CHEVRON),
    ],
  },
  {
    id: 'email',
    title: 'Email & Notification Details',
    fields: [
      f('ccAddress', 'cc Address', (c) => show(c, c.invoice.sourceEmail?.cc?.join(', '))),
      f('clientEmail', 'Client Email', sfText('clientEmail')),
      f('emailReceptionDate', 'Email Reception Date', (c) => formatDateTime(c.invoice.emailReceptionDateTime, null), CALENDAR),
      f('emailDescription', 'Email Description', (c) => show(c, c.invoice.sourceEmail?.body)),
      f('emailNotificationCount', 'Email Notification Count', none),
      f('emailSubject', 'Email Subject', (c) => show(c, c.invoice.sourceEmail?.subject)),
      f('filePendingEmailNotification', 'File Pending Email Notification', none, CHEVRON),
      f('toEmailAddress', 'to Email Address', (c) => show(c, c.invoice.sourceEmail?.to?.join(', '))),
    ],
  },
  {
    id: 'attachments',
    title: 'Attachments & Document Management',
    fields: [
      f('attachmentId', 'Attachment ID', (c) => show(c, c.invoice.attachments?.[0]?.id)),
      f('attachmentNameBeforeChange', 'Attachment Name before change', sfText('attachmentNameBeforeChange')),
      f('boortmalInvoice', 'Boortmal Invoice', sfFlag('isBoortmalInvoice')),
      f('adjustmentDoc', 'Doc ajuste', sfText('adjustmentDoc')),
      f('downloadedInvoice', 'Downloaded Invoice', sfFlag('isDownloadedInvoice'), CHEVRON),
      f('filenetId', 'ID Filenet', (c) => show(c, c.invoice.filenetId)),
    ],
  },
  {
    id: 'observations',
    title: 'Observations & Exception Management',
    fields: [
      f('additionalInfo', 'Additional Info', none, { edit: 'additionalInfo' }),
      f('adminObservation', 'Admin Observation', sfText('adminObservation')),
      f('approvalObservation', 'Approval Observation', sfText('approvalObservation')),
      f('cbsObservation', 'CBS Observation', sfText('cbsObservation')),
      f('creditNote', 'Credit Note', (c) => yesNo(c, c.invoice.creditNote), CHEVRON),
      f('creditNoteComments', 'Credit Note Comments', sfText('creditNoteComments')),
      f('description', 'Description', sfText('description')),
      f('descriptionDeprecated', 'Description (Deprecated)', none),
      f('notes', 'Notes', sfText('notes')),
      f('observation', 'Observation', sfText('observation')),
      f('rejectObservation', 'Reject observation', sfText('rejectObservation')),
      f('rejectReason', 'Reject reason', sfText('rejectReason')),
    ],
  },
  {
    id: 'system',
    title: 'System Information & Audit Trail',
    fields: [
      f('area', 'Area', sfText('area'), CHEVRON),
      f('areaDeprecated', 'Area (Deprecated)', none, CHEVRON),
      f('createdBy', 'Created By', (c) => show(c, c.invoice.createdBy?.name), CHEVRON),
      f('createdByName', 'Created By Name', (c) => show(c, c.invoice.createdBy?.name), CHEVRON),
      f('lastModifiedBy', 'Last Modified By', (c) => show(c, c.invoice.updatedBy?.name), CHEVRON),
      f('lastModifiedByName', 'Last Modified By Name', (c) => show(c, c.invoice.updatedBy?.name), CHEVRON),
      f('nroDeO6', 'Nro de 06', sfText('nroDeO6'), CHEVRON),
      f('processedDate', 'Processed Date', sfDateTime('processedDate'), CALENDAR),
      f('scheduleTime', 'Schedule Time', none, CHEVRON),
      f('user', 'User', sfText('userLegacyId'), CHEVRON),
      f('vipControlDone', 'VIP Control Done', sfFlag('vipControlDone'), CHEVRON),
      f('x1Number', 'X1 Number', sfText('x1Number'), CHEVRON),
    ],
  },
];
