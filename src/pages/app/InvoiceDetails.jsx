import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import { Save, Undo2, CheckCircle, AlertCircle, Plus } from 'lucide-react';
import { setAssignedUser } from '../../services/invoices.service';
import { apiClient } from '../../services/network.service';
import { AuthContext } from '../../context/AuthContext';
import { LanguageContext } from '../../context/LanguageContext';
import { useStatuses } from '../../services/statuses';
import InvoicePdfViewer from '../../components/InvoicePdfViewer';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import { AppField, AppReadOnly } from '../../components/AppFormField';
import CcppTab from '../../components/CcppTab';
import InvoiceAuditTab from '../../components/InvoiceAuditTab';
import {
  SjoFieldInputs, SjoFlagInputs, sjoFormFrom, emptySjoForm, missingSjoFields, useSjoOptions
} from '../../components/SjoInvoiceFields';
import { formatDate, formatDateTime } from '../../utils/dateTime';
import { usesNewDesign } from '../../utils/appHelper';
import GpInvoiceDetails from './GpInvoiceDetails';

const isSjoInvoice = (invoice) => String(invoice?.applicationCode || '').toUpperCase() === 'SJO';
const isGppInvoice = (invoice) => String(invoice?.applicationCode || '').toUpperCase() === 'GP';
const SJO_KEYS = Object.keys(emptySjoForm());

const lookupName = (ref) => (ref ? (ref.code && ref.code !== ref.name ? `${ref.name} (${ref.code})` : ref.name) : null);
const numberText = (n) => (n === null || n === undefined ? null : String(n));

/** ROSPBU Invoice Edit fields (invoice.rospbuFields), in the order of the ROSPBU Create Invoice page. */
const ROSPBU_FIELDS = [
  ['País', (f) => lookupName(f.country)],
  ['BU', (f) => lookupName(f.businessUnit)],
  ['ERP', (f) => lookupName(f.erpSystem)],
  ['Retención', (f) => f.retencion],
  ['Código Imputación', (f) => f.codigoImputacion],
  ['Nro AR', (f) => f.nroAr],
  ['Cantidad', (f) => numberText(f.cantidad)],
  ['Producto', (f) => f.producto],
  ['NP', (f) => f.np],
  ['Nº de remito', (f) => f.nroRemito],
  ['FILIAL', (f) => f.filial],
  ['Adicional Info', (f) => f.additionalInfo],
  ['Número de Documento', (f) => f.numeroDocumento],
  ['General Comment', (f) => f.generalComment],
  ['Total de la FC', (f) => numberText(f.totalFc)],
  ['Fecha de Fc', (f) => formatDate(f.invoiceDate, null)],
  ['Centro Emisor', (f) => f.centroEmisor],
  ['Fecha de Vencimiento', (f) => formatDate(f.dueDate, null)],
  ['Moneda de la Fc', (f) => f.currency],
  ['Nº de OC', (f) => f.poNumber],
  ['Instrumento de Pago', (f) => f.instrumentoPago],
  ['Timbrado', (f) => f.timbrado],
  ['BP Number', (f) => f.bpNumber],
  ['Número de Liquidación', (f) => f.numeroLiquidacion],
  ['Branch Plant', (f) => f.branchPlant],
  ['G_TIPO_OPER', (f) => f.tipoOperacion]
];

// SJO invoices also edit their SJO fields (country, BU, ERP, ID Fiscal, A.B., flags) in the same form
const toForm = (invoice) => ({
  originCityId: invoice.origin?.id ?? '',
  destinationCityId: invoice.destination?.id ?? '',
  processId: invoice.process?.id ?? '',
  claimNumber: invoice.claimNumber ?? '0.00',
  additionalInfo: invoice.additionalInfo ?? '',
  assignedUserId: invoice.assignedUser?.id ?? '',
  ...(isSjoInvoice(invoice) ? sjoFormFrom(invoice.sjoFields) : {})
});

// sfFields' date columns: date-only ones as MM/DD/YYYY, timestamps as MM/DD/YYYY hh:mm AM in the user's time zone.
const DATE_ONLY_SF_FIELDS = new Set(['caeExpirationDate', 'dueDateInvoice']);
const formatSfDate = (key, value) => {
  if (!value) return value;
  return DATE_ONLY_SF_FIELDS.has(key) ? formatDate(value) : formatDateTime(value);
};

