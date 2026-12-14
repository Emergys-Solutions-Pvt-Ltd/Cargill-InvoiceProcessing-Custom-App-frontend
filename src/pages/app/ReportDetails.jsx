import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft, Bell, BellOff, Download, Eye, EyeOff, Pencil, Play, Printer, Save, Trash2,
} from 'lucide-react';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useStatuses } from '../../services/statuses';
import AppButton from '../../components/AppButton';
import AppDropdown from '../../components/AppDropdown';
import AppTable, { AppTableLink } from '../../components/AppTable';
import AppStatusBadge from '../../components/AppStatusBadge';
import AppPager from '../../components/AppPager';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import ReportPropertiesModal from '../../components/ReportPropertiesModal';
import ReportTimeFrame from '../../components/ReportTimeFrame';
import {
  apiErrorText, fieldLabel, filterText, formatCell, fullDefinition, ownershipLabel, ownershipTone, reportKindLabel, showLabel,
} from './reportsUi';

/**
 * Report details (/app/:appId/reports/:reportId), the "run" view of a report:
 *   Report Options   Summarize information by (group field), Show, Columns (which and how many are shown), Time Frame
 *   buttons          Run Report, Hide / Show Details, Customize (report builder), Save (creator), Save As, Delete (creator),
 *                    Printable View, Export Details (CSV), Subscribe / Unsubscribe
 *   Filtered By      the filters, each with Clear; Edit opens the builder
 *   results          POST /reports/{id}/run: sortable columns, group rows with counts, Grand Totals, pager
 * Option changes run at once and stay unsaved (`override`, sent with each run) until Save; the builder's Run Report passes its unsaved
 * definition in the navigation state. GET /reports/{id} records the view ("Recently Viewed").
 */

const PAGE_SIZES = [25, 50, 100, 200];

/** Saves a Blob as a file through a temporary link. */
const download = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const fileNameOf = (header, fallback) => /filename="?([^";]+)"?/i.exec(header || '')?.[1] || fallback;

