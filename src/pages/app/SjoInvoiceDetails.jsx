import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { setAssignedUser } from '../../services/invoices.service';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { useLoader } from '../../context/LoaderContext';
import { useToast } from '../../context/ToastContext';
import { useStatuses } from '../../services/statuses';
import AppTabbedCard from '../../components/AppTabbedCard';
import AppButton from '../../components/AppButton';
import AppDropdown from '../../components/AppDropdown';
import AppInputField from '../../components/AppInputField';
import AppReadOnlyField from '../../components/AppReadOnlyField';
import AppCheckboxCard from '../../components/AppCheckboxCard';
import AppEditableTable from '../../components/AppEditableTable';
import AppDocumentPreview from '../../components/AppDocumentPreview';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import SourceEmailPreview from '../../components/SourceEmailPreview';
import InvoiceAuditTab from '../../components/InvoiceAuditTab';
import { useSjoOptions } from '../../components/SjoInvoiceFields';
import { SJO_FIGMA_SECTIONS, SJO_WRITABLE } from './sjoInvoiceFields';
import { fieldErrorsOf, saveErrorMessage } from '../../utils/apiErrors';

/*
 * SJO Invoice Details: Figma "LATAM Invoice Workflow" > SJO > Invoice Details (frames 418:108771 and 437:131052).
 *   "Back to Invoice" + a tab card (Details, Audit History)
 *   Details: the scrolling form card (sjoInvoiceFields.js, SJO_FIGMA_SECTIONS) beside the Document Preview; under them the table
 *            of the record type (Direct Voucher coding rows or PO numbers); the Reset / Send to Previous Team / Save bar at the bottom.
 * What a user may do with each field comes from GET .../field-access (screen invoice_details): HIDDEN or not listed = not drawn,
 * EDITABLE / REQUIRED = a live control, anything else = read-only. An Admin gets every saveable field live.
 * Save sends the changed keys + expectedVersion (PUT .../details); the assigned user has its own route.
 * The two tables are disabled: the API has no place to store their rows yet (D-FE-031).
 */

// form value (always a string) of one saveable field, from the stored value
const toFormValue = (type, raw) => {
  if (raw === null || raw === undefined) return '';
  if (type === 'bool') return raw === true || raw === 'true' ? 'true' : 'false';
  if (type === 'date') return String(raw).slice(0, 10);
  return String(raw);
};

const toForm = (invoice) => Object.fromEntries(SJO_WRITABLE.map((field) => [field.id, toFormValue(field.type, field.raw(invoice))]));

// body value of a changed form value: '' = clear (null), booleans / numbers typed
const toBodyValue = (type, value) => {
  if (value === '' || value === null || value === undefined) return null;
  if (type === 'bool') return value === 'true';
  if (type === 'number') return Number(value);
  return value;
};

const NO_ACCESS = { admin: false, map: {}, failed: false };
const LOCKED_ROWS = [{ id: 'row-1' }];

const labelOf = (item) => (item.code && item.code !== item.name ? `${item.name} (${item.code})` : item.name);

// which table goes under the form, from the record type's name (the process options carry only id and name)
const tableOf = (processName) => {
  const name = String(processName || '').trim().toLowerCase();
  if (name === 'direct voucher') return 'voucher';
  if (name === 'po' || name === 'purchase order') return 'po';
  return null;
};

