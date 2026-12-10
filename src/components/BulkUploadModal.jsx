import React, { useContext, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import { Download } from 'lucide-react';
import { apiClient } from '../services/network.service';
import { LanguageContext } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useStatuses } from '../services/statuses';
import {
  BULK_FIELDS, BULK_REQUIRED, emptyBulkRow, bulkTemplateCsv, parseBulkFile, incompleteBulkRows, bulkPayload
} from '../utils/bulkInvoices';
import AppModal from './AppModal';
import AppButton from './AppButton';
import AppFileUpload from './AppFileUpload';
import AppInputField from './AppInputField';
import AppDropdown from './AppDropdown';
import AppTable, { AppTableActionButton } from './AppTable';
import plusIcon from '../assets/icons/table/table-plus.svg';

/*
 * Bulk Upload of the General Payments invoice list: Figma "LATAM Invoice Workflow" > Modal (node 49:8660). Title + subtitle + Template
 * button, the dashed File Upload box, Cancel and Upload (Upload is disabled until there is something to send).
 *
 *   {showBulk && <BulkUploadModal appId={appId} onClose={() => setShowBulk(false)} onUploaded={(count) => { reload(); toast(count); }} />}
 *
 * Choosing a file (CSV, TXT or JSON; see utils/bulkInvoices.js) reads it into rows shown under the box (derived: Figma draws only the empty
 * modal): every cell can be edited, rows can be added or removed. Nothing is invented for missing columns; rows without Invoice ID,
 * Vendor Name, CUIT or Country Station are marked and listed, and Upload stays disabled until they are filled in.
 * Upload posts { invoices } to /apps/{appId}/invoices/bulk and then calls onUploaded(count); an API error shows inside the modal.
 */

const REQUIRED = new Set(BULK_REQUIRED);

/** API error as one line: message plus field errors (zod flattenError details). */
const apiErrorText = (err, fallback) => {
  const data = err.response?.data;
  if (!data) return fallback;
  const fields = Object.entries(data.details?.fieldErrors || {}).map(([k, v]) => `${k}: ${[].concat(v).join(', ')}`);
  return [data.message || fallback, ...(data.details?.formErrors || []), ...fields].join(' - ');
};