const ReportDetails = () => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { appId } = useOutletContext() || {};
  const statuses = useStatuses(appId);
  const { reportId } = useParams();

  const [report, setReport] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [fields, setFields] = useState([]);
  const [override, setOverride] = useState(() => location.state?.definition || {});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [run, setRun] = useState({ loading: true, error: null, data: null });
  const [runKey, setRunKey] = useState(0);
  const [showDetails, setShowDetails] = useState(true);
  const [busy, setBusy] = useState(null);   // 'subscribe' | 'save' | 'export'
  const [modal, setModal] = useState(null); // 'save-as' | 'delete'

  // the report (records the view)
  useEffect(() => {
    if (!appId || !reportId) return undefined;
    let alive = true;
    setReport(null);
    setLoadError(null);
    apiClient
      .get(`/apps/${appId}/reports/${encodeURIComponent(reportId)}`)
      .then((r) => alive && setReport(r.data))
      .catch((err) => alive && setLoadError(err.response?.status === 404
        ? t('reportsNotFound', 'This report does not exist or is private.')
        : apiErrorText(err, t('reportsLoadOneFailed', 'Failed to load the report.'))));
    return () => { alive = false; };
  }, [appId, reportId, t]);

  // field catalog: labels and the option lists
  const kind = report?.reportType;
  useEffect(() => {
    if (!appId || !kind) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/fields`, { params: { type: kind } })
      .then(({ data }) => alive && setFields(data.data || []))
      .catch(() => alive && setFields([]));
    return () => { alive = false; };
  }, [appId, kind]);

  // results: the saved definition with the unsaved changes on top (debounced)
  const overrideJson = JSON.stringify(override);
  useEffect(() => {
    if (!report) return undefined;
    let alive = true;
    setRun((r) => ({ ...r, loading: true }));
    const timer = setTimeout(() => {
      apiClient.post(`/apps/${appId}/reports/${report.id}/run`, { definition: JSON.parse(overrideJson), page, limit }, { timeout: 60_000 })
        .then(({ data }) => alive && setRun({ loading: false, error: null, data }))
        .catch((err) => alive && setRun({ loading: false, error: apiErrorText(err, t('reportsRunFailed', 'The report could not run.')), data: null }));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appId, report, overrideJson, page, limit, runKey, t]);

  const backLink = (
    <Link
      to={`/app/${appId}/reports`}
      className="inline-flex w-fit items-center gap-1.5 rounded-[4px] text-[15px] font-semibold text-(--pageheader-title) no-underline hover:text-(--btn-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--field-focus)"
    >
      <ArrowLeft size={18} aria-hidden="true" />
      {t('reportsBack', 'Back to Reports')}
    </Link>
  );

  if (loadError) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <div className="form-error" role="alert">{loadError}</div>
      </div>
    );
  }
  if (!report) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <p className="text-(--text-secondary)">{t('reportsLoadingOne', 'Loading report...')}</p>
      </div>
    );
  }

  const saved = fullDefinition(report.definition, kind);
  const definition = { ...saved, ...override };
  const changed = Object.keys(override).some((key) => JSON.stringify(override[key]) !== JSON.stringify(saved[key]));
  const fieldsByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const change = (patch) => {
    setOverride((o) => ({ ...o, ...patch }));
    setPage(1);
  };

  // ---- actions ----
  const toggleSubscription = async () => {
    setBusy('subscribe');
    try {
      const response = await apiClient.put(`/apps/${appId}/reports/${report.id}/subscription`, { subscribed: !report.isSubscribed });
      setReport((current) => ({ ...current, isSubscribed: response.data.data.isSubscribed }));
      toast.success(response.data.data.isSubscribed
        ? t('reportsSubscribedToast', 'You are subscribed to this report.')
        : t('reportsUnsubscribedToast', 'You are no longer subscribed to this report.'));
    } catch (err) {
      toast.error(apiErrorText(err, t('reportsSubscribeFailed', 'Failed to change the subscription.')));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy('save');
    try {
      const { data } = await apiClient.put(`/apps/${appId}/reports/${report.id}`, {
        name: report.name, description: report.description || '', isPublic: report.isPublic, definition,
      });
      setReport(data.data);
      setOverride({});
      toast.success(t('reportsSaved', 'Report saved.'));
    } catch (err) {
      toast.error(apiErrorText(err, t('reportsSaveFailed', 'Failed to save the report.')));
    } finally {
      setBusy(null);
    }
  };

  const saveAs = async (values) => {
    const { data } = await apiClient.post(`/apps/${appId}/reports`, { ...values, reportType: kind, definition });
    setModal(null);
    toast.success(t('reportsCreated', 'Report created.'));
    setOverride({});
    navigate(`/app/${appId}/reports/${data.data.id}`);
  };

  const remove = async () => {
    await apiClient.delete(`/apps/${appId}/reports/${report.id}`);
    toast.success(t('reportsDeleted', 'Report deleted.'));
    navigate(`/app/${appId}/reports`);
  };

  const exportDetails = async () => {
    setBusy('export');
    try {
      const response = await apiClient.post(`/apps/${appId}/reports/${report.id}/export`, { definition: override },
        { responseType: 'blob', timeout: 120_000 });
      download(response.data, fileNameOf(response.headers['content-disposition'], 'report.csv'));
      if (response.headers['x-report-truncated'] === 'true') {
        toast.warning(t('reportsExportTruncated', 'The file has the first 20,000 rows. Add filters to export the rest.'));
      }
    } catch (err) {
      let message = t('reportsExportFailed', 'The export failed.');
      if (err.response?.data instanceof Blob) {
        try { message = JSON.parse(await err.response.data.text()).message || message; } catch { /* not JSON */ }
      }
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const handleSort = (key) => {
    if (definition.sortBy === key) change({ sortDir: definition.sortDir === 'asc' ? 'desc' : 'asc' });
    else change({ sortBy: key, sortDir: 'asc' });
  };

  // ---- results table ----
  const result = run.data;
  const columns = (result?.columns || []).map((c) => ({
    key: c.key,
    label: fieldLabel(c, t),
    sortKey: c.key,
    render: (row) => {
      const text = formatCell(row[c.key], c.type, t);
      if (c.key === 'invoice_code' && text) {
        return <AppTableLink strong component={Link} to={`/app/${appId}/invoices/${encodeURIComponent(text)}`}>{text}</AppTableLink>;
      }
      if (c.key === 'status' && text) {
        const status = statuses.find((s) => s.code === row[c.key]);
        return <AppStatusBadge tone={status?.color || 'neutral'}>{t(`status${row[c.key]}`, status?.name || text)}</AppStatusBadge>;
      }
      return text;
    },
  }));
  const groupKey = result?.groupBy?.key;
  const groupValueText = (value) => formatCell(value, result.groupBy.type, t) || t('reportsEmptyValue', '(empty)');
  const groupHeader = groupKey ? (row, i) => {
    if (i > 0 && result.data[i - 1][groupKey] === row[groupKey]) return null;
    const count = result.groups?.find((g) => g.value === row[groupKey])?.count;
    return `${fieldLabel(result.groupBy, t)}: ${groupValueText(row[groupKey])}${count !== undefined ? ` (${count})` : ''}`;
  } : undefined;

  const status = run.loading ? t('reportsStatusRunning', 'Running...') : (run.error ? t('reportsStatusFailed', 'Failed') : t('reportsStatusComplete', 'Complete'));
  const columnOptions = fields.map((f) => ({ value: f.key, label: fieldLabel(f, t) }));
  const filters = definition.filters || [];

  return (
    <div className="report-details flex flex-col gap-4">
      <div className="print:hidden">{backLink}</div>

      {/* title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-[12px] font-medium uppercase tracking-wide text-(--text-secondary)">
            {t('reportsReportType', 'Report Type')}: {reportKindLabel(kind, t)}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-[20px] font-semibold text-(--pageheader-title)">{report.name}</h2>
            <AppStatusBadge tone={ownershipTone(report)}>{ownershipLabel(report, t)}</AppStatusBadge>
            {changed && <span className="text-[12px] text-(--text-secondary)">{t('reportsUnsavedChanges', '(unsaved changes)')}</span>}
          </div>
          {report.description && <p className="mt-1.5 mb-0 max-w-[760px] text-[0.875rem] text-(--text-secondary)">{report.description}</p>}
          <p className="mt-2 mb-0 text-[13px] text-(--table-text)">
            <span className="font-semibold">{t('reportsGenerationStatus', 'Report Generation Status')}:</span>{' '}
            <span role="status">{status}</span>
          </p>
        </div>
      </div>

      {/* Report Options */}
      <section className="flex flex-col gap-3 rounded-lg border border-(--table-border) bg-white p-4 print:hidden" aria-labelledby="report-options-title">
        <h3 id="report-options-title" className="m-0 text-[14px] font-semibold text-(--pageheader-title)">{t('reportsOptions', 'Report Options')}</h3>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="grid grid-cols-1 content-start gap-3 sm:grid-cols-2">
            <AppDropdown
              label={t('reportsSummarizeBy', 'Summarize information by')}
              searchable
              options={[{ value: '', label: t('reportsNoneOption', 'None') }, ...columnOptions]}
              value={definition.groupBy || ''}
              onChange={(value) => change({ groupBy: value || null })}
            />
            <AppDropdown
              label={t('reportsShow', 'Show')}
              options={['all', 'mine'].map((value) => ({ value, label: showLabel(value, kind, t) }))}
              value={definition.show || 'all'}
              onChange={(show) => change({ show })}
            />
            <div className="sm:col-span-2">
              <AppDropdown
                label={t('reportsColumnsShown', 'Columns shown ({count})').replace('{count}', String(definition.columns.length))}
                multiple
                searchable
                options={columnOptions}
                value={definition.columns}
                onChange={(keys) => {
                  if (keys.length === 0) return;   // a report shows at least one column
                  change({ columns: [...definition.columns.filter((k) => keys.includes(k)), ...keys.filter((k) => !definition.columns.includes(k))] });
                }}
              />
            </div>
          </div>
          <ReportTimeFrame definition={definition} fields={fields} onChange={change} />
        </div>

        <div className="flex flex-wrap gap-2 border-t border-(--table-border) pt-3">
          <AppButton size="xs" startIcon={<Play />} onClick={() => setRunKey((k) => k + 1)} disabled={run.loading}>{t('reportsRun', 'Run Report')}</AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={showDetails ? <EyeOff /> : <Eye />} onClick={() => setShowDetails((v) => !v)}>
            {showDetails ? t('reportsHideDetails', 'Hide Details') : t('reportsShowDetails', 'Show Details')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Pencil />}
            onClick={() => navigate(`/app/${appId}/reports/${report.id}/edit`)}>
            {t('reportsCustomize', 'Customize')}
          </AppButton>
          {report.isOwner && (
            <AppButton size="xs" variant="secondary" startIcon={<Save />} onClick={save} disabled={!changed || busy === 'save'}>
              {t('save', 'Save')}
            </AppButton>
          )}
          <AppButton size="xs" variant="secondary" onClick={() => setModal('save-as')}>{t('reportsSaveAs', 'Save As')}</AppButton>
          {report.isOwner && (
            <AppButton size="xs" variant="secondary" color="danger" startIcon={<Trash2 />} onClick={() => setModal('delete')}>{t('delete', 'Delete')}</AppButton>
          )}
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Printer />} onClick={() => window.print()}>
            {t('reportsPrintableView', 'Printable View')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Download />} onClick={exportDetails} disabled={busy === 'export' || !result?.totalItems}>
            {busy === 'export' ? t('reportsExporting', 'Exporting...') : t('reportsExportDetails', 'Export Details')}
          </AppButton>
          <AppButton
            size="xs"
            variant={report.isSubscribed ? 'secondary' : 'primary'}
            startIcon={report.isSubscribed ? <BellOff /> : <Bell />}
            onClick={toggleSubscription}
            disabled={busy === 'subscribe'}
          >
            {report.isSubscribed ? t('reportsUnsubscribe', 'Unsubscribe') : t('reportsSubscribe', 'Subscribe')}
          </AppButton>
        </div>
      </section>

      {/* Filtered By */}
      <section className="rounded-lg border border-(--table-border) bg-(--table-hover-bg) px-4 py-3 text-[13px]" aria-labelledby="report-filtered-title">
        <p className="m-0 flex items-center gap-2">
          <span id="report-filtered-title" className="font-semibold text-(--pageheader-title)">{t('reportsFilteredBy', 'Filtered By')}:</span>
          <AppTableLink className="print:hidden" onClick={() => navigate(`/app/${appId}/reports/${report.id}/edit`)}>{t('edit', 'Edit')}</AppTableLink>
        </p>
        {filters.length === 0 ? (
          <p className="m-0 mt-1 text-(--text-secondary)">{t('reportsNoFiltersShort', 'No filters.')}</p>
        ) : (
          <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0">
            {filters.map((filter, index) => (
              <li key={index} className="text-(--table-text)">
                {index > 0 && <span className="mr-1 font-semibold">{t('reportsAnd', 'AND')}</span>}
                {filterText(filter, fieldsByKey, t)}{' '}
                <AppTableLink className="print:hidden" onClick={() => change({ filters: filters.filter((_, i) => i !== index) })}>
                  {t('reportsClear', 'Clear')}
                </AppTableLink>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* results */}
      <section aria-labelledby="report-results-title" className="flex flex-col gap-2">
        <h3 id="report-results-title" className="m-0 text-[15px] font-semibold text-(--pageheader-title)">
          {t('reportsGrandTotals', 'Grand Totals ({count} records)').replace('{count}', String(result?.totalItems ?? 0))}
        </h3>
        {showDetails ? (
          <AppTable
            columns={columns.length ? columns : [{ key: 'none', label: '' }]}
            rows={result?.data || []}
            rowKey={(row) => JSON.stringify(row)}
            sortKey={definition.sortBy || undefined}
            sortDirection={definition.sortDir}
            onSort={handleSort}
            loading={run.loading}
            error={run.error || undefined}
            emptyMessage={t('reportsNoRows', 'No rows match this report.')}
            groupHeader={groupHeader}
            footer={(
              <AppPager
                page={result?.page || page}
                limit={limit}
                totalItems={result?.totalItems || 0}
                totalPages={result?.totalPages || 1}
                loading={run.loading}
                sizes={PAGE_SIZES}
                onPageChange={setPage}
                onLimitChange={(n) => { setLimit(n); setPage(1); }}
              />
            )}
          />
        ) : (
          <AppTable
            columns={groupKey
              ? [
                { key: 'value', label: fieldLabel(result.groupBy, t), render: (g) => groupValueText(g.value) },
                { key: 'count', label: t('reportsRecordCount', 'Record Count'), align: 'right' },
              ]
              : [{ key: 'label', label: t('reportsSummary', 'Summary') }, { key: 'count', label: t('reportsRecordCount', 'Record Count'), align: 'right' }]}
            rows={groupKey
              ? (result?.groups || []).map((g) => ({ ...g, id: JSON.stringify(g.value) }))
              : [{ id: 'total', label: t('reportsGrandTotal', 'Grand Total'), count: result?.totalItems ?? 0 }]}
            loading={run.loading}
            error={run.error || undefined}
          />
        )}
      </section>

      {modal === 'save-as' && (
        <ReportPropertiesModal
          mode="save-as"
          initial={{ name: t('reportsCopyOf', 'Copy of {name}').replace('{name}', report.name), description: report.description || '', isPublic: false }}
          onClose={() => setModal(null)}
          onSubmit={saveAs}
        />
      )}
      {modal === 'delete' && (
        <AppConfirmDialog
          title={t('reportsDeleteTitle', 'Delete report')}
          message={t('reportsDeleteText', 'Delete "{name}"? Its subscriptions go with it. This cannot be undone.').replace('{name}', report.name)}
          confirmLabel={t('delete', 'Delete')}
          onConfirm={remove}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
};

export default ReportDetails;
