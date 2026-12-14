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
 *   key / save / type / raw   added below from GP_ACCESS: `key` = the invoice column (snake_case) the rules of GET .../field-access talk about
 *          (shared/project-details/field-access/GP-field-map.csv); `save` = the camelCase body key of PUT .../details (a field without it is
 *          never editable); `type` = text | number | date | bool | city | process | user; `raw(ctx)` = the stored value the control starts with.
 *          A field is live (editable / required) only when the field-access answer says so (an Admin: every field that has `save`).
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

const SECTIONS = [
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
      f('claimNumber', 'Claim Number', (c) => show(c, c.invoice.claimNumber)),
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
      f('destination', 'Destination', (c) => show(c, c.invoice.destination?.name), CHEVRON),
      f('havePo', 'Have PO', sfFlag('hasPo'), CHEVRON),
      f('orderType', 'Order Type', sfText('orderType'), CHEVRON),
      f('origin', 'Origin', (c) => show(c, c.invoice.origin?.name), CHEVRON),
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
      f('assignedUser', 'Assigned User', (c) => show(c, c.invoice.assignedUser?.name), CHEVRON),
      f('buEmployeeApproverDone', 'BU Employee Approver Done', sfFlag('buEmployeeApproverDone'), CHEVRON),
      f('changeProcess', 'Change Process', (c) => show(c, c.invoice.process?.name), CHEVRON),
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
      f('additionalInfo', 'Additional Info', (c) => show(c, c.invoice.additionalInfo)),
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

const sfRaw = (key) => (c) => c.sf[key];
const inv = (key) => (c) => c.invoice[key];

// id -> [key, save, type, raw]; `save` null = the rules can hide / lock the field, but it has no save path (read-only for everyone)
const GP_ACCESS = {
  invoice1a2aCancel: ['invoice_1a_2a_cancel', 'invoice1a2aCancel', 'text', sfRaw('invoice1a2aCancel')],
  firstInvoiceNumber: ['first_invoice_number', 'firstInvoiceNumber', 'text', inv('firstInvoiceNumber')],
  firstInvoiceNumberCancel: ['first_invoice_number_cancel', 'firstInvoiceNumberCancel', 'text', sfRaw('firstInvoiceNumberCancel')],
  secondInvoiceNumber: ['second_invoice_number', 'secondInvoiceNumber', 'text', inv('secondInvoiceNumber')],
  secondInvoiceNumberCancel: ['second_invoice_number_cancel', 'secondInvoiceNumberCancel', 'text', sfRaw('secondInvoiceNumberCancel')],
  dueDateInvoice: ['due_date_invoice', 'dueDateInvoice', 'date', sfRaw('dueDateInvoice')],
  invoiceDate: ['invoice_date', 'invoiceDate', 'date', inv('invoiceDate')],
  invoiceType: ['invoice_type', 'invoiceType', 'text', sfRaw('invoiceType')],
  claimNumber: ['claim_number', 'claimNumber', 'number', inv('claimNumber')],
  vendorName: ['vendor_id', null],
  branchPlant: ['branch_plant', 'branchPlant', 'text', sfRaw('branchPlant')],
  cantidad: ['cantidad', 'cantidad', 'text', sfRaw('cantidad')],
  destination: ['destination_city_id', 'destinationCityId', 'city', (c) => c.invoice.destination?.id],
  havePo: ['has_po', 'hasPo', 'bool', sfRaw('hasPo')],
  orderType: ['order_type', 'orderType', 'text', sfRaw('orderType')],
  origin: ['origin_city_id', 'originCityId', 'city', (c) => c.invoice.origin?.id],
  poNumber: ['po_number', 'poNumber', 'text', sfRaw('poNumber')],
  jdeProducto: ['producto', 'producto', 'text', sfRaw('producto')],
  receptionDate: ['reception_date', null],
  abNumber: ['ab_number', null],
  accountingRegister: ['accounting_register', 'accountingRegister', 'text', sfRaw('accountingRegister')],
  center: ['center', 'center', 'text', sfRaw('center')],
  codeOfImputation: ['code_of_imputation', 'codeOfImputation', 'text', sfRaw('codeOfImputation')],
  codeOfImputationStr: ['code_of_imputation_str', 'codeOfImputationStr', 'text', sfRaw('codeOfImputationStr')],
  codeType: ['code_type', 'codeType', 'text', sfRaw('codeType')],
  costCenter: ['cost_center', 'costCenter', 'text', sfRaw('costCenter')],
  distribution: ['is_distribution', 'isDistribution', 'bool', sfRaw('isDistribution')],
  exchangeRate: ['exchange_rate', 'exchangeRate', 'text', sfRaw('exchangeRate')],
  installmentPayment: ['installment_payment', 'installmentPayment', 'text', sfRaw('installmentPayment')],
  invoiceCurrency: ['currency_code', 'currencyCode', 'text', inv('currencyCode')],
  invoiceTotal: ['amount', 'amount', 'number', inv('amount')],
  jdeNumber: ['jde_number', 'jdeNumber', 'text', sfRaw('jdeNumber')],
  paymentTerm: ['payment_term', null],
  caeExpirationDate: ['cae_expiration_date', 'caeExpirationDate', 'date', sfRaw('caeExpirationDate')],
  caeNumber: ['cae_number', 'caeNumber', 'text', sfRaw('caeNumber')],
  cuit: ['cuit', 'cuit', 'text', inv('cuit')],
  drei: ['drei', 'drei', 'text', sfRaw('drei')],
  adjustmentApproval: ['adjustment_approval', 'adjustmentApproval', 'text', sfRaw('adjustmentApproval')],
  assignedUser: ['assigned_user_id', 'assignedUserId', 'user', (c) => c.invoice.assignedUser?.id],
  changeProcess: ['process_id', 'processId', 'process', (c) => c.invoice.process?.id],
  currentOwner: ['team_id', null],
  highPriority: ['is_high_priority', 'isHighPriority', 'bool', sfRaw('isHighPriority')],
  invoicePaid: ['is_invoice_paid', 'isInvoicePaid', 'bool', sfRaw('isInvoicePaid')],
  isManual: ['is_manual', null],
  pendingReason: ['pending_reason', null],
  stage: ['stage', null],
  status: ['status', null],
  subProcess: ['sub_process', 'subProcess', 'text', sfRaw('subProcess')],
  emailReceptionDate: ['email_reception_date', null],
  boortmalInvoice: ['is_boortmal_invoice', null],
  adjustmentDoc: ['adjustment_doc', 'adjustmentDoc', 'text', sfRaw('adjustmentDoc')],
  filenetId: ['filenet_id', 'filenetId', 'text', inv('filenetId')],
  additionalInfo: ['additional_info', 'additionalInfo', 'text', inv('additionalInfo')],
  cbsObservation: ['cbs_observation', null],
  observation: ['observation', 'observation', 'text', sfRaw('observation')],
  rejectObservation: ['reject_observation', 'rejectObservation', 'text', sfRaw('rejectObservation')],
  rejectReason: ['reject_reason', 'rejectReason', 'text', sfRaw('rejectReason')],
  nroDeO6: ['nro_de_o6', 'nroDeO6', 'text', sfRaw('nroDeO6')],
  x1Number: ['x1_number', 'x1Number', 'text', sfRaw('x1Number')],
};

// ui field id -> API field key of GET .../field-access (the database catalog app.field_access_fields, H-DB-BE-009): EVERY field has one,
// and the screen default for a GP field without a matching rule is HIDDEN, so a field with no key here would wrongly always show
const GP_FIELD_KEYS = {
  invoice1a2aCancel: 'invoice_1a_2a_cancel',
  firstInvoiceNumber: 'first_invoice_number',
  firstInvoiceNumberCancel: 'first_invoice_number_cancel',
  secondInvoiceNumber: 'second_invoice_number',
  secondInvoiceNumberCancel: 'second_invoice_number_cancel',
  dueDateInvoice: 'due_date_invoice',
  gpInvoiceNumber: 'invoice_code',
  invoiceDate: 'invoice_date',
  invoiceId: 'id',
  invoiceType: 'invoice_type',
  claimNumber: 'claim_number',
  vendorName: 'vendor_id',
  branchPlant: 'branch_plant',
  cantidad: 'cantidad',
  countryStation: 'station_id',
  destination: 'destination_city_id',
  havePo: 'has_po',
  orderType: 'order_type',
  origin: 'origin_city_id',
  poAttached: 'po_attached',
  poNumber: 'po_number',
  jdeProducto: 'producto',
  receptionDate: 'reception_date',
  abNumber: 'ab_number',
  abNumberPlain: 'ab_number_plain',
  accountingRegister: 'accounting_register',
  center: 'center',
  codeOfImputation: 'code_of_imputation',
  codeOfImputationStr: 'code_of_imputation_str',
  codeType: 'code_type',
  computationFormula: 'computation_formula',
  concatenateCuitInvoiceNumber: 'concatenate_cuit_invoice_number',
  costCenter: 'cost_center',
  distribution: 'is_distribution',
  distributionType: 'distribution_type',
  exchangeRate: 'exchange_rate',
  expenseType: 'expense_type',
  expenseTypeDeprecated: 'expense_type_deprecated',
  gpCodeOfImputation: 'gp_code_of_imputation',
  installmentPayment: 'installment_payment',
  invoiceCurrency: 'currency_code',
  invoiceTotal: 'amount',
  jdeNumber: 'jde_number',
  paymentTerm: 'payment_term',
  caeExpirationDate: 'cae_expiration_date',
  caeNumber: 'cae_number',
  cuit: 'cuit',
  drei: 'drei',
  adminApprovedDate: 'admin_approved_date',
  approvalDate: 'approval_date',
  adjustmentApproval: 'adjustment_approval',
  assignedUser: 'assigned_user_id',
  buEmployeeApproverDone: 'bu_employee_approver_done',
  changeProcess: 'process_id',
  currentOwner: 'team_id',
  highPriority: 'is_high_priority',
  invoicePaid: 'is_invoice_paid',
  isCcppLinked: 'is_ccpp_linked',
  isManual: 'is_manual',
  needApproval: 'need_approval',
  owner: 'owner_legacy_id',
  pendingReason: 'pending_reason',
  rejectionDate: 'rejection_date',
  stage: 'stage',
  status: 'status',
  subProcess: 'sub_process',
  legacyCaeNumber: 'legacy_cae_number',
  legacyExchangeRate: 'legacy_exchange_rate',
  legacyPaymentTerm: 'legacy_payment_term',
  legacyCantidad: 'legacy_cantidad',
  ccAddress: 'cc_address',
  clientEmail: 'client_email',
  emailReceptionDate: 'email_reception_date',
  emailDescription: 'email_description',
  emailNotificationCount: 'email_notification_count',
  emailSubject: 'email_subject',
  filePendingEmailNotification: 'file_pending_email_notification',
  toEmailAddress: 'to_email_address',
  attachmentId: 'attachment_id',
  attachmentNameBeforeChange: 'attachment_name_before_change',
  boortmalInvoice: 'is_boortmal_invoice',
  adjustmentDoc: 'adjustment_doc',
  downloadedInvoice: 'is_downloaded_invoice',
  filenetId: 'filenet_id',
  additionalInfo: 'additional_info',
  adminObservation: 'admin_observation',
  approvalObservation: 'approval_observation',
  cbsObservation: 'cbs_observation',
  creditNote: 'credit_note',
  creditNoteComments: 'credit_note_comments',
  description: 'description',
  descriptionDeprecated: 'description_deprecated',
  notes: 'notes',
  observation: 'observation',
  rejectObservation: 'reject_observation',
  rejectReason: 'reject_reason',
  area: 'area',
  areaDeprecated: 'area_deprecated',
  createdBy: 'created_by',
  createdByName: 'created_by_name',
  lastModifiedBy: 'last_modified_by',
  lastModifiedByName: 'last_modified_by_name',
  nroDeO6: 'nro_de_o6',
  processedDate: 'processed_date',
  scheduleTime: 'schedule_time',
  user: 'user_legacy_id',
  vipControlDone: 'vip_control_done',
  x1Number: 'x1_number',
};

export const GP_SECTIONS = SECTIONS.map((section) => ({
  ...section,
  fields: section.fields.map((field) => {
    const entry = GP_ACCESS[field.id];
    const key = GP_FIELD_KEYS[field.id] || entry?.[0];
    if (!entry) return key ? { ...field, key } : field;
    const [, save, type, raw] = entry;
    return save ? { ...field, key, save, type, raw } : { ...field, key };
  }),
}));

// every saveable field: the form is built from this list (GpInvoiceDetails.jsx)
export const GP_WRITABLE = GP_SECTIONS.flatMap((section) => section.fields).filter((field) => field.save);
