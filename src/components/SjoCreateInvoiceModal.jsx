import React, { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { apiClient } from '../services/network.service';
import { setAssignedUser } from '../services/invoices.service';
import { todayLocal } from '../utils/dateTime';
import { fieldErrorsOf, saveErrorMessage } from '../utils/apiErrors';
import { useSjoOptions, SJO_FLAGS } from './SjoInvoiceFields';
import AppModal from './AppModal';
import AppButton from './AppButton';
import AppInputField from './AppInputField';
import AppDropdown from './AppDropdown';
import AppCheckboxCard from './AppCheckboxCard';
import AppFileUpload from './AppFileUpload';
import AppFileItem from './AppFileItem';

/*
 * "Create Invoice" modal of SJO: Figma "LATAM Invoice Workflow" > Create Invoice (node 418:108337).
 * 640px modal (compact footer, 8px radius): Invoice ID (locked) + Assign To, the three priority flags, Country* + BU*, ERP* + ID Fiscal*,
 * A.B. Number + A.B. Name, Upload Attachment with the chosen file as a row below it (node 442:134780).
 *
 *   <SjoCreateInvoiceModal appId="sjo" onClose={close} onCreated={(id) => { close(); reload(); toast(id); }} />
 *
 * onCreated(id)   called once the invoice exists; the caller closes the modal and reloads its list.
 *
 * Saving is up to three calls, because the create endpoint takes neither an assignee nor a file:
 *   1. POST /apps/{appId}/invoices                      a failure keeps the modal open, nothing typed is lost
 *   2. PUT  .../assignees/ASSIGNED_USER                 only when Assign To is chosen
 *   3. POST .../attachments?fileName=  (raw PDF)        only when a file is chosen; the API accepts PDF only, 20 MB at most
 * A failure in 2 or 3 does not undo the invoice: a warning toast says what is missing and onCreated is still called.
 * The Invoice ID is generated here (INV-<APP>-nnnn) and sent, as for General Payments.
 */

const MAX_PDF_BYTES = 20 * 1024 * 1024;

const newInvoiceId = (appId) => `INV-${String(appId).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

/** API error as one line. With field errors (this modal has no field-level display) the translated generic text plus the reasons per field. */
const apiErrorText = (err, t, fallback) => {
  const data = err.response?.data;
  if (!data) return fallback;
  const fields = Object.entries(fieldErrorsOf(err, t)).map(([k, v]) => `${k}: ${v}`);
  return [saveErrorMessage(err, t, fallback), ...(data.details?.formErrors || []), ...fields].join(' - ');
};

/** Configuration items (Country / BU / ERP) as dropdown options; the API takes their code or name. */
const codeOptions = (list) => list.map((item) => ({
  value: item.code || item.name,
  label: item.code && item.code !== item.name ? `${item.name} (${item.code})` : item.name,
}));

const SjoCreateInvoiceModal = ({ appId, onClose, onCreated }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const options = useSjoOptions(true);
  const [users, setUsers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(() => ({
    id: newInvoiceId(appId),
    assignedUserId: '',
    flowTurnDown: false,
    criticalVendor: false,
    urgentInvoice: false,
    country: '',
    businessUnit: '',
    erp: '',
    idFiscal: '',
    abNumber: '',
    abName: '',
  }));

  useEffect(() => {
    let alive = true;
    apiClient.get(`/apps/${appId}/users`)
      .then((res) => alive && setUsers(res.data || []))
      .catch(() => alive && toast.error(t('createInvoiceModal.usersFailed', 'Could not load the users')));
    apiClient.get('/lookups', { params: { app: 'sjo' } })
      .then((res) => alive && setVendors(res.data.vendors || []))
      .catch(() => alive && toast.error(t('createInvoiceModal.abNamesFailed', 'Could not load the A.B. names')));
    return () => { alive = false; };
  }, [appId, t, toast]);

  const setValue = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  // an optional dropdown offers "None" once something is chosen, so the choice can be taken back
  const optional = (value, list) => (value ? [{ value: '', label: t('none', 'None') }, ...list] : list);
  const userOptions = users.map((user) => ({ value: user.id, label: user.name }));
  const abNameOptions = [...new Set(vendors.map((vendor) => vendor.name))].map((name) => ({ value: name, label: name }));

  const ready = [form.country, form.businessUnit, form.erp, form.idFiscal].every((value) => value.trim() !== '');

  const pickFile = (picked) => {
    if (!/\.pdf$/i.test(picked.name)) {
      toast.error(t('onlyPdf', 'Only PDF files can be uploaded.'));
    } else if (picked.size > MAX_PDF_BYTES) {
      toast.error(t('createInvoiceModal.fileTooLarge', 'The file is larger than 20 MB'));
    } else {
      setFile(picked);
    }
  };

  const submit = async () => {
    const body = {
      id: form.id,
      receptionDate: todayLocal(),
      country: form.country,
      businessUnit: form.businessUnit,
      erp: form.erp,
      idFiscal: form.idFiscal.trim(),
    };
    SJO_FLAGS.forEach(([key]) => { body[key] = form[key]; });
    ['abNumber', 'abName'].forEach((key) => {
      const value = form[key].trim();
      if (value !== '') body[key] = value;
    });

    setSaving(true);
    let id;
    try {
      const res = await apiClient.post(`/apps/${appId}/invoices`, body);
      id = res.data?.data?.id || body.id;
    } catch (err) {
      toast.error(apiErrorText(err, t, t('createInvoiceFailed', 'Failed to create the invoice')));
      setSaving(false);
      return;
    }

    // the invoice exists from here on: a failure below is only reported, so a second click cannot create it twice
    if (form.assignedUserId) {
      try {
        await setAssignedUser(appId, id, form.assignedUserId);
      } catch (err) {
        const reason = err.response?.data?.message;
        const text = t('createInvoiceModal.assignFailed', 'The invoice was created but not assigned');
        toast.warning(reason ? `${text}: ${reason}` : text);
      }
    }
    if (file) {
      try {
        await apiClient.post(`/apps/${appId}/invoices/${encodeURIComponent(id)}/attachments`, file, {
          params: { fileName: file.name },
          headers: { 'Content-Type': 'application/pdf' },
          timeout: 120_000,
        });
      } catch (err) {
        const reason = err.response?.data?.message;
        const text = t('createInvoiceModal.uploadFailed', 'The invoice was created but the file was not uploaded');
        toast.warning(reason ? `${text}: ${reason}` : text);
      }
    }
    onCreated(id);
  };

  return (
    <AppModal
      title={t('createInvoice', 'Create Invoice')}
      width={640}
      density="compact"
      radius={8}
      onClose={saving ? undefined : onClose}
      footer={(
        <>
          {/* Figma draws these two xs buttons with 16px side padding (72 and 71px wide), the xs default is 12px */}
          <AppButton color="neutral" size="xs" className="px-4" disabled={saving} onClick={onClose}>{t('cancel', 'Cancel')}</AppButton>
          <AppButton size="xs" className="px-4" disabled={!ready || saving} onClick={submit}>
            {saving ? t('saving', 'Saving...') : t('createInvoiceModal.create', 'Create')}
          </AppButton>
        </>
      )}
    >
      <div className="grid grid-cols-2 gap-4 max-[480px]:grid-cols-1">
        <AppInputField label={t('invoiceId', 'Invoice ID')} value={form.id} readOnly />
        <AppDropdown
          label={t('assignTo', 'Assign To')}
          options={optional(form.assignedUserId, userOptions)}
          value={form.assignedUserId}
          onChange={(value) => setValue('assignedUserId', value)}
          disabled={saving}
        />

        <div className="col-span-full flex flex-col gap-2" role="group" aria-label={t('createInvoiceModal.flags', 'Invoice Priority Flags')}>
          <span className="text-xs font-medium text-(--field-label)">{t('createInvoiceModal.flags', 'Invoice Priority Flags')}</span>
          <div className="grid grid-cols-3 gap-2 max-[480px]:grid-cols-1">
            {SJO_FLAGS.map(([key, label]) => (
              <AppCheckboxCard
                key={key}
                label={t(key, label)}
                checked={form[key]}
                onChange={(checked) => setValue(key, checked)}
                disabled={saving}
              />
            ))}
          </div>
        </div>

        <AppDropdown
          label={`${t('country', 'Country')}*`}
          options={codeOptions(options.countries)}
          value={form.country}
          onChange={(value) => setValue('country', value)}
          disabled={saving}
        />
        <AppDropdown
          label={`${t('businessUnit', 'BU')}*`}
          options={codeOptions(options.businessUnits)}
          value={form.businessUnit}
          onChange={(value) => setValue('businessUnit', value)}
          disabled={saving}
        />
        <AppDropdown
          label={`${t('erp', 'ERP')}*`}
          options={codeOptions(options.erpSystems)}
          value={form.erp}
          onChange={(value) => setValue('erp', value)}
          disabled={saving}
        />
        <AppInputField
          label={`${t('idFiscal', 'ID Fiscal')}*`}
          value={form.idFiscal}
          onChange={(text) => setValue('idFiscal', text)}
          inputProps={{ maxLength: 30 }}
          disabled={saving}
        />
        <AppInputField
          label={t('abNumber', 'A.B. Number')}
          value={form.abNumber}
          onChange={(text) => setValue('abNumber', text)}
          inputProps={{ maxLength: 30 }}
          disabled={saving}
        />
        <AppDropdown
          label={t('abName', 'A.B. Name')}
          options={optional(form.abName, abNameOptions)}
          value={form.abName}
          onChange={(value) => setValue('abName', value)}
          searchable
          disabled={saving}
        />

        <div className="col-span-full flex flex-col gap-2">
          <span className="text-xs font-medium text-(--field-label)">{t('createInvoiceModal.attachment', 'Upload Attachment')}</span>
          <AppFileUpload
            size="sm"
            accept=".pdf,application/pdf"
            hint={t('createInvoiceModal.pdfOnly', 'Supports PDF files')}
            disabled={saving}
            onSelect={pickFile}
          />
        </div>

        {/* one file: choosing another one replaces it */}
        {file && <AppFileItem className="col-span-full" fileName={file.name} onRemove={() => setFile(null)} disabled={saving} />}
      </div>
    </AppModal>
  );
};

export default SjoCreateInvoiceModal;