const BulkUploadModal = ({ appId, onClose, onUploaded }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const statuses = useStatuses();
  const keyRef = useRef(0);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [uploading, setUploading] = useState(false);

  const withKey = (row) => {
    keyRef.current += 1;
    return { _key: keyRef.current, ...row };
  };

  const statusLabel = (code) => t(`status${code}`, statuses.find((s) => s.code === code)?.name || code);

  // a status written as the code or the name, in any case, becomes the code; anything else stays as written
  const matchStatus = (value) => {
    const found = statuses.find((s) => [s.code, s.name].some((candidate) => candidate.toLowerCase() === value.toLowerCase()));
    return found ? found.code : value;
  };

  const close = () => {
    if (!uploading) onClose();
  };

  const handleTemplate = () => {
    const blob = new Blob([bulkTemplateCsv(appId)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${appId}_bulk_invoices_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(t('sampleTemplateDownloaded', 'Sample CSV template downloaded!'));
  };

  const handleFile = async (file) => {
    setSubmitError('');
    try {
      const parsed = parseBulkFile(file.name, await file.text());
      setRows(parsed.map((row) => withKey({ ...row, status: matchStatus(row.status) })));
      setFileName(file.name);
      setFileError('');
    } catch (err) {
      setRows([]);
      setFileName('');
      const messages = {
        pdf: t('bulkPdfUnsupported', 'PDF files cannot be read here yet. Upload a CSV, JSON or TXT file.'),
        empty: t('bulkNoRows', 'The file has no invoice rows.'),
      };
      setFileError(messages[err.message] || t('invalidFileFormat', 'Invalid file format. Please upload CSV, JSON, TXT, or PDF.'));
    }
  };

  const changeRow = (key, field, value) => setRows((prev) => prev.map((row) => (row._key === key ? { ...row, [field]: value } : row)));
  const removeRow = (key) => setRows((prev) => prev.filter((row) => row._key !== key));
  const addRow = () => setRows((prev) => [...prev, withKey(emptyBulkRow())]);

  const incomplete = incompleteBulkRows(rows);
  const missingText = incomplete.length > 0
    ? `${t('requiredFieldsMissing', 'Fill in the required fields')} (${[t('invoiceId'), t('vendorName'), t('cuit'), t('countryStation')].join(', ')}): ${t('rows', 'rows')} ${incomplete.join(', ')}`
    : '';

  const handleUpload = async () => {
    if (rows.length === 0 || incomplete.length > 0) return;
    setUploading(true);
    setSubmitError('');
    try {
      await apiClient.post(`/apps/${appId}/invoices/bulk`, { invoices: bulkPayload(rows) }, { timeout: 120_000 });
      onUploaded?.(rows.length);
    } catch (err) {
      console.error('Failed bulk invoice upload', err);
      setSubmitError(apiErrorText(err, t('bulkUploadFailed', 'Failed to process bulk upload. Please try again.')));
    } finally {
      setUploading(false);
    }
  };

  const labels = {
    id: t('invoiceId', 'Invoice ID'),
    vendorName: t('vendorName', 'Vendor Name'),
    cuit: t('cuit', 'CUIT'),
    countryStation: t('countryStation', 'Country Station'),
    invoice1a: t('firstInvoice', '1a Invoice'),
    invoice2a: t('secondInvoice', '2a Invoice'),
    amount: t('amount', 'Amount ($)'),
    status: t('status', 'Status'),
    receptionDate: t('receptionDate', 'Reception Date'),
  };
  const widths = { id: 140, vendorName: 190, cuit: 150, countryStation: 170, invoice1a: 130, invoice2a: 130, amount: 110, status: 150, receptionDate: 130 };

  const columns = [
    { key: '_number', label: '#', width: 48, render: (row, index) => index + 1 },
    ...BULK_FIELDS.map((field) => ({
      key: field,
      label: labels[field],
      width: widths[field],
      render: (row, index) => {
        if (field === 'status') {
          const known = statuses.some((s) => s.code === row.status);
          const options = [
            ...statuses.map((s) => ({ value: s.code, label: statusLabel(s.code) })),
            ...(row.status && !known ? [{ value: row.status, label: row.status }] : []),
          ];
          return (
            <AppDropdown aria-label={`${labels.status} ${index + 1}`} options={options} value={row.status} onChange={(value) => changeRow(row._key, 'status', value)} disabled={uploading} />
          );
        }
        return (
          <AppInputField
            aria-label={`${labels[field]} ${index + 1}`}
            placeholder=""
            value={row[field]}
            error={REQUIRED.has(field) && !row[field].trim()}
            onChange={(text) => changeRow(row._key, field, text)}
            disabled={uploading}
          />
        );
      },
    })),
    {
      key: '_remove',
      label: '',
      width: 64,
      align: 'center',
      pin: 'right',
      render: (row) => <AppTableActionButton icon="delete" label={t('remove', 'Remove')} onClick={() => removeRow(row._key)} disabled={uploading} />,
    },
  ];

  const alertText = fileError || submitError || missingText;

  return (
    <AppModal
      title={t('bulkUpload', 'Bulk Upload')}
      subtitle={t('bulkUploadHint', 'Upload CSV, JSON, TXT or PDF files to import multiple invoices at once')}
      width={700}
      onClose={close}
      closeOnBackdrop={!uploading}
      closeOnEscape={!uploading}
      headerActions={(
        <AppButton variant="secondary" color="neutral" size="xs" startIcon={<Download />} onClick={handleTemplate}>
          {t('bulkTemplate', 'Template')}
        </AppButton>
      )}
      footer={(
        <>
          <AppButton color="neutral" size="sm" onClick={close} disabled={uploading}>{t('cancel', 'Cancel')}</AppButton>
          <AppButton size="sm" onClick={handleUpload} disabled={uploading || rows.length === 0 || incomplete.length > 0}>
            {uploading ? t('uploading', 'Uploading...') : t('upload', 'Upload')}
          </AppButton>
        </>
      )}
    >
      <div className="flex flex-col gap-5">
        <AppFileUpload
          accept=".csv,.json,.txt,.pdf"
          hint={t('bulkSupports', 'Supports CSV, JSON, TXT or PDF Files')}
          fileName={fileName}
          disabled={uploading}
          onSelect={handleFile}
        />

        {alertText && <Alert severity="error" role="alert">{alertText}</Alert>}

        {(fileName || rows.length > 0) && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-(--text-primary)">{t('readyToUpload', { count: rows.length })}</span>
              <AppButton variant="secondary" size="xs" startIcon={<img src={plusIcon} alt="" />} onClick={addRow} disabled={uploading}>
                {t('addRow', 'Add Row')}
              </AppButton>
            </div>
            <AppTable
              aria-label={t('readyToUpload', { count: rows.length })}
              columns={columns}
              rows={rows}
              rowKey="_key"
              emptyMessage={t('noInvoicesToUpload', 'No invoices ready for upload.')}
            />
          </div>
        )}
      </div>
    </AppModal>
  );
};

export default BulkUploadModal;
