import React, { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { apiClient } from '../services/network.service';
import { useStatuses } from '../services/statuses';
import { todayLocal } from '../utils/dateTime';
import AppModal from './AppModal';
import AppButton from './AppButton';
import AppInputField from './AppInputField';
import AppDropdown from './AppDropdown';
import chevronIcon from '../assets/icons/table/dropdown-chevron.svg';

/*
 * "Create Invoice" modal of General Payments: Figma "LATAM Invoice Workflow" > Create Invoice (node 82:12936).
 * 640px modal (compact footer, 8px radius), 4 rows of 2 fields: Invoice ID (locked), Vendor Name, CUIT, Country Station,
 * 1a Invoice, 2a Invoice, Amount, Status. It posts the invoice itself (POST /apps/{appId}/invoices).
 *
 *   <CreateInvoiceModal appId="GP" onClose={close} onCreated={(id) => { reload(); toast(id); }} />
 *
 * onCreated(id)   called after the API created the invoice; the caller closes the modal and reloads its list.
 * A failure is shown with an error toast and the modal stays open, so nothing typed is lost.
 *
 * Vendors and country stations come from GET /lookups (the real lists); choosing a vendor fills its CUIT, which can still be edited.
 * The Invoice ID is generated here (INV-<APP>-nnnn) and sent, as the old modal did; the box is locked as drawn in Figma.
 * Required by the API: vendor, CUIT and amount. An empty Status is left out (the API then uses Pending); empty optional fields are left out.
 * The reception date is today; the old modal's fixed "10:00 AM" email reception time is not sent (not in Figma).
 */

const newInvoiceId = (appId) => `INV-${String(appId).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

/** API error as one line: message plus field errors (zod flattenError details). */
const apiErrorText = (err, fallback) => {
  const data = err.response?.data;
  if (!data) return fallback;
  const fields = Object.entries(data.details?.fieldErrors || {}).map(([k, v]) => `${k}: ${[].concat(v).join(', ')}`);
  return [data.message || fallback, ...(data.details?.formErrors || []), ...fields].join(' - ');
};

const ChevronMark = () => <img src={chevronIcon} alt="" aria-hidden="true" width={12} height={12} />;

const CreateInvoiceModal = ({ appId, onClose, onCreated }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const statuses = useStatuses(appId);
  const [lookups, setLookups] = useState({ vendors: [], stations: [] });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => ({
    id: newInvoiceId(appId), vendorName: '', cuit: '', countryStation: '', invoice1a: '', invoice2a: '', amount: '', status: '',
  }));

  useEffect(() => {
    let alive = true;
    apiClient.get('/lookups', { params: { appId } })
      .then((res) => alive && setLookups({ vendors: res.data.vendors || [], stations: res.data.stations || [] }))
      .catch(() => alive && toast.error(t('createInvoiceModal.lookupsFailed', 'Could not load the vendors and stations')));
    return () => { alive = false; };
    // loaded once when the modal opens; a language switch does not need a reload
  }, []);

  const setValue = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const pickVendor = (name) => {
    const vendor = lookups.vendors.find((v) => v.name === name);
    setForm((current) => ({ ...current, vendorName: name, cuit: vendor?.cuit || current.cuit }));
  };

  const statusLabel = (status) => t(`status${status.code}`, status.name || status.code);
  const ready = form.vendorName !== '' && form.cuit.trim() !== '' && form.amount.trim() !== '';

  const submit = async () => {
    const body = { id: form.id, vendorName: form.vendorName, cuit: form.cuit.trim(), amount: form.amount.trim(), receptionDate: todayLocal() };
    ['countryStation', 'invoice1a', 'invoice2a', 'status'].forEach((key) => {
      const value = String(form[key]).trim();
      if (value !== '') body[key] = value;
    });
    setSaving(true);
    try {
      const res = await apiClient.post(`/apps/${appId}/invoices`, body);
      onCreated(res.data?.data?.id || body.id);
    } catch (err) {
      toast.error(apiErrorText(err, t('createInvoiceFailed', 'Failed to create the invoice')));
      setSaving(false);
    }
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
        <AppInputField label={t('invoiceId', 'Invoice ID')} value={form.id} readOnly endAdornment={<ChevronMark />} />
        <AppDropdown
          label={t('vendorName', 'Vendor Name')}
          options={lookups.vendors.map((v) => ({ value: v.name, label: v.name }))}
          value={form.vendorName}
          onChange={pickVendor}
          disabled={saving}
        />
        <AppInputField label={t('cuit', 'CUIT')} value={form.cuit} onChange={(text) => setValue('cuit', text)} disabled={saving} />
        <AppDropdown
          label={t('countryStation', 'Country Station')}
          options={lookups.stations.map((s) => ({ value: s, label: s }))}
          value={form.countryStation}
          onChange={(value) => setValue('countryStation', value)}
          disabled={saving}
        />
        <AppInputField label={t('firstInvoice', '1a Invoice')} value={form.invoice1a} onChange={(text) => setValue('invoice1a', text)} disabled={saving} />
        <AppInputField label={t('secondInvoice', '2a Invoice')} value={form.invoice2a} onChange={(text) => setValue('invoice2a', text)} disabled={saving} />
        <AppInputField
          label={t('amount', 'Amount ($)')}
          type="number"
          inputProps={{ min: 0, step: '0.01' }}
          value={form.amount}
          onChange={(text) => setValue('amount', text)}
          disabled={saving}
        />
        <AppDropdown
          label={t('status', 'Status')}
          options={statuses.map((s) => ({ value: s.code, label: statusLabel(s) }))}
          value={form.status}
          onChange={(value) => setValue('status', value)}
          disabled={saving}
        />
      </div>
    </AppModal>
  );
};

export default CreateInvoiceModal;
