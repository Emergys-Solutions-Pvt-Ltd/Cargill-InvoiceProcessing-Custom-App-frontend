import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft, Bell, BellOff, Download, Eye, EyeOff, Pencil, Play, Plus, Printer, Save, Trash2,
} from 'lucide-react';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import AppButton from '../../components/AppButton';
import AppDropdown from '../../components/AppDropdown';
import AppInputField from '../../components/AppInputField';
import AppStatusBadge from '../../components/AppStatusBadge';
import AppPager from '../../components/AppPager';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import ReportPropertiesModal from '../../components/ReportPropertiesModal';
import ReportTimeFrame from '../../components/ReportTimeFrame';
import ReportFilterRow from '../../components/ReportFilterRow';
import ReportResultTable from '../../components/ReportResultTable';
import useReportOptions from './useReportOptions';
import {
  GRANULARITIES, apiErrorText, fieldLabel, fieldTypeGroup, fullDefinition, granularityLabel, operatorLabel, operatorNeedsValue, ownershipLabel, ownershipTone,
  NEW_REPORT_KIND, reportKindLabel, showLabel, wireDefinition,
} from './reportsUi';

/**
 * Report run page (/app/:appId/reports/:reportId):
 *   header           name, kind, record count, generation status
 *   Report Options   Summarize information by (2 levels + date granularity), Show, Time Frame (date field, range, N, From / To)
 *   Filters          the saved filters (the unlocked ones can change their value here, never saved unless you Save) + extra run-time filters
 *   buttons          Run Report, Hide / Show Details, Customize, Save, Save As, Delete, Printable View, Export CSV / Excel, Subscribe
 *   results          POST /reports/{id}/run { overrides, page, limit }: group headers + subtotals, grand total, pager; Invoice ID opens the invoice
 * Run-time changes live in `overrides` (RunOverrides of the API) and are sent with every run; Save writes them into the definition.
 * The builder's Run Report passes its unsaved definition in the navigation state (`draft`), sent as `definition` with each run.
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

/** Overrides as the API accepts them: null values dropped (dateField null stays: it clears the time frame). */
const cleanOverrides = (o) => {
  const clean = Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== null || k === 'dateField'));
  // a run-time filter still without its value is not sent yet
  if (clean.extraFilters) clean.extraFilters = clean.extraFilters.filter((f) => !operatorNeedsValue(f.operator) || String(f.value ?? '').trim() !== '');
  if (clean.extraFilters && clean.extraFilters.length === 0) delete clean.extraFilters;
  return clean;
};

/** The definition with the run-time overrides applied (what Save writes). */
const applyOverrides = (saved, o) => {
  const d = { ...saved };
  ['show', 'dateField', 'range', 'rangeN', 'from', 'to', 'format', 'showDetails', 'subtotals', 'grandTotal', 'sortBy', 'sortDir', 'groupings']
    .forEach((key) => { if (o[key] !== undefined) d[key] = o[key]; });
  d.filters = (saved.filters || []).map((f, i) => {
    const change = o.filters?.[f.id] || o.filters?.[String(i + 1)];
    return change ? { ...f, ...change } : f;
  });
  if (o.extraFilters?.length) {
    d.filters = [...d.filters, ...o.extraFilters.map((f, i) => ({ id: `x${i + 1}`, unlocked: true, ...f }))];
    d.filterLogic = '';
  }
  return d;
};