/**
 * Legacy Salesforce "GP Invoice" fields (../shared/handoffs/database.md, 2026-11-02) — read-only
 * until a write path exists. Sourced from `invoice.sfFields` (camelCase of the DB's
 * `app.invoice_sf_fields` satellite table); NULL/missing until that row/route exists, which
 * ReadOnly already renders as '–'.
 */
const SF_FIELD_GROUPS = [
  {
    title: 'Identifiers & References',
    fields: [
      ['invoice1a2aCancel', '1° and 2° Invoice Number Cancel'],
      ['firstInvoiceNumberCancel', '1° Invoice Number Cancel'],
      ['secondInvoiceNumberCancel', '2° Invoice Number Cancel'],
      ['abNumber', 'A.B. Number'],
      ['accountingRegister', 'Accounting Register'],
      ['codeOfImputation', 'Code of Imputation'],
      ['codeOfImputationStr', 'Code of Imputation (Str)'],
      ['gpCodeOfImputation', 'GP Code of Imputation'],
      ['costCenter', 'Cost Center'],
      ['jdeNumber', 'JDE Number'],
      ['nroDeO6', 'Nro de O6'],
      ['poNumber', 'PO Number'],
      ['x1Number', 'X1 Number'],
      ['ownerLegacyId', 'Owner'],
      ['userLegacyId', 'User'],
      ['rosCuitLegacyId', 'CUIT (ROS CUIT Lookup)']
    ]
  },
  {
    title: 'Codes & Classification',
    fields: [
      ['adjustmentApproval', 'Aprobacion Ajuste'],
      ['branchPlant', 'Branch Plant'],
      ['center', 'Center'],
      ['codeType', 'Code Type'],
      ['drei', 'D.R.E.I.'],
      ['adjustmentDoc', 'Doc Ajuste'],
      ['installmentPayment', 'Inst Payment'],
      ['invoiceType', 'Invoice Type'],
      ['orderType', 'Order Type'],
      ['pendingReason', 'Pending Reason'],
      ['rejectReason', 'Reject Reason'],
      ['subProcess', 'Sub Process'],
      ['producto', 'Producto']
    ]
  },
  {
    title: 'Notes & Observations',
    fields: [
      ['area', 'Area'],
      ['cbsObservation', 'CBS Observation'],
      ['computationFormula', 'Computation Formula'],
      ['expenseType', 'Expense Type'],
      ['adminObservation', 'Admin Observation'],
      ['approvalObservation', 'Approval Observation'],
      ['attachmentNameBeforeChange', 'Attachment Name Before Change'],
      ['creditNoteComments', 'Credit Note Comments'],
      ['distributionType', 'Distribution Type'],
      ['notes', 'Notes'],
      ['observation', 'Observation'],
      ['rejectObservation', 'Reject Observation'],
      ['clientEmail', 'Client Email'],
      ['description', 'Description']
    ]
  },
  {
    title: 'Legacy Dates',
    fields: [
      ['adminApprovedDate', 'Admin Approved Date'],
      ['approvalDate', 'Approval Date'],
      ['caeExpirationDate', 'CAE Expiration Date'],
      ['processedDate', 'Processed Date'],
      ['rejectionDate', 'Rejection Date'],
      ['dueDateInvoice', 'Due Date Invoice']
    ]
  },
  {
    title: 'Legacy Amounts',
    fields: [
      ['caeNumber', 'CAE Number'],
      ['exchangeRate', 'Exchange Rate'],
      ['paymentTerm', 'Payment Term'],
      ['cantidad', 'Cantidad']
    ]
  },
  {
    title: 'Flags',
    boolean: true,
    fields: [
      ['isBoortmalInvoice', 'Boortmal Invoice'],
      ['buEmployeeApproverDone', 'BU Employee Approver Done'],
      ['isDistribution', 'Distribution'],
      ['isDownloadedInvoice', 'Downloaded Invoice'],
      ['hasPo', 'Have PO'],
      ['isHighPriority', 'High Priority'],
      ['isInvoicePaid', 'Invoice Paid'],
      ['needApproval', 'Need Approval'],
      ['poAttached', 'PO Attached'],
      ['vipControlDone', 'VIP Control Done']
    ]
  }
];

/**
 * Page 2 of every app: Invoice Details.
 *   Left  - "<role>" fieldset: [invoice number | process name] header, Super User fields,
 *           Save / Send to previous team
 *   Right - PDF viewer (thumbnails + toolbar), attachment switcher, open / email / upload
 */
