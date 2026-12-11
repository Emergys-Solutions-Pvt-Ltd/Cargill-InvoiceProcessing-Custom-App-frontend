import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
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
import AppDocumentPreview from '../../components/AppDocumentPreview';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import SourceEmailPreview from '../../components/SourceEmailPreview';
import CcppTab from '../../components/CcppTab';
import InvoiceAuditTab from '../../components/InvoiceAuditTab';
import { GP_SECTIONS } from './gpInvoiceFields';

/*
 * General Payments Invoice Details: Figma "LATAM Invoice Workflow" > Invoice Details (nodes 49:11793 / 49:11795), reached from the
 * invoice list. InvoiceDetails.jsx hands the GP route to this page (usesNewDesign) and keeps the old page for SJO / ROSPBU.
 *   "Back to Invoice" + a tab card (Details, CCPP, Audit History)
 *   Details: left the scrolling form (gpInvoiceFields.js, 11 sections) with the Reset / Send to Previous Team / Save bar under it,
 *            right the Document Preview (AppDocumentPreview: PDF file list, add attachment, source email, download, expand)
 * Only the six fields the API can save are editable (origin, destination, claim number, additional info, change process, assigned
 * user: PUT .../details); everything else is read-only (AppReadOnlyField), as in the old page.
 */

const toForm = (invoice) => ({
  originCityId: invoice.origin?.id ?? '',
  destinationCityId: invoice.destination?.id ?? '',
  processId: invoice.process?.id ?? '',
  claimNumber: invoice.claimNumber ?? '0.00',
  additionalInfo: invoice.additionalInfo ?? '',
  assignedUserId: invoice.assignedUser?.id ?? '',
});

// dropdown options: "None" first (the API accepts null), and the current value even when it is no longer in the list
const buildOptions = (list, current, none) => {
  const options = [{ value: '', label: none }, ...list.map((item) => ({ value: item.id, label: item.name }))];
  if (current && !options.some((option) => option.value === current.id)) options.splice(1, 0, { value: current.id, label: current.name });
  return options;
};