const SjoInvoiceDetails = () => {
  const { invoiceId } = useParams();
  const { appId } = useOutletContext() || {};
  const { t } = useContext(LanguageContext);
  const loader = useLoader();
  const toast = useToast();
  const statuses = useStatuses();
  const options = useSjoOptions();

  const [invoice, setInvoice] = useState(null);
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState(null); // server message, or true for the generic one
  const [processes, setProcesses] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [access, setAccess] = useState(NO_ACCESS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [conflict, setConflict] = useState(false);
  const [confirmSendBack, setConfirmSendBack] = useState(false);
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'audit'
  const [emailOpen, setEmailOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInput = useRef(null);

  const url = `/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}`;

  const applyInvoice = useCallback((data) => {
    setInvoice(data);
    setForm(toForm(data));
    setSelectedAttachmentId((current) => (data.attachments.some((a) => a.id === current) ? current : data.attachments[0]?.id ?? null));
  }, []);

  const loadAccess = useCallback(async () => {
    try {
      const response = await apiClient.get(`${url}/field-access`, { params: { screen: 'invoice_details' } });
      const map = {};
      (response.data.fields || []).forEach((entry) => { map[entry.fieldKey] = entry.access; });
      setAccess({ admin: !!response.data.admin, map, failed: false });
    } catch {
      setAccess({ ...NO_ACCESS, failed: true }); // no answer = everything read-only
    }
  }, [url]);

  // first load of the page (page loader + inline error)
  useEffect(() => {
    if (!appId) return undefined;
    let active = true;
    const loaderId = loader.show();
    setLoadError(null);
    apiClient.get(url)
      .then(async (response) => { await loadAccess(); if (active) applyInvoice(response.data); })
      .catch((err) => { if (active) setLoadError(err.response?.data?.message || true); })
      .finally(() => loader.hide(loaderId));
    return () => {
      active = false;
      loader.hide(loaderId);
    };
  }, [appId, url, applyInvoice, loader, loadAccess]);

  // dropdown sources: the app's record types and the users who may own the invoice
  useEffect(() => {
    if (!appId) return;
    apiClient.get(`/apps/${appId}/processes/options`).then((r) => setProcesses(r.data)).catch(() => setProcesses([]));
    apiClient.get(`/apps/${appId}/users`).then((r) => setAssignees(r.data)).catch(() => setAssignees([]));
  }, [appId]);

  const dirty = useMemo(() => {
    if (!invoice || !form) return false;
    const original = toForm(invoice);
    return Object.keys(form).some((key) => String(form[key] ?? '') !== String(original[key] ?? ''));
  }, [invoice, form]);

  const setField = (key) => (value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
  };

  const reload = async () => {
    const response = await apiClient.get(url);
    applyInvoice(response.data);
    setFieldErrors({});
    setConflict(false);
    await loadAccess();
  };

  // hidden | view | edit | required for one field (a field without a rule key has no data: read-only)
  const modeOf = (field) => {
    if (!field.key) return 'view';
    const writable = field.save || field.assign;
    if (access.failed) return 'view';
    if (access.admin) return writable ? 'edit' : 'view';
    const rule = access.map[field.key];
    if (rule === 'HIDDEN' || rule === undefined) return 'hidden';
    if (!writable) return 'view';
    if (rule === 'EDITABLE') return 'edit';
    if (rule === 'REQUIRED') return 'required';
    return 'view';
  };

  const handleSave = async () => {
    setSaving(true);
    setFieldErrors({});
    const loaderId = loader.show(t('saving', 'Saving...'));
    try {
      const original = toForm(invoice);
      const body = {};
      SJO_WRITABLE.forEach((field) => {
        if (field.assign) return; // own route below
        if (String(form[field.id] ?? '') !== String(original[field.id] ?? '')) body[field.id] = toBodyValue(field.type, form[field.id]);
      });
      let message = null;
      if (Object.keys(body).length > 0) {
        const response = await apiClient.put(`${url}/details`, { ...body, expectedVersion: invoice.rowVersion });
        applyInvoice(response.data.data);
        message = response.data.message;
      }
      if ((form.assignedUserId || '') !== (invoice.assignedUser?.id ?? '')) {
        // own route; a refusal keeps the details just saved and shows the server message
        try {
          await setAssignedUser(appId, invoiceId, form.assignedUserId);
          await reload();
          message = message || t('sjoDetails.saved', 'Invoice details saved');
        } catch (assignErr) {
          await loadAccess();
          toast.error(assignErr.response?.data?.message || t('assignFailed', 'Could not change the assigned user'));
          return;
        }
      }
      await loadAccess();
      if (message) toast.success(message);
    } catch (err) {
      if (err.response?.status === 409) {
        setConflict(true);
        toast.error(err.response?.data?.message || t('sjoDetails.changedByOther', 'This invoice was changed by someone else. Reload it and try again.'));
      } else {
        setFieldErrors(fieldErrorsOf(err, t));
        toast.error(saveErrorMessage(err, t, t('sjoDetails.saveFailed', 'Failed to save')));
      }
    } finally {
      loader.hide(loaderId);
      setSaving(false);
    }
  };

  const handleSendBack = async () => {
    const response = await apiClient.post(`${url}/send-to-previous-team`);
    await reload();
    toast.success(response.data.message);
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError(t('onlyPdf', 'Only PDF files can be uploaded.'));
      return;
    }
    setUploading(true);
    setUploadError('');
    const loaderId = loader.show();
    try {
      const response = await apiClient.post(`${url}/attachments`, file, {
        params: { fileName: file.name },
        headers: { 'Content-Type': 'application/pdf' },
        timeout: 120000,
      });
      await reload();
      setSelectedAttachmentId(response.data.data.id);
      toast.success(`${response.data.data.fileName} ${t('uploaded', 'uploaded')}`);
    } catch (err) {
      setUploadError(err.response?.data?.message || t('uploadFailed', 'Upload failed'));
    } finally {
      loader.hide(loaderId);
      setUploading(false);
    }
  };

  const backLink = (
    <Link
      to={`/app/${appId}/invoices`}
      className="inline-flex w-fit items-center gap-1.5 rounded-[4px] text-[18px] leading-[normal] font-semibold text-(--pageheader-title) hover:text-(--btn-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--field-focus)"
    >
      <ArrowLeft size={24} aria-hidden="true" />
      {t('sjoDetails.backToInvoice', 'Back to Invoice')}
    </Link>
  );

  if (loadError) {
    return (
      <div className="flex flex-col gap-5">
        {backLink}
        <div className="form-error" role="alert">
          {typeof loadError === 'string' ? loadError : t('sjoDetails.loadFailed', 'Failed to load the invoice.')}
        </div>
      </div>
    );
  }
  // the page loader covers the first load
  if (!invoice || !form) return null;

  const statusLabel = statuses.find((s) => s.code === invoice.status)?.name || invoice.status;
  const sourceEmail = invoice.sourceEmail;
  const onDetails = activeTab === 'details';

  // the lists behind the dropdown types, and the stored value of each, so an inactive or unlisted one still shows
  const lists = { country: options.countries, bu: options.businessUnits, erp: options.erpSystems, process: processes, user: assignees };
  const currentOf = (field) => {
    if (field.assign) return invoice.assignedUser;
    if (field.type === 'country') return invoice.sjoFields?.country;
    if (field.type === 'bu') return invoice.sjoFields?.businessUnit;
    if (field.type === 'erp') return invoice.sjoFields?.erpSystem;
    if (field.type === 'process') return invoice.process;
    return { buUserId: invoice.sjoDetails?.buUser, codingUserId: invoice.sjoDetails?.codingUser }[field.id];
  };
  const optionsOf = (field) => {
    const current = currentOf(field);
    const list = [...lists[field.assign ? 'user' : field.type]];
    if (current && !list.some((item) => item.id === current.id)) list.unshift(current);
    return [{ value: '', label: t('none', 'None') }, ...list.map((item) => ({ value: item.id, label: labelOf(item) }))];
  };

  const fieldLabel = (field) => t(`sjoDetails.fields.${field.id}`, field.label);

  const renderFlag = (field) => {
    const mode = modeOf(field);
    return (
      <AppCheckboxCard
        key={field.id}
        label={mode === 'required' ? `${fieldLabel(field)} *` : fieldLabel(field)}
        checked={mode === 'view' ? !!field.raw(invoice) : form[field.id] === 'true'}
        onChange={(checked) => setField(field.id)(checked ? 'true' : 'false')}
        disabled={mode === 'view'}
      />
    );
  };

  const renderField = (field) => {
    const mode = modeOf(field);
    const className = field.full ? 'col-span-full' : undefined;
    if (mode === 'view') {
      return <AppReadOnlyField key={field.id} className={className} label={fieldLabel(field)} value={field.value(invoice, { t, statusLabel })} />;
    }
    const label = mode === 'required' ? `${fieldLabel(field)} *` : fieldLabel(field);
    const errorText = fieldErrors[field.id];
    const common = { className, label, error: !!errorText, helperText: errorText || undefined };
    if (field.assign || lists[field.type]) {
      return <AppDropdown key={field.id} {...common} options={optionsOf(field)} value={form[field.id]} onChange={setField(field.id)} />;
    }
    if (field.type === 'number') {
      return <AppInputField key={field.id} {...common} type="number" placeholder="" value={form[field.id]} onChange={setField(field.id)} inputProps={{ min: 0, step: '0.01' }} />;
    }
    if (field.type === 'date') {
      return <AppInputField key={field.id} {...common} type="date" placeholder="" value={form[field.id]} onChange={setField(field.id)} />;
    }
    return <AppInputField key={field.id} {...common} placeholder="" value={form[field.id]} onChange={setField(field.id)} inputProps={{ maxLength: 1000 }} />;
  };

  // HIDDEN fields are not drawn (the rows re-flow); a section with nothing left loses its title too
  const visibleSections = SJO_FIGMA_SECTIONS
    .map((section) => ({ ...section, fields: section.fields.filter((field) => modeOf(field) !== 'hidden') }))
    .filter((section) => section.fields.some((field) => field.key));

  const renderSectionFields = (fields) => {
    const flags = fields.filter((field) => field.flag);
    return fields.map((field) => {
      if (!field.flag) return renderField(field);
      if (field !== flags[0]) return null;
      return (
        <div key="flags" role="group" aria-labelledby="sjo-flags" className="col-span-full flex flex-col gap-2">
          <span id="sjo-flags" className="text-[12px] leading-[normal] font-medium text-(--field-label)">{t('sjoDetails.flags', 'Invoice Priority Flags')}</span>
          <div className="grid grid-cols-3 gap-2 max-[480px]:grid-cols-1">{flags.map(renderFlag)}</div>
        </div>
      );
    });
  };

  // the table under the form follows the record type chosen in the form
  const processId = form.processId;
  const processName = processes.find((p) => p.id === processId)?.name ?? (invoice.process?.id === processId ? invoice.process?.name : '');
  const table = tableOf(processName);
  const tableNotice = t('sjoDetails.tableUnavailable', 'Not available yet: these rows cannot be saved.');

  const tabs = [
    { id: 'details', label: t('details', 'Details') },
    { id: 'audit', label: t('auditHistory', 'Audit History') },
  ];

  return (
    <div className="flex flex-col gap-5">
      {backLink}

      <AppTabbedCard
        aria-label={t('sjoDetails.tabsLabel', 'Invoice sections')}
        items={tabs}
        value={activeTab}
        onChange={setActiveTab}
        className={onDetails ? 'flex flex-col h-[calc(100vh-158px)] min-h-[560px] max-[1100px]:h-auto' : undefined}
        bodyClassName={onDetails ? 'p-0 flex-1 min-h-0 max-[1100px]:flex-none' : undefined}
      >
        {activeTab === 'audit' && <InvoiceAuditTab appId={appId} invoiceId={invoiceId} />}

        {onDetails && (
          <div className="flex h-full min-h-0 flex-col max-[1100px]:h-auto">
            {/* everything above the action bar scrolls: the two cards fill the view, the table follows */}
            <div className="gp-form-scroll min-h-0 flex-1 overflow-y-auto p-5 max-[1100px]:flex-none max-[1100px]:overflow-visible">
              <div className="grid h-full min-h-[480px] grid-cols-[minmax(0,590fr)_minmax(0,540fr)] grid-rows-[minmax(0,1fr)] gap-5 max-[1100px]:h-auto max-[1100px]:grid-cols-1 max-[1100px]:grid-rows-none">
                <div className="min-h-0 overflow-hidden rounded-[12px] border border-(--card-border) bg-white max-[1100px]:h-[560px]">
                  <div className="gp-form-scroll h-full overflow-y-auto py-[15px] pr-2.5 pl-[15px]">
                    {conflict && (
                      <div className="form-error mb-4 flex items-center justify-between gap-3" role="alert">
                        <span>{t('sjoDetails.changedByOther', 'This invoice was changed by someone else. Reload it and try again.')}</span>
                        <AppButton variant="secondary" size="xs" onClick={reload}>{t('sjoDetails.reload', 'Reload')}</AppButton>
                      </div>
                    )}
                    {access.failed && <div className="form-error mb-4" role="alert">{t('sjoDetails.accessFailed', 'Field permissions could not be loaded: all fields are read-only.')}</div>}
                    {visibleSections.map((section, index) => (
                      <section
                        key={section.id}
                        aria-labelledby={`sjo-section-${section.id}`}
                        className={index > 0 ? 'mt-5 border-t border-(--card-border) pt-5' : undefined}
                      >
                        <h2 id={`sjo-section-${section.id}`} className="mb-4 text-[16px] leading-[normal] font-semibold text-(--pageheader-title)">
                          {t(`sjoDetails.sections.${section.id}`, section.title)}
                        </h2>
                        <div className="grid grid-cols-2 gap-4 max-[480px]:grid-cols-1">{renderSectionFields(section.fields)}</div>
                      </section>
                    ))}
                  </div>
                </div>

                <div className="min-h-0 max-[1100px]:h-[720px]">
                  <AppDocumentPreview
                    className="h-full"
                    files={invoice.attachments}
                    selectedId={selectedAttachmentId}
                    onSelect={setSelectedAttachmentId}
                    onAddAttachment={() => fileInput.current?.click()}
                    uploading={uploading}
                    onEmail={() => setEmailOpen(true)}
                    emailDisabled={!sourceEmail}
                    attachmentCount={sourceEmail ? sourceEmail.attachments.length : undefined}
                    onAttachments={sourceEmail ? () => setEmailOpen(true) : undefined}
                    error={uploadError}
                  />
                  <input ref={fileInput} type="file" accept="application/pdf,.pdf" hidden onChange={handleUpload} />
                </div>
              </div>

              {table === 'voucher' && (
                <AppEditableTable
                  className="mt-6"
                  title={t('sjoDetails.voucher.title', 'Direct Voucher Manual Input')}
                  columns={[
                    { key: 'glAccount', label: t('sjoDetails.voucher.glAccount', 'GL Account'), width: 100 },
                    { key: 'costCenter', label: t('sjoDetails.voucher.costCenter', 'Cost Center'), width: 110 },
                    { key: 'profitCenter', label: t('sjoDetails.voucher.profitCenter', 'Profit Center'), width: 130 },
                    { key: 'amount', label: t('sjoDetails.voucher.amount', 'Amount'), width: 130 },
                    { key: 'description', label: t('sjoDetails.voucher.description', 'Description'), width: 150 },
                    { key: 'workOrder', label: t('sjoDetails.voucher.workOrder', 'Work Order#'), width: 130 },
                  ]}
                  rows={LOCKED_ROWS}
                  completeLabel={t('sjoDetails.voucher.complete', 'Coding Complete')}
                  notice={tableNotice}
                  disabled
                />
              )}
              {table === 'po' && (
                <AppEditableTable
                  className="mt-6"
                  title={t('sjoDetails.po.title', 'Purchase Order')}
                  columns={[{ key: 'poNumber', label: t('sjoDetails.po.number', 'PO Number'), width: 240 }]}
                  rows={LOCKED_ROWS}
                  addLabel={t('sjoDetails.po.add', 'Add PO')}
                  deleteLabel={t('sjoDetails.po.delete', 'Delete PO')}
                  completeLabel={t('sjoDetails.po.complete', 'PO Complete')}
                  notice={tableNotice}
                  disabled
                />
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-4 bg-white px-5 py-2 shadow-[0_-1px_2px_rgba(0,0,0,0.16)]">
              <AppButton variant="secondary" color="neutral" size="sm" onClick={() => setForm(toForm(invoice))} disabled={!dirty || saving}>
                {t('reset', 'Reset')}
              </AppButton>
              <AppButton variant="secondary" size="sm" onClick={() => setConfirmSendBack(true)} disabled={!invoice.stage || saving}>
                {t('sjoDetails.sendToPreviousTeam', 'Send to Previous Team')}
              </AppButton>
              <AppButton size="sm" onClick={handleSave} disabled={!dirty || saving}>
                {t('save', 'Save')}
              </AppButton>
            </div>
          </div>
        )}
      </AppTabbedCard>

      {emailOpen && sourceEmail && (
        <SourceEmailPreview
          email={sourceEmail}
          onClose={() => setEmailOpen(false)}
          onSelectAttachment={(id) => {
            setSelectedAttachmentId(id);
            setEmailOpen(false);
          }}
        />
      )}

      {confirmSendBack && (
        <AppConfirmDialog
          title={t('sjoDetails.sendToPreviousTeam', 'Send to Previous Team')}
          message={t('confirmSendBack', { invoice: invoice.id, team: invoice.stage?.name || '' })}
          confirmLabel={t('sjoDetails.sendToPreviousTeam', 'Send to Previous Team')}
          onConfirm={handleSendBack}
          onClose={() => setConfirmSendBack(false)}
        />
      )}
    </div>
  );
};

export default SjoInvoiceDetails;