const LegacyInvoiceDetails = () => {
  const { invoiceId } = useParams();
  const { appId } = useOutletContext() || {};
  const { user } = useContext(AuthContext);
  const { t } = useContext(LanguageContext);
  const statuses = useStatuses();

  const [invoice, setInvoice] = useState(null);
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [cities, setCities] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // { ok, message }
  const [confirmSendBack, setConfirmSendBack] = useState(false);
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'ccpp' | 'audit'
  const ccppTabRef = useRef(null);

  const showNotice = (ok, message) => {
    setNotice({ ok, message });
    setTimeout(() => setNotice(null), ok ? 3500 : 6000);
  };

  const applyInvoice = useCallback((data) => {
    setInvoice(data);
    setForm(toForm(data));
  }, []);

  const loadInvoice = useCallback(async () => {
    try {
      const response = await apiClient.get(`/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}`);
      applyInvoice(response.data);
      setSelectedAttachmentId((current) =>
        response.data.attachments.some((a) => a.id === current) ? current : response.data.attachments[0]?.id ?? null
      );
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load the invoice');
    }
  }, [appId, invoiceId, applyInvoice]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  // Dropdown sources: cities (origin / destination), processes, users who may own the invoice
  useEffect(() => {
    apiClient.get('/master-data/cities/options').then((r) => setCities(r.data)).catch(() => setCities([]));
    apiClient.get('/master-data/processes/options').then((r) => setProcesses(r.data)).catch(() => setProcesses([]));
  }, []);
  useEffect(() => {
    if (!appId) return;
    apiClient.get(`/apps/${appId}/users`).then((r) => setAssignees(r.data)).catch(() => setAssignees([]));
  }, [appId]);

  const sjo = isSjoInvoice(invoice);
  const isGpp = isGppInvoice(invoice);
  const sjoOptions = useSjoOptions(sjo);

  const changedKeys = useMemo(() => {
    if (!invoice || !form) return [];
    const original = toForm(invoice);
    return Object.keys(form).filter((key) => String(form[key] ?? '') !== String(original[key] ?? ''));
  }, [invoice, form]);
  const dirty = changedKeys.length > 0;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSave = async () => {
    // SJO fields are only sent when one of them changed, so older SJO invoices without them
    // can still save the other fields; once edited, the required ones must be complete.
    const sjoChanged = sjo && changedKeys.some((key) => SJO_KEYS.includes(key));
    if (sjoChanged) {
      const missing = missingSjoFields(form, t);
      if (missing.length > 0) {
        showNotice(false, `${t('requiredFieldsMissing', 'Fill in the required fields')}: ${missing.join(', ')}`);
        return;
      }
    }
    setSaving(true);
    try {
      const response = await apiClient.put(`/apps/${appId}/invoices/${encodeURIComponent(invoice.id)}/details`, {
        processId: form.processId || null,
        originCityId: form.originCityId || null,
        destinationCityId: form.destinationCityId || null,
        claimNumber: Number(form.claimNumber) || 0,
        additionalInfo: form.additionalInfo || null,
        ...(sjoChanged ? {
          sjoFields: {
            countryId: form.countryId,
            businessUnitId: form.businessUnitId,
            erpSystemId: form.erpSystemId,
            idFiscal: form.idFiscal,
            abNumber: form.abNumber || null,
            abName: form.abName || null,
            flowTurnDown: form.flowTurnDown,
            criticalVendor: form.criticalVendor,
            urgentInvoice: form.urgentInvoice
          }
        } : {})
      });
      applyInvoice(response.data.data);
      if ((form.assignedUserId || '') !== (invoice.assignedUser?.id ?? '')) {
        // own route; a refusal keeps the details just saved and shows the server message
        try {
          await setAssignedUser(appId, invoice.id, form.assignedUserId);
          await loadInvoice();
        } catch (assignErr) {
          showNotice(false, assignErr.response?.data?.message || t('assignFailed', 'Could not change the assigned user'));
          return;
        }
      }
      showNotice(true, response.data.message);
    } catch (err) {
      showNotice(false, err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleSendBack = async () => {
    const response = await apiClient.post(`/apps/${appId}/invoices/${encodeURIComponent(invoice.id)}/send-to-previous-team`);
    await loadInvoice();
    showNotice(true, response.data.message);
  };

  const handleUploaded = async (attachment) => {
    await loadInvoice();
    setSelectedAttachmentId(attachment.id);
    showNotice(true, `${attachment.fileName} ${t('uploaded', 'uploaded')}`);
  };

  // Assigned user may no longer be in the list (e.g. lost access): keep showing them
  const assigneeOptions = useMemo(() => {
    const list = [...assignees];
    if (invoice?.assignedUser && !list.some((u) => u.id === invoice.assignedUser.id)) list.unshift(invoice.assignedUser);
    return list;
  }, [assignees, invoice]);

  const processOptions = useMemo(() => {
    const list = [...processes];
    if (invoice?.process && !list.some((p) => p.id === invoice.process.id)) list.unshift(invoice.process);
    return list;
  }, [processes, invoice]);

  if (loadError) {
    return <div className="form-error">{loadError}</div>;
  }
  if (!invoice || !form) {
    return <div className="p-8 text-(--text-secondary)">{t('loadingInvoiceDetails', 'Loading invoice details...')}</div>;
  }

  const roleLabel = (user?.role || '').toLowerCase() === 'admin' ? t('roleAdmin', 'Admin') : t('roleUser', 'User');
  const statusLabel = statuses.find((s) => s.code === invoice.status)?.name || invoice.status;
  const cityLabel = (c) => c.name;
  const sfFields = invoice.sfFields || {};

  return (
    <div>
      <div className="tab-bar justify-between items-center">
        <div className="flex">
          <button
            type="button"
            className={`tab-link ${activeTab === 'details' ? 'active' : ''}`}
            onClick={() => setActiveTab('details')}
          >
            {t('details', 'Details')}
          </button>
          {/* CCPP rows exist for General Payments invoices only (gpp.invoice_ccpps) */}
          {isGpp && (
            <button
              type="button"
              className={`tab-link ${activeTab === 'ccpp' ? 'active' : ''}`}
              onClick={() => setActiveTab('ccpp')}
            >
              {t('ccpp', 'CCPP')}
            </button>
          )}
          <button
            type="button"
            className={`tab-link ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            {t('auditHistory', 'Audit History')}
          </button>
        </div>
        {activeTab === 'ccpp' && (
          <button type="button" className="btn btn-primary mb-[0.4rem]" onClick={() => ccppTabRef.current?.openAdd()}>
            <Plus size={15} /> {t('addCcppEntry', 'Add New Entry')}
          </button>
        )}
      </div>

      {notice && (
        <div className={`${notice.ok ? 'form-success' : 'form-error'} m-[0_0_0.9rem]`}>
          {notice.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {notice.message}
        </div>
      )}

      {activeTab === 'ccpp' && <CcppTab ref={ccppTabRef} appId={appId} invoiceId={invoice.id} />}

      {activeTab === 'audit' && <InvoiceAuditTab appId={appId} invoiceId={invoice.id} />}

      {activeTab === 'details' && (
      <div className="details-split">
        {/* Left: current user's role as the fieldset title */}
        <fieldset className="su-fieldset">
          <legend>{roleLabel}</legend>

          {sjo ? (
            <div className="su-header">
              <div>{invoice.id}</div>
            </div>
          ) : (
            <div className="su-header">
              <div title={invoice.id}>{invoice.invoiceNumber}</div>
              <div>{invoice.process?.name || t('noProcess', 'No process')}</div>
            </div>
          )}

          {/* SJO: only the SJO fields (Invoice ID, Assign To, flags, Country, BU, ERP, ID Fiscal, A.B. Number / Name) */}
          {sjo ? (
            <div className="su-body">
              <div className="su-grid">
                <AppField label={t('invoiceId', 'Invoice ID')}><AppReadOnly value={invoice.id} /></AppField>
                <AppField label={t('assignTo', 'Assign To')}>
                  <select className="input-field" value={form.assignedUserId} onChange={set('assignedUserId')}>
                    <option value="">--{t('none', 'None')}--</option>
                    {assigneeOptions.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </AppField>
              </div>
              <div className="py-0 px-5">
                <SjoFlagInputs form={form} onChange={setForm} />
              </div>
              <div className="su-grid">
                <SjoFieldInputs form={form} onChange={setForm} options={sjoOptions} current={invoice.sjoFields} />
              </div>
            </div>
          ) : (
          <div className="su-body">
            <div className="su-grid">
              <AppField label={t('origin', 'Origin')}>
                <select className="input-field" value={form.originCityId} onChange={set('originCityId')}>
                  <option value="">--{t('none', 'None')}--</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{cityLabel(c)}</option>)}
                </select>
              </AppField>
              <AppField label={t('destination', 'Destination')}>
                <select className="input-field" value={form.destinationCityId} onChange={set('destinationCityId')}>
                  <option value="">--{t('none', 'None')}--</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{cityLabel(c)}</option>)}
                </select>
              </AppField>

              <AppField label={t('status', 'Status')}><AppReadOnly value={statusLabel} /></AppField>
              <AppField label={t('stage', 'Stage')}><AppReadOnly value={invoice.stage?.name} /></AppField>

              <AppField label={t('claimNumber', 'Claim Number')}>
                <input type="number" min="0" step="0.01" className="input-field" value={form.claimNumber} onChange={set('claimNumber')} />
              </AppField>
              <AppField label={t('additionalInfo', 'Additional Info.')}>
                <textarea className="input-field resize-y" rows={3} maxLength={1000} value={form.additionalInfo} onChange={set('additionalInfo')} />
              </AppField>

              <AppField label={t('emailReceptionDate', 'Email Reception Date')}><AppReadOnly value={formatDateTime(invoice.emailReceptionDateTime, null)} /></AppField>
              <AppField label={t('changeProcess', 'Change Process')}>
                <select className="input-field" value={form.processId} onChange={set('processId')}>
                  <option value="">--{t('none', 'None')}--</option>
                  {processOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </AppField>

              <AppField label={t('filenetId', 'ID FileNet')}><AppReadOnly value={invoice.filenetId} /></AppField>
              <AppField label={t('assignedUser', 'Assigned User')}>
                <select className="input-field" value={form.assignedUserId} onChange={set('assignedUserId')}>
                  <option value="">--{t('none', 'None')}--</option>
                  {assigneeOptions.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </AppField>
            </div>

            <div className="su-section-title">{t('invoiceInformation', 'Invoice information')}</div>
            <div className="su-grid">
              <AppField label={t('vendorName', 'Vendor')}><AppReadOnly value={invoice.vendorLegalName} /></AppField>
              <AppField label={t('cuit', 'CUIT')}><AppReadOnly value={invoice.cuit} /></AppField>
              <AppField label={t('firstInvoice', '1a Invoice')}><AppReadOnly value={invoice.invoice1a} /></AppField>
              <AppField label={t('secondInvoice', '2a Invoice')}><AppReadOnly value={invoice.invoice2a} /></AppField>
              <AppField label={t('invoiceDate', 'Invoice Date')}><AppReadOnly value={formatDate(invoice.invoiceDate, null)} /></AppField>
              <AppField label={t('receptionDate', 'Reception Date')}><AppReadOnly value={formatDate(invoice.receptionDate, null)} /></AppField>
              <AppField label={t('countryStation', 'Country Station')}><AppReadOnly value={invoice.countryStation} /></AppField>
              <AppField label={t('invoiceSubtotalWithTax', 'Subtotal with Tax')}>
                <AppReadOnly value={invoice.invoiceSubtotalWithTax ? `$${invoice.invoiceSubtotalWithTax}` : null} />
              </AppField>
            </div>

            {/* ROSPBU Invoice Edit fields (entered on the ROSPBU Create Invoice page), read-only here */}
            {invoice.rospbuFields && (
              <>
                <div className="su-section-title">{t('rospbuInformation', 'ROSPBU Information')}</div>
                <div className="su-grid">
                  {ROSPBU_FIELDS.map(([label, value]) => (
                    <AppField key={label} label={label}><AppReadOnly value={value(invoice.rospbuFields)} /></AppField>
                  ))}
                </div>
              </>
            )}

            {/* Legacy Salesforce fields (105-field ask) — read-only until a write path exists */}
            {SF_FIELD_GROUPS.map((group) => (
              <React.Fragment key={group.title}>
                <div className="su-section-title">{group.title}</div>
                <div className="su-grid">
                  {group.fields.map(([key, label]) => (
                    <AppField key={key} label={label}>
                      <AppReadOnly
                        value={
                          group.boolean
                            ? (sfFields[key] ? 'Yes' : 'No')
                            : group.title === 'Legacy Dates'
                              ? formatSfDate(key, sfFields[key])
                              : sfFields[key]
                        }
                      />
                    </AppField>
                  ))}
                </div>
              </React.Fragment>
            ))}

            {/* Remaining 17 of the 105 fields — not in sfFields, sourced directly from the base
                invoice response (resolved 2026-11-02, see ../shared/handoffs/frontend.md) */}
            <div className="su-section-title">Invoice Numbers &amp; Totals</div>
            <div className="su-grid">
              <AppField label="1° Invoice Number"><AppReadOnly value={invoice.firstInvoiceNumber} /></AppField>
              <AppField label="2° Invoice Number"><AppReadOnly value={invoice.secondInvoiceNumber} /></AppField>
              <AppField label="GP Invoice Number"><AppReadOnly value={invoice.formattedInvoiceId} /></AppField>
              <AppField label="Invoice Id"><AppReadOnly value={invoice.id} /></AppField>
              <AppField label="Credit Note"><AppReadOnly value={invoice.creditNote ? 'Yes' : 'No'} /></AppField>
              <AppField label="Invoice Currency"><AppReadOnly value={invoice.currencyCode} /></AppField>
              <AppField label="Invoice Total">
                <AppReadOnly value={invoice.amount ? `$${invoice.amount}` : null} />
              </AppField>
            </div>

            <div className="su-section-title">Source Email Details</div>
            <div className="su-grid">
              <AppField label="ccAddress"><AppReadOnly value={invoice.sourceEmail?.cc?.join(', ')} /></AppField>
              <AppField label="EmailDescription"><AppReadOnly value={invoice.sourceEmail?.body} /></AppField>
              <AppField label="EmailSubject"><AppReadOnly value={invoice.sourceEmail?.subject} /></AppField>
              <AppField label="toEmailAddress"><AppReadOnly value={invoice.sourceEmail?.to?.join(', ')} /></AppField>
            </div>

            <div className="su-section-title">Ownership &amp; Audit</div>
            <div className="su-grid">
              <AppField label="Created By"><AppReadOnly value={invoice.createdBy?.name} /></AppField>
              <AppField label="CreatedBy Name"><AppReadOnly value={invoice.createdBy?.name} /></AppField>
              <AppField label="Last Modified By"><AppReadOnly value={invoice.updatedBy?.name} /></AppField>
              <AppField label="Last ModifiedBy Name"><AppReadOnly value={invoice.updatedBy?.name} /></AppField>
              <AppField label="Current Owner">
                <AppReadOnly value={invoice.assignedUser?.name || invoice.stage?.name} />
              </AppField>
              <AppField label="IsManual"><AppReadOnly value={invoice.isManual ? 'Yes' : 'No'} /></AppField>
            </div>

            <div className="su-section-title">Linked Records</div>
            <div className="su-grid">
              <AppField label="Attachment ID"><AppReadOnly value={invoice.attachments?.[0]?.id} /></AppField>
              <AppField label="is CCPP Linked">
                <AppReadOnly value={invoice.ccpps?.length > 0 ? 'Yes' : 'No'} />
              </AppField>
            </div>
          </div>
          )}

          <div className="su-footer">
            <button type="button" className="btn btn-outline" onClick={() => setForm(toForm(invoice))} disabled={!dirty || saving}>
              {t('reset', 'Reset')}
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={!dirty || saving}>
              <Save size={15} /> {saving ? t('saving', 'Saving...') : t('save', 'Save')}
            </button>
            <button type="button" className="btn btn-send-back" onClick={() => setConfirmSendBack(true)} disabled={!invoice.stage}>
              <Undo2 size={15} /> {t('sendToPreviousTeam', 'Send to previous team')}
            </button>
          </div>
        </fieldset>

        {/* Right: PDF viewer */}
        <InvoicePdfViewer
          invoice={invoice}
          attachments={invoice.attachments}
          selectedId={selectedAttachmentId}
          onSelect={setSelectedAttachmentId}
          onUploaded={handleUploaded}
        />
      </div>
      )}

      {confirmSendBack && (
        <AppConfirmDialog
          title={t('sendToPreviousTeam', 'Send to previous team')}
          message={t('confirmSendBack', 'Send {invoice} back from {team} to the previous team? The assigned user will be cleared.')
            .replace('{invoice}', invoice.invoiceNumber)
            .replace('{team}', invoice.stage?.name || '')}
          confirmLabel={t('sendToPreviousTeam', 'Send to previous team')}
          onConfirm={handleSendBack}
          onClose={() => setConfirmSendBack(false)}
        />
      )}
    </div>
  );
};

// Apps on the new Figma design (usesNewDesign: General Payments) get GpInvoiceDetails; SJO / ROSPBU keep this page until their frames arrive
const InvoiceDetails = () => {
  const { appId } = useOutletContext() || {};
  return usesNewDesign(appId) ? <GpInvoiceDetails /> : <LegacyInvoiceDetails />;
};

export default InvoiceDetails;