const GpInvoiceDetails = () => {
  const { invoiceId } = useParams();
  const { appId } = useOutletContext() || {};
  const { t } = useContext(LanguageContext);
  const loader = useLoader();
  const toast = useToast();
  const statuses = useStatuses();

  const [invoice, setInvoice] = useState(null);
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState(null); // server message, or true for the generic one
  const [cities, setCities] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [selectedAttachmentId, setSelectedAttachmentId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmSendBack, setConfirmSendBack] = useState(false);
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'ccpp' | 'audit'
  const [emailOpen, setEmailOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const ccppTabRef = useRef(null);
  const fileInput = useRef(null);

  const applyInvoice = useCallback((data) => {
    setInvoice(data);
    setForm(toForm(data));
    setSelectedAttachmentId((current) => (data.attachments.some((a) => a.id === current) ? current : data.attachments[0]?.id ?? null));
  }, []);

  // first load of the page (page loader + inline error)
  useEffect(() => {
    if (!appId) return undefined;
    let active = true;
    const loaderId = loader.show();
    setLoadError(null);
    apiClient.get(`/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}`)
      .then((response) => { if (active) applyInvoice(response.data); })
      .catch((err) => { if (active) setLoadError(err.response?.data?.message || true); })
      .finally(() => loader.hide(loaderId));
    return () => {
      active = false;
      loader.hide(loaderId);
    };
  }, [appId, invoiceId, applyInvoice, loader]);

  // dropdown sources: cities (origin / destination), processes, users who may own the invoice
  useEffect(() => {
    apiClient.get('/master-data/cities/options').then((r) => setCities(r.data)).catch(() => setCities([]));
    apiClient.get('/master-data/processes/options').then((r) => setProcesses(r.data)).catch(() => setProcesses([]));
  }, []);
  useEffect(() => {
    if (!appId) return;
    apiClient.get(`/apps/${appId}/users`).then((r) => setAssignees(r.data)).catch(() => setAssignees([]));
  }, [appId]);

  const dirty = useMemo(() => {
    if (!invoice || !form) return false;
    const original = toForm(invoice);
    return Object.keys(form).some((key) => String(form[key] ?? '') !== String(original[key] ?? ''));
  }, [invoice, form]);

  const none = t('none', 'None');
  const originOptions = useMemo(() => buildOptions(cities, invoice?.origin, none), [cities, invoice, none]);
  const destinationOptions = useMemo(() => buildOptions(cities, invoice?.destination, none), [cities, invoice, none]);
  const processOptions = useMemo(() => buildOptions(processes, invoice?.process, none), [processes, invoice, none]);
  const assigneeOptions = useMemo(() => buildOptions(assignees, invoice?.assignedUser, none), [assignees, invoice, none]);

  const setField = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  const reload = async () => {
    const response = await apiClient.get(`/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}`);
    applyInvoice(response.data);
  };

  const handleSave = async () => {
    setSaving(true);
    const loaderId = loader.show(t('saving', 'Saving...'));
    try {
      const response = await apiClient.put(`/apps/${appId}/invoices/${encodeURIComponent(invoice.id)}/details`, {
        processId: form.processId || null,
        originCityId: form.originCityId || null,
        destinationCityId: form.destinationCityId || null,
        claimNumber: Number(form.claimNumber) || 0,
        additionalInfo: form.additionalInfo || null,
      });
      applyInvoice(response.data.data);
      if ((form.assignedUserId || '') !== (invoice.assignedUser?.id ?? '')) {
        // own route; a refusal keeps the details just saved and shows the server message
        try {
          await setAssignedUser(appId, invoice.id, form.assignedUserId);
          await reload();
        } catch (assignErr) {
          toast.error(assignErr.response?.data?.message || t('assignFailed', 'Could not change the assigned user'));
          return;
        }
      }
      toast.success(response.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || t('gpDetails.saveFailed', 'Failed to save'));
    } finally {
      loader.hide(loaderId);
      setSaving(false);
    }
  };

  const handleSendBack = async () => {
    const response = await apiClient.post(`/apps/${appId}/invoices/${encodeURIComponent(invoice.id)}/send-to-previous-team`);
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
      const response = await apiClient.post(`/apps/${appId}/invoices/${encodeURIComponent(invoice.id)}/attachments`, file, {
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
      {t('gpDetails.backToInvoice', 'Back to Invoice')}
    </Link>
  );

  if (loadError) {
    return (
      <div className="flex flex-col gap-5">
        {backLink}
        <div className="form-error" role="alert">
          {typeof loadError === 'string' ? loadError : t('gpDetails.loadFailed', 'Failed to load the invoice.')}
        </div>
      </div>
    );
  }
  // the page loader covers the first load
  if (!invoice || !form) return null;

  const statusLabel = statuses.find((s) => s.code === invoice.status)?.name || invoice.status;
  const context = { t, invoice, sf: invoice.sfFields || {}, statusLabel };
  const sourceEmail = invoice.sourceEmail;
  const onDetails = activeTab === 'details';

  const tabs = [
    { id: 'details', label: t('details', 'Details') },
    { id: 'ccpp', label: t('gpDetails.tabCcpp', 'CCPP') },
    { id: 'audit', label: t('auditHistory', 'Audit History') },
  ];

  const renderField = (field, spanFull) => {
    const label = t(`gpDetails.fields.${field.id}`, field.label);
    const className = spanFull ? 'col-span-2 max-[480px]:col-span-1' : undefined;
    switch (field.edit) {
      case 'originCityId':
        return <AppDropdown key={field.id} className={className} label={label} options={originOptions} value={form.originCityId} onChange={setField('originCityId')} />;
      case 'destinationCityId':
        return <AppDropdown key={field.id} className={className} label={label} options={destinationOptions} value={form.destinationCityId} onChange={setField('destinationCityId')} />;
      case 'processId':
        return <AppDropdown key={field.id} className={className} label={label} options={processOptions} value={form.processId} onChange={setField('processId')} />;
      case 'assignedUserId':
        return <AppDropdown key={field.id} className={className} label={label} options={assigneeOptions} value={form.assignedUserId} onChange={setField('assignedUserId')} />;
      case 'claimNumber':
        return (
          <AppInputField
            key={field.id}
            className={className}
            label={label}
            type="number"
            placeholder=""
            value={form.claimNumber}
            onChange={setField('claimNumber')}
            inputProps={{ min: 0, step: '0.01' }}
          />
        );
      case 'additionalInfo':
        return (
          <AppInputField
            key={field.id}
            className={className}
            label={label}
            placeholder=""
            value={form.additionalInfo}
            onChange={setField('additionalInfo')}
            inputProps={{ maxLength: 1000 }}
          />
        );
      default:
        return <AppReadOnlyField key={field.id} className={className} label={label} value={field.value(context)} icon={field.icon} />;
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {backLink}

      <AppTabbedCard
        aria-label={t('gpDetails.tabsLabel', 'Invoice sections')}
        items={tabs}
        value={activeTab}
        onChange={setActiveTab}
        actions={activeTab === 'ccpp' ? (
          <AppButton size="xs" startIcon={<Plus />} onClick={() => ccppTabRef.current?.openAdd()}>
            {t('gpDetails.addCcppEntry', 'Add New Entry')}
          </AppButton>
        ) : undefined}
        className={onDetails ? 'flex flex-col h-[calc(100vh-158px)] min-h-[560px] max-[1100px]:h-auto' : undefined}
        bodyClassName={onDetails ? 'p-0 flex-1 min-h-0 max-[1100px]:flex-none' : undefined}
      >
        {activeTab === 'ccpp' && <CcppTab ref={ccppTabRef} appId={appId} invoiceId={invoice.id} invoiceNumber={invoice.invoiceNumber} />}

        {activeTab === 'audit' && <InvoiceAuditTab appId={appId} invoiceId={invoice.id} />}

        {onDetails && (
          <div className="grid h-full grid-cols-[minmax(0,590fr)_minmax(0,540fr)] grid-rows-[minmax(0,1fr)] max-[1100px]:h-auto max-[1100px]:grid-cols-1 max-[1100px]:grid-rows-none">
            {/* left: the form card (scrolls) and, edge to edge under it, the action bar */}
            <div className="flex min-h-0 flex-col">
              <div className="min-h-0 flex-1 pt-5 pr-4 pb-5 pl-5 max-[1100px]:h-[560px] max-[1100px]:flex-none">
                <div className="h-full overflow-hidden rounded-[12px] border border-(--card-border) bg-white">
                  <div className="gp-form-scroll h-full overflow-y-auto py-[15px] pr-2.5 pl-[15px]">
                    {GP_SECTIONS.map((section, index) => (
                      <section
                        key={section.id}
                        aria-labelledby={`gp-section-${section.id}`}
                        className={index > 0 ? 'mt-5 border-t border-(--card-border) pt-5' : undefined}
                      >
                        <h2 id={`gp-section-${section.id}`} className="mb-4 text-[16px] leading-[normal] font-semibold text-(--pageheader-title)">
                          {t(`gpDetails.sections.${section.id}`, section.title)}
                        </h2>
                        <div className="grid grid-cols-2 gap-4 max-[480px]:grid-cols-1">
                          {section.fields.map((field, position) =>
                            renderField(field, position === section.fields.length - 1 && section.fields.length % 2 === 1))}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-end gap-4 bg-white px-5 py-2 shadow-[0_-1px_2px_rgba(0,0,0,0.16)]">
                <AppButton variant="secondary" color="neutral" size="sm" onClick={() => setForm(toForm(invoice))} disabled={!dirty || saving}>
                  {t('reset', 'Reset')}
                </AppButton>
                <AppButton variant="secondary" size="sm" onClick={() => setConfirmSendBack(true)} disabled={!invoice.stage || saving}>
                  {t('gpDetails.sendToPreviousTeam', 'Send to Previous Team')}
                </AppButton>
                <AppButton size="sm" onClick={handleSave} disabled={!dirty || saving}>
                  {t('save', 'Save')}
                </AppButton>
              </div>
            </div>

            {/* right: the document panel */}
            <div className="min-h-0 pt-5 pr-5 pb-5 max-[1100px]:h-[720px] max-[1100px]:px-5">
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
          title={t('gpDetails.sendToPreviousTeam', 'Send to Previous Team')}
          message={t('confirmSendBack', { invoice: invoice.invoiceNumber, team: invoice.stage?.name || '' })}
          confirmLabel={t('gpDetails.sendToPreviousTeam', 'Send to Previous Team')}
          onConfirm={handleSendBack}
          onClose={() => setConfirmSendBack(false)}
        />
      )}
    </div>
  );
};

export default GpInvoiceDetails;