const ReportDetails = () => {
  const { t, language } = useContext(LanguageContext);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { appId } = useOutletContext() || {};
  const { reportId } = useParams();

  const [report, setReport] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [fields, setFields] = useState([]);
  const [ranges, setRanges] = useState([]);
  const [draft, setDraft] = useState(() => location.state?.definition || null);
  const [overrides, setOverrides] = useState({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [run, setRun] = useState({ loading: true, error: null, data: null });
  const [runKey, setRunKey] = useState(0);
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

  // field catalog (labels, types) and the time-frame ranges
  const kind = report?.reportType;
  const options = useReportOptions(appId, kind);
  useEffect(() => {
    if (!appId || !kind) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/fields`, { params: { type: kind } })
      .then(({ data }) => alive && setFields(data.data || []))
      .catch(() => alive && setFields([]));
    apiClient.get(`/apps/${appId}/reports/ranges`, { params: { lang: language } })
      .then(({ data }) => alive && setRanges(data.data || []))
      .catch(() => alive && setRanges([]));
    return () => { alive = false; };
  }, [appId, kind, language]);

  // results: the saved definition (+ builder draft) with the run-time overrides on top (debounced)
  const overridesJson = JSON.stringify(overrides);
  useEffect(() => {
    if (!report) return undefined;
    let alive = true;
    setRun((r) => ({ ...r, loading: true }));
    const timer = setTimeout(() => {
      const body = { overrides: cleanOverrides(JSON.parse(overridesJson)), page, limit };
      if (draft) body.definition = wireDefinition(draft);
      apiClient.post(`/apps/${appId}/reports/${report.id}/run`, body, { timeout: 60_000 })
        .then(({ data }) => alive && setRun({ loading: false, error: null, data }))
        .catch((err) => alive && setRun({ loading: false, error: apiErrorText(err, t('reportsRunFailed', 'The report could not run.')), data: null }));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appId, report, draft, overridesJson, page, limit, runKey, t]);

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

  const base = draft ? fullDefinition({ ...report.definition, ...draft }, kind) : fullDefinition(report.definition, kind);
  const definition = applyOverrides(base, overrides);
  const changed = !!draft || Object.keys(overrides).length > 0;
  const fieldsByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const canEdit = report.canEdit ?? report.isOwner;
  const change = (patch) => {
    setOverrides((o) => ({ ...o, ...patch }));
    setPage(1);
  };
  const changeFilter = (filter, patch) => change({ filters: { ...(overrides.filters || {}), [filter.id]: { ...(overrides.filters?.[filter.id] || {}), ...patch } } });
  const extra = overrides.extraFilters || [];
  const setExtra = (list) => change({ extraFilters: list });
  const groupings = definition.groupings || [];

  const setGrouping = (level, patch) => {
    const list = groupings.map((g) => ({ ...g }));
    if (patch === null) list.splice(level, 1);
    else list[level] = { sort: 'asc', ...list[level], ...patch };
    change({ groupings: list.slice(0, 2) });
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

  const cleanForSave = () => wireDefinition(definition);

  const save = async () => {
    setBusy('save');
    try {
      const { data } = await apiClient.put(`/apps/${appId}/reports/${report.id}`, {
        name: report.name, description: report.description || '', isPublic: report.isPublic, definition: cleanForSave(),
      });
      setReport(data.data);
      setOverrides({});
      setDraft(null);
      toast.success(t('reportsSaved', 'Report saved.'));
    } catch (err) {
      toast.error(apiErrorText(err, t('reportsSaveFailed', 'Failed to save the report.')));
    } finally {
      setBusy(null);
    }
  };

  const saveAs = async (values) => {
    const { data } = await apiClient.post(`/apps/${appId}/reports`, {
      ...values, reportType: kind, definition: cleanForSave(),
    });
    setModal(null);
    toast.success(t('reportsCreated', 'Report created.'));
    setOverrides({});
    setDraft(null);
    navigate(`/app/${appId}/reports/${data.data.id}`);
  };

  const remove = async () => {
    await apiClient.delete(`/apps/${appId}/reports/${report.id}`);
    toast.success(t('reportsDeleted', 'Report deleted.'));
    navigate(`/app/${appId}/reports`);
  };

  const exportDetails = async (format) => {
    setBusy('export');
    try {
      const body = { format, overrides: cleanOverrides(overrides) };
      if (draft) body.definition = wireDefinition(draft);
      const response = await apiClient.post(`/apps/${appId}/reports/${report.id}/export`, body, { responseType: 'blob', timeout: 120_000 });
      download(response.data, fileNameOf(response.headers['content-disposition'], `report.${format}`));
      if (String(response.headers['x-report-truncated']) === 'true') {
        toast.warning(t('reportsExportTruncated', 'The file has the first 200,000 rows. Add filters to export the rest.'));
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
    if (definition.sortBy === key) change({ sortBy: key, sortDir: definition.sortDir === 'asc' ? 'desc' : 'asc' });
    else change({ sortBy: key, sortDir: 'asc' });
  };

  const result = run.data;
  const status = run.loading ? t('reportsStatusRunning', 'Running...') : (run.error ? t('reportsStatusFailed', 'Failed') : t('reportsStatusComplete', 'Complete'));
  const groupFields = options?.groupFields || fields.map((f) => ({ key: f.key, label: f.label, type: f.type, granularities: fieldTypeGroup(f.type) === 'date' ? GRANULARITIES : null }));
  const groupFieldByKey = Object.fromEntries(groupFields.map((f) => [f.key, f]));
  const groupOptionsFor = (level) => groupFields.filter((f) => level === 0 || f.key !== groupings[0]?.field).map((f) => ({ value: f.key, label: fieldLabel(f, t) }));
  const filters = applyOverrides(base, { ...overrides, extraFilters: undefined }).filters || [];   // saved filters (run-time extras are listed below them)
  const showDetails = definition.showDetails !== false;

  return (
    <div className="report-details flex flex-col gap-4">
      <div className="print:hidden">{backLink}</div>

      {/* title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {kind !== NEW_REPORT_KIND && (
            <p className="m-0 text-[12px] font-medium uppercase tracking-wide text-(--text-secondary)">
              {t('reportsReportType', 'Report Type')}: {reportKindLabel(kind, t)}
            </p>
          )}
          <div className="mt-0.5 flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-[20px] font-semibold text-(--pageheader-title)">{report.name}</h2>
            <AppStatusBadge tone={ownershipTone(report)}>{ownershipLabel(report, t)}</AppStatusBadge>
            {changed && <span className="text-[12px] text-(--text-secondary)">{t('reportsUnsavedChanges', '(unsaved changes)')}</span>}
          </div>
          {report.description && <p className="mt-1.5 mb-0 max-w-[760px] text-[0.875rem] text-(--text-secondary)">{report.description}</p>}
          <p className="mt-2 mb-0 text-[13px] text-(--table-text)">
            <span className="font-semibold">{t('reportsRecordCountLabel', 'Record count')}:</span> {result?.totalItems ?? '-'}
            <span className="mx-3 text-(--text-secondary)">|</span>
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
            {[0, 1].map((level) => {
              if (level === 1 && !groupings[0]) return null;
              const g = groupings[level];
              const grans = g ? groupFieldByKey[g.field]?.granularities : null;
              return (
                <React.Fragment key={level}>
                  <AppDropdown
                    label={level === 0 ? t('reportsSummarizeBy', 'Summarize information by') : t('reportsThenBy', 'Then by')}
                    searchable
                    options={[{ value: '', label: t('reportsNoneOption', 'None') }, ...groupOptionsFor(level)]}
                    value={g?.field || ''}
                    onChange={(value) => (value ? setGrouping(level, { field: value, granularity: groupFieldByKey[value]?.granularities ? (groupFieldByKey[value].granularities.includes('day') ? 'day' : groupFieldByKey[value].granularities[0]) : undefined }) : setGrouping(level, null))}
                  />
                  <AppDropdown
                    label={t('reportsGranularity', 'Date grouping')}
                    options={(grans || GRANULARITIES).map((x) => ({ value: x, label: granularityLabel(x, t) }))}
                    value={g?.granularity || 'day'}
                    disabled={!grans}
                    onChange={(granularity) => setGrouping(level, { granularity })}
                  />
                </React.Fragment>
              );
            })}
            <AppDropdown
              label={t('reportsShow', 'Show')}
              options={(options?.showOptions || [{ key: 'all' }, { key: 'mine' }]).map((o) => ({ value: o.key, label: o.label || showLabel(o.key, kind, t) }))}
              value={definition.show || 'all'}
              onChange={(show) => change({ show })}
            />
            <AppDropdown
              label={t('reportsFormatLabel', 'Format')}
              options={(options?.formats || [{ key: 'tabular' }, { key: 'summary' }]).map((f) => ({ value: f.key, label: f.label || (f.key === 'summary' ? t('reportsFormatSummary', 'Summary') : t('reportsFormatTabular', 'Tabular')) }))}
              value={definition.format || 'tabular'}
              onChange={(format) => change({ format })}
            />
          </div>
          <ReportTimeFrame definition={definition} fields={fields} ranges={options?.ranges || ranges} dateFields={options?.dateFields} onChange={change} />
        </div>

        {/* run-time filters */}
        <div className="flex flex-col gap-2 border-t border-(--table-border) pt-3">
          <p className="m-0 text-[13px] font-semibold text-(--pageheader-title)">
            {t('reportsFilteredBy', 'Filtered By')}
            {definition.filterLogic ? <span className="ml-2 font-normal text-(--text-secondary)">({definition.filterLogic})</span> : null}
          </p>
          {filters.length === 0 && extra.length === 0 && <p className="m-0 text-[13px] text-(--text-secondary)">{t('reportsNoFiltersShort', 'No filters.')}</p>}
          {filters.map((filter, index) => {
            const locked = filter.unlocked === false;
            const original = base.filters[index];
            return (
              <div key={filter.id || index} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)]">
                <span className="flex h-8 items-center text-[13px] font-semibold text-(--text-secondary)">{index + 1}</span>
                <AppInputField label={t('reportsField', 'Field')} value={fieldLabel(fieldsByKey[filter.field] || { key: filter.field, label: filter.field }, t)} readOnly disabled />
                <AppDropdown
                  label={t('reportsOperator', 'Operator')}
                  options={[filter.operator].map((op) => ({ value: op, label: operatorLabel(op, t) }))}
                  value={filter.operator}
                  disabled
                />
                <AppInputField
                  label={locked ? t('reportsValueLocked', 'Value (locked)') : t('reportsValue', 'Value')}
                  value={Array.isArray(filter.value) ? filter.value.join(', ') : String(filter.value ?? '')}
                  onChange={(value) => changeFilter(filter, { value })}
                  disabled={locked}
                  helperText={!locked && String(Array.isArray(filter.value) ? filter.value.join('') : (filter.value ?? '')).trim() === ''
                    ? t('reportsPromptFilter', 'Not applied yet: enter a value to filter')
                    : (original && JSON.stringify(original.value) !== JSON.stringify(filter.value) ? t('reportsChangedAtRun', 'Changed for this run') : undefined)}
                />
              </div>
            );
          })}
          {extra.map((filter, index) => (
            <ReportFilterRow
              key={`x${index}`}
              index={filters.length + index}
              filter={filter}
              fields={fields}
              fieldsByKey={fieldsByKey}
              onChange={(patch) => setExtra(extra.map((f, i) => (i === index ? { ...f, ...patch } : f)))}
              onRemove={() => setExtra(extra.filter((_, i) => i !== index))}
              t={t}
            />
          ))}
          <div>
            <AppButton size="xs" variant="secondary" startIcon={<Plus />} disabled={fields.length === 0}
              onClick={() => setExtra([...extra, { field: fields[0].key, operator: 'equals', value: '' }])}>
              {t('reportsAddRunFilter', 'Add run-time filter')}
            </AppButton>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-(--table-border) pt-3">
          <AppButton size="xs" startIcon={<Play />} onClick={() => setRunKey((k) => k + 1)} disabled={run.loading}>{t('reportsRun', 'Run Report')}</AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={showDetails ? <EyeOff /> : <Eye />} onClick={() => change({ showDetails: !showDetails })}>
            {showDetails ? t('reportsHideDetails', 'Hide Details') : t('reportsShowDetails', 'Show Details')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Pencil />}
            onClick={() => navigate(`/app/${appId}/reports/${report.id}/edit`)}>
            {t('reportsCustomize', 'Customize')}
          </AppButton>
          {canEdit && (
            <AppButton size="xs" variant="secondary" startIcon={<Save />} onClick={save} disabled={!changed || busy === 'save'}>
              {t('save', 'Save')}
            </AppButton>
          )}
          <AppButton size="xs" variant="secondary" onClick={() => setModal('save-as')}>{t('reportsSaveAs', 'Save As')}</AppButton>
          {canEdit && (
            <AppButton size="xs" variant="secondary" color="danger" startIcon={<Trash2 />} onClick={() => setModal('delete')}>{t('delete', 'Delete')}</AppButton>
          )}
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Printer />} onClick={() => window.print()}>
            {t('reportsPrintableView', 'Printable View')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Download />} onClick={() => exportDetails('csv')} disabled={busy === 'export' || !result?.totalItems}>
            {busy === 'export' ? t('reportsExporting', 'Exporting...') : t('reportsExportCsv', 'Export Details (CSV)')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Download />} onClick={() => exportDetails('xlsx')} disabled={busy === 'export' || !result?.totalItems}>
            {t('reportsExportExcel', 'Export Details (Excel)')}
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

      {/* results */}
      <section aria-labelledby="report-results-title" className="flex flex-col gap-2">
        <h3 id="report-results-title" className="m-0 text-[15px] font-semibold text-(--pageheader-title)">
          {t('reportsGrandTotals', 'Grand Totals ({count} records)').replace('{count}', String(result?.totalItems ?? 0))}
        </h3>
        <ReportResultTable
          result={result}
          appId={appId}
          page={result?.page || page}
          sortKey={definition.sortBy || undefined}
          sortDirection={definition.sortDir}
          onSort={handleSort}
          loading={run.loading}
          error={run.error || undefined}
          emptyMessage={t('reportsNoRows', 'No rows match this report.')}
          footer={showDetails ? (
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
          ) : undefined}
        />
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
