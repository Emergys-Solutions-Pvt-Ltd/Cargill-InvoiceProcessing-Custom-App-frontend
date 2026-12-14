import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowDown, ArrowUp, Calendar, ChevronDown, ChevronRight, Filter, Hash, Play, Plus, Save, Settings2, ToggleLeft, Type, X,
} from 'lucide-react';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import AppButton from '../../components/AppButton';
import AppDropdown from '../../components/AppDropdown';
import AppSearchInput from '../../components/AppSearchInput';
import AppToggle from '../../components/AppToggle';
import AppInputField from '../../components/AppInputField';
import ReportResultTable from '../../components/ReportResultTable';
import useReportOptions from './useReportOptions';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import ReportPropertiesModal from '../../components/ReportPropertiesModal';
import ReportTimeFrame from '../../components/ReportTimeFrame';
import ReportFilterRow from '../../components/ReportFilterRow';
import {
  FIELD_GROUPS, FIELD_TYPES, GRANULARITIES, apiErrorText, fieldGroupLabel, fieldLabel, fieldTypeGroup, fieldTypeLabel, fullDefinition,
  granularityLabel, kindsFor, newDefinition, reportKindHint, reportKindLabel, showLabel, summaryFuncsFor, summaryLabel, wireDefinition,
} from './reportsUi';

/**
 * Report builder: Create Report (/app/:appId/reports/new, optional ?type=invoices|invoice-history; a Report Type dropdown changes it
 * while the report is new) and Edit Report (/app/:appId/reports/:reportId/edit; the type of a saved report is fixed).
 * Left: the Fields panel (Quick Find, type filter, groups History Data / Invoice: Info / <app> fields); a checkbox per field: ticked = a
 * column (added at the end), untick removes it; a field dragged onto the Preview is added too.
 * Right: Filters (Add, field / operator / value, all must match), Show, Time Frame; Preview: Summarize information by (one group field),
 * sort, Remove All Columns, and the first rows (POST /reports/preview, refreshed as the definition changes).
 * Buttons: Save (new: asks the name first; existing: creator only), Save As (a copy), Close, Report Properties, Run Report (opens the
 * details page with the unsaved changes; a new report is saved first).
 */

const PREVIEW_ROWS = 10;
const DRAG_FIELD = 'application/x-report-field';

const TYPE_ICONS = { text: Type, number: Hash, date: Calendar, boolean: ToggleLeft };

const TypeIcon = ({ type }) => {
  const Icon = TYPE_ICONS[fieldTypeGroup(type)] || Type;
  return <Icon size={13} aria-hidden="true" className="shrink-0 text-(--text-secondary)" />;
};

const ReportBuilder = () => {
  const { t, language } = useContext(LanguageContext);
  const toast = useToast();
  const navigate = useNavigate();
  const { appId, appName } = useOutletContext() || {};
  const { reportId } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !reportId;
  const typeParam = searchParams.get('type');
  const initialKind = kindsFor(appId).includes(typeParam) ? typeParam : 'invoices';

  const [report, setReport] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [kind, setKind] = useState(isNew ? initialKind : null);
  const [definition, setDefinition] = useState(isNew ? newDefinition(initialKind) : null);
  const [properties, setProperties] = useState({ name: '', description: '', isPublic: false, folderId: undefined });
  const [folders, setFolders] = useState([]);
  const [ranges, setRanges] = useState([]);
  const options = useReportOptions(appId, kind);
  const [dirty, setDirty] = useState(isNew);

  const [fields, setFields] = useState([]);
  const [fieldsError, setFieldsError] = useState(null);
  const [quickFind, setQuickFind] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [collapsed, setCollapsed] = useState({});

  const [preview, setPreview] = useState({ loading: true, error: null, data: null });
  const [modal, setModal] = useState(null);   // { mode: 'properties' | 'save' | 'save-as', then?: 'run' }
  const [confirmClose, setConfirmClose] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dropActive, setDropActive] = useState(false);

  // existing report: load it (the creator edits it; anyone else can customize and Save As)
  useEffect(() => {
    if (isNew || !appId) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/${encodeURIComponent(reportId)}`)
      .then(({ data }) => {
        if (!alive) return;
        setReport(data);
        setKind(data.reportType);
        setDefinition(fullDefinition(data.definition, data.reportType));
        setProperties({ name: data.name, description: data.description || '', isPublic: data.isPublic, folderId: data.folderId || null });
        setDirty(false);
      })
      .catch((err) => alive && setLoadError(err.response?.status === 404
        ? t('reportsNotFound', 'This report does not exist or is private.')
        : apiErrorText(err, t('reportsLoadOneFailed', 'Failed to load the report.'))));
    return () => { alive = false; };
  }, [appId, reportId, isNew, t]);

  // time-frame ranges and folders of the app
  useEffect(() => {
    if (!appId) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/ranges`, { params: { lang: language } }).then(({ data }) => alive && setRanges(data.data || [])).catch(() => alive && setRanges([]));
    apiClient.get(`/apps/${appId}/reports/folders`).then(({ data }) => alive && setFolders(data.data || [])).catch(() => alive && setFolders([]));
    return () => { alive = false; };
  }, [appId, language]);

  // the Fields panel
  useEffect(() => {
    if (!appId || !kind) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/fields`, { params: { type: kind } })
      .then(({ data }) => alive && setFields(data.data || []))
      .catch((err) => alive && setFieldsError(apiErrorText(err, t('reportsFieldsFailed', 'Failed to load the fields.'))));
    return () => { alive = false; };
  }, [appId, kind, t]);

  // Preview: the first rows of the definition as it is now (debounced)
  useEffect(() => {
    if (!appId || !kind || !definition) return undefined;
    if (definition.columns.length === 0) {
      setPreview({ loading: false, error: t('reportsNoColumns', 'Add at least one column: tick a field or drag it here.'), data: null });
      return undefined;
    }
    let alive = true;
    setPreview((p) => ({ ...p, loading: true }));
    const timer = setTimeout(() => {
      apiClient.post(`/apps/${appId}/reports/preview`, { reportType: kind, definition: wireDefinition(definition), page: 1, limit: PREVIEW_ROWS })
        .then(({ data }) => alive && setPreview({ loading: false, error: null, data }))
        .catch((err) => alive && setPreview({ loading: false, error: apiErrorText(err, t('reportsPreviewFailed', 'The preview could not run.')), data: null }));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appId, kind, definition, t]);

  const fieldsByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const canSave = isNew || report?.canEdit || report?.isOwner;

  const update = (patch) => {
    setDefinition((d) => ({ ...d, ...patch }));
    setDirty(true);
  };

  const addColumn = (key, index) => {
    if (!key || !fieldsByKey[key]) return;
    const rest = definition.columns.filter((c) => c !== key);
    const at = index === undefined ? rest.length : Math.min(index, rest.length);
    update({ columns: [...rest.slice(0, at), key, ...rest.slice(at)] });
  };
  // a new report can still change its type: the columns, filters and options start again from that type's defaults
  const changeKind = (next) => {
    if (next === kind) return;
    setKind(next);
    setFields([]);
    setFieldsError(null);
    setQuickFind('');
    setTypeFilter('all');
    setDefinition(newDefinition(next));
    setDirty(true);
  };
  const removeColumn = (key) => update({ columns: definition.columns.filter((c) => c !== key) });

  const updateFilter = (index, patch) => update({ filters: definition.filters.map((f, i) => (i === index ? { ...f, ...patch } : f)) });
  const removeFilter = (index) => update({ filters: definition.filters.filter((_, i) => i !== index), filterLogic: '' });
  const nextFilterId = (list) => { let n = list.length + 1; while (list.some((f) => f.id === `f${n}`)) n += 1; return `f${n}`; };
  const moveColumn = (index, delta) => {
    const cols = [...definition.columns];
    const to = index + delta;
    if (to < 0 || to >= cols.length) return;
    [cols[index], cols[to]] = [cols[to], cols[index]];
    update({ columns: cols });
  };
  const setGrouping = (level, patch) => {
    const list = [...definition.groupings];
    if (patch === null) list.splice(level, 1);
    else list[level] = { sort: 'asc', ...list[level], ...patch };
    update({ groupings: list });
  };
  const setSummary = (key, fn, on) => {
    const current = definition.summaries[key] || [];
    const next = on ? [...current, fn] : current.filter((x) => x !== fn);
    const summaries = { ...definition.summaries };
    if (next.length) summaries[key] = next; else delete summaries[key];
    update({ summaries });
  };
  const addFilter = () => {
    const first = fieldsByKey.status || fields[0];
    if (first) update({ filters: [...definition.filters, { id: nextFilterId(definition.filters), field: first.key, operator: 'equals', value: '', unlocked: true }] });
  };

  // ---- save / run / close ----
  const detailsUrl = (id) => `/app/${appId}/reports/${id}`;

  const cleanDefinition = () => wireDefinition(definition);

  const createReport = async (values) => {
    const { data } = await apiClient.post(`/apps/${appId}/reports`, { ...values, folderId: values.folderId || undefined, reportType: kind, definition: cleanDefinition() });
    return data.data;
  };

  const saveExisting = async () => {
    setSaving(true);
    try {
      const { data } = await apiClient.put(`/apps/${appId}/reports/${report.id}`, { ...properties, definition: cleanDefinition() });
      setReport(data.data);
      setDirty(false);
      toast.success(t('reportsSaved', 'Report saved.'));
      return true;
    } catch (err) {
      toast.error(apiErrorText(err, t('reportsSaveFailed', 'Failed to save the report.')));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (isNew) setModal({ mode: 'save' });
    else saveExisting();
  };

  const handleRun = () => {
    if (isNew) {
      setModal({ mode: 'save', then: 'run' });
      return;
    }
    // unsaved changes travel to the details page, which runs them and offers Save there
    navigate(detailsUrl(report.id), dirty ? { state: { definition } } : undefined);
  };

  const submitModal = async (values) => {
    if (modal.mode === 'properties') {
      setProperties(values);
      setDirty(true);
      setModal(null);
      return;
    }
    const created = await createReport(values);
    setModal(null);
    setDirty(false);
    toast.success(t('reportsCreated', 'Report created.'));
    navigate(modal.then === 'run' || modal.mode === 'save-as' ? detailsUrl(created.id) : `${detailsUrl(created.id)}/edit`, { replace: modal.mode === 'save' });
  };

  const close = () => navigate(isNew ? `/app/${appId}/reports` : detailsUrl(report.id));

  // ---- render ----
  const backLink = (
    <Link
      to={isNew || !report ? `/app/${appId}/reports` : detailsUrl(report.id)}
      className="inline-flex w-fit items-center gap-1.5 rounded-[4px] text-[15px] font-semibold text-(--pageheader-title) no-underline hover:text-(--btn-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--field-focus)"
    >
      <ArrowLeft size={18} aria-hidden="true" />
      {isNew ? t('reportsBack', 'Back to Reports') : t('reportsBackToReport', 'Back to the report')}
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
  if (!definition) {
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <p className="text-(--text-secondary)">{t('reportsLoadingOne', 'Loading report...')}</p>
      </div>
    );
  }

  const query = quickFind.trim().toLowerCase();
  const visibleFields = fields.filter((f) => (typeFilter === 'all' || fieldTypeGroup(f.type) === typeFilter)
    && (!query || fieldLabel(f, t).toLowerCase().includes(query) || f.key.includes(query)));
  const groupFields = options?.groupFields || fields.map((f) => ({ key: f.key, label: f.label, type: f.type, granularities: fieldTypeGroup(f.type) === 'date' ? GRANULARITIES : null }));
  const groupFieldByKey = Object.fromEntries(groupFields.map((f) => [f.key, f]));
  const groupOptionsFor = (level) => [{ value: '', label: t('reportsNoneOption', 'None') },
    ...groupFields.filter((f) => level === 0 || f.key !== definition.groupings[0]?.field).map((f) => ({ value: f.key, label: fieldLabel(f, t) }))];
  const run = preview.data;
  const numericColumns = definition.columns.map((key) => fieldsByKey[key]).filter((f) => f && summaryFuncsFor(f.type).length > 0 && fieldTypeGroup(f.type) !== 'text' && fieldTypeGroup(f.type) !== 'boolean');

  return (
    <div className="flex flex-col gap-4">
      {backLink}

      {/* header: type, name, buttons */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {isNew ? (
            <div className="mb-2 max-w-[420px]">
              <AppDropdown
                label={t('reportsReportType', 'Report Type')}
                options={kindsFor(appId).map((value) => ({ value, label: reportKindLabel(value, t) }))}
                value={kind}
                onChange={changeKind}
                helperText={reportKindHint(kind, t)}
                width={260}
              />
            </div>
          ) : (
            <p className="m-0 text-[12px] font-medium uppercase tracking-wide text-(--text-secondary)">
              {t('reportsReportType', 'Report Type')}: {reportKindLabel(kind, t)}
            </p>
          )}
          <h2 className="m-0 mt-0.5 text-[20px] font-semibold text-(--pageheader-title)">
            {properties.name || t('reportsUnsaved', 'Unsaved Report')}
            {dirty && !isNew && <span className="ml-2 text-[12px] font-normal text-(--text-secondary)">{t('reportsUnsavedChanges', '(unsaved changes)')}</span>}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <AppButton size="xs" startIcon={<Save />} onClick={handleSave} disabled={!canSave || saving || (!isNew && !dirty)}
            title={!canSave ? t('reportsOnlyOwner', 'Only the creator can save this report: use Save As.') : undefined}>
            {t('save', 'Save')}
          </AppButton>
          {!isNew && (
            <AppButton size="xs" variant="secondary" onClick={() => setModal({ mode: 'save-as' })}>{t('reportsSaveAs', 'Save As')}</AppButton>
          )}
          <AppButton size="xs" variant="secondary" color="neutral" onClick={() => (dirty ? setConfirmClose(true) : close())}>
            {t('close', 'Close')}
          </AppButton>
          <AppButton size="xs" variant="secondary" color="neutral" startIcon={<Settings2 />} onClick={() => setModal({ mode: 'properties' })}>
            {t('reportsProperties', 'Report Properties')}
          </AppButton>
          <AppButton size="xs" variant="secondary" startIcon={<Play />} onClick={handleRun}>{t('reportsRun', 'Run Report')}</AppButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Fields panel */}
        <aside className="flex max-h-[760px] min-h-[360px] flex-col rounded-lg border border-(--table-border) bg-white" aria-label={t('reportsFields', 'Fields')}>
          <div className="flex flex-col gap-2 border-b border-(--table-border) p-3">
            <h3 className="m-0 text-[14px] font-semibold text-(--pageheader-title)">{t('reportsFields', 'Fields')}</h3>
            <AppSearchInput value={quickFind} onChange={setQuickFind} placeholder={t('reportsQuickFind', 'Quick Find')} width="100%" />
            <div className="flex flex-wrap gap-1" role="group" aria-label={t('reportsFieldType', 'Field type')}>
              {['all', ...FIELD_TYPES].map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={typeFilter === type}
                  onClick={() => setTypeFilter(type)}
                  className={`cursor-pointer rounded border px-2 py-0.5 text-[12px] ${typeFilter === type
                    ? 'border-(--btn-primary) bg-(--btn-primary) text-white'
                    : 'border-(--table-border) bg-white text-(--text-secondary) hover:bg-(--table-hover-bg)'}`}
                >
                  {type === 'all' ? t('all', 'All') : fieldTypeLabel(type, t)}
                </button>
              ))}
            </div>
            <p className="m-0 text-[12px] text-(--text-secondary)">{t('reportsFieldsHint', 'Tick a field, or drag it to the preview, to add it as a column; untick to remove it.')}</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto py-1">
            {fieldsError && <p className="form-error m-3" role="alert">{fieldsError}</p>}
            {FIELD_GROUPS.map((group) => {
              const items = visibleFields.filter((f) => f.group === group);
              if (items.length === 0) return null;
              const open = !collapsed[group];
              return (
                <div key={group}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setCollapsed((c) => ({ ...c, [group]: open }))}
                    className="flex w-full cursor-pointer items-center gap-1 border-0 bg-transparent px-3 py-1.5 text-left text-[12px] font-semibold uppercase tracking-wide text-(--text-secondary) hover:bg-(--table-hover-bg)"
                  >
                    {open ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
                    {fieldGroupLabel(group, t, appName)}
                    <span className="ml-auto font-normal normal-case">{items.length}</span>
                  </button>
                  {open && (
                    <ul className="m-0 list-none p-0">
                      {items.map((f) => {
                        const used = definition.columns.includes(f.key);
                        return (
                          <li key={f.key}>
                            <label
                              draggable
                              onDragStart={(event) => {
                                event.dataTransfer.setData(DRAG_FIELD, f.key);
                                event.dataTransfer.effectAllowed = 'copy';
                              }}
                              title={used ? t('reportsRemoveColumnHint', 'Shown as a column: untick to remove it') : t('reportsAddColumn', 'Add as a column')}
                              className={`flex w-full cursor-pointer items-center gap-2 px-3 py-1 pl-5 text-left text-[13px] hover:bg-(--table-hover-bg) ${used
                                ? 'bg-(--table-hover-bg) font-medium text-(--btn-primary)'
                                : 'bg-transparent text-(--table-text)'}`}
                            >
                              <input
                                type="checkbox"
                                checked={used}
                                onChange={() => (used ? removeColumn(f.key) : addColumn(f.key))}
                                className="m-0 h-3.5 w-3.5 shrink-0 cursor-pointer accent-(--btn-primary)"
                              />
                              <TypeIcon type={f.type} />
                              <span className="truncate">{fieldLabel(f, t)}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            {fields.length > 0 && visibleFields.length === 0 && (
              <p className="m-3 text-[13px] text-(--text-secondary)">{t('reportsNoFields', 'No fields match.')}</p>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          {/* Filters, Show, Time Frame */}
          <section className="flex flex-col gap-3 rounded-lg border border-(--table-border) bg-white p-4" aria-labelledby="report-filters-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="report-filters-title" className="m-0 flex items-center gap-1.5 text-[14px] font-semibold text-(--pageheader-title)">
                <Filter size={16} aria-hidden="true" />
                {t('reportsFilters', 'Filters')}
              </h3>
              <AppButton size="xs" variant="secondary" startIcon={<Plus />} onClick={addFilter} disabled={fields.length === 0}>
                {t('reportsAddFilter', 'Add Filter')}
              </AppButton>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
              <AppDropdown
                label={t('reportsShow', 'Show')}
                options={(options?.showOptions || [{ key: 'all' }, { key: 'mine' }]).map((o) => ({ value: o.key, label: o.label || showLabel(o.key, kind, t) }))}
                value={definition.show}
                onChange={(show) => update({ show })}
              />
            </div>
            <ReportTimeFrame definition={definition} fields={fields} ranges={options?.ranges || ranges} dateFields={options?.dateFields} onChange={update} />
            {definition.filters.length === 0 ? (
              <p className="m-0 text-[13px] text-(--text-secondary)">
                {t('reportsNoFilters', 'No filters: the report lists every row of the time frame. Filters must all match.')}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {definition.filters.map((filter, index) => (
                  <ReportFilterRow
                    key={filter.id || index}
                    index={index}
                    filter={filter}
                    fields={fields}
                    fieldsByKey={fieldsByKey}
                    onChange={(patch) => updateFilter(index, patch)}
                    onRemove={() => removeFilter(index)}
                    t={t}
                  />
                ))}
              </div>
            )}
            {definition.filters.length > 1 && (
              <AppInputField
                label={t('reportsFilterLogic', 'Filter logic')}
                value={definition.filterLogic || ''}
                onChange={(filterLogic) => update({ filterLogic })}
                placeholder="1 AND (2 OR 3)"
                helperText={t('reportsFilterLogicHint', 'Use the filter numbers with AND, OR and brackets. Empty = all filters must match.')}
                inputProps={{ maxLength: 200 }}
              />
            )}
          </section>

          {/* Format, groupings, summaries */}
          <section className="flex flex-col gap-3 rounded-lg border border-(--table-border) bg-white p-4" aria-labelledby="report-format-title">
            <h3 id="report-format-title" className="m-0 text-[14px] font-semibold text-(--pageheader-title)">{t('reportsFormat', 'Format and groupings')}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
              <AppDropdown
                label={t('reportsFormatLabel', 'Format')}
                options={(options?.formats || [{ key: 'tabular' }, { key: 'summary' }]).map((f) => ({ value: f.key, label: f.label || (f.key === 'summary' ? t('reportsFormatSummary', 'Summary') : t('reportsFormatTabular', 'Tabular')) }))}
                value={definition.format || 'tabular'}
                onChange={(format) => update({ format })}
              />
            </div>
            {[0, 1].map((level) => {
              if (level === 1 && !definition.groupings[0]) return null;
              const g = definition.groupings[level];
              const grans = g ? groupFieldByKey[g.field]?.granularities : null;
              return (
                <div key={level} className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  <AppDropdown
                    label={level === 0 ? t('reportsSummarizeBy', 'Summarize information by') : t('reportsThenBy', 'Then by')}
                    searchable
                    options={groupOptionsFor(level)}
                    value={g?.field || ''}
                    onChange={(value) => (value ? setGrouping(level, { field: value, granularity: groupFieldByKey[value]?.granularities ? (groupFieldByKey[value].granularities.includes('day') ? 'day' : groupFieldByKey[value].granularities[0]) : undefined }) : setGrouping(level, null))}
                  />
                  <AppDropdown
                    label={t('reportsGranularity', 'Date grouping')}
                    options={(grans || GRANULARITIES).map((x) => ({ value: x, label: granularityLabel(x, t) }))}
                    value={g?.granularity || 'day'}
                    disabled={!g || !grans}
                    onChange={(granularity) => setGrouping(level, { granularity })}
                  />
                  <AppDropdown
                    label={t('reportsGroupSort', 'Group order')}
                    options={[{ value: 'asc', label: t('reportsAscending', 'Ascending') }, { value: 'desc', label: t('reportsDescending', 'Descending') }]}
                    value={g?.sort || 'asc'}
                    disabled={!g}
                    onChange={(sort) => setGrouping(level, { sort })}
                  />
                </div>
              );
            })}
            {definition.groupings.length > 0 && (
              <div className="flex flex-wrap gap-4">
                <AppToggle checked={definition.showDetails !== false} onChange={(showDetails) => update({ showDetails })} label={t('reportsShowDetailsOpt', 'Show details')} />
                <AppToggle checked={definition.subtotals !== false} onChange={(subtotals) => update({ subtotals })} label={t('reportsSubtotals', 'Subtotals')} />
                <AppToggle checked={definition.grandTotal !== false} onChange={(grandTotal) => update({ grandTotal })} label={t('reportsGrandTotalOpt', 'Grand total')} />
              </div>
            )}
            {numericColumns.length > 0 && (
              <div className="flex flex-col gap-1">
                <p className="m-0 text-[13px] font-semibold text-(--pageheader-title)">{t('reportsColumnSummaries', 'Column summaries')}</p>
                {numericColumns.map((f) => (
                  <div key={f.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
                    <span className="w-[200px] truncate text-(--table-text)">{fieldLabel(f, t)}</span>
                    {summaryFuncsFor(f.type).map((fn) => (
                      <label key={fn} className="flex cursor-pointer items-center gap-1 text-(--text-secondary)">
                        <input
                          type="checkbox"
                          className="m-0 h-3.5 w-3.5 cursor-pointer accent-(--btn-primary)"
                          checked={(definition.summaries[f.key] || []).includes(fn)}
                          onChange={(event) => setSummary(f.key, fn, event.target.checked)}
                        />
                        {summaryLabel(fn, t)}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Columns: order */}
          <section className="flex flex-col gap-2 rounded-lg border border-(--table-border) bg-white p-4" aria-labelledby="report-columns-title">
            <h3 id="report-columns-title" className="m-0 text-[14px] font-semibold text-(--pageheader-title)">
              {t('reportsColumnOrder', 'Columns (order)')}
            </h3>
            {definition.columns.length === 0 ? (
              <p className="m-0 text-[13px] text-(--text-secondary)">{t('reportsNoColumns', 'Add at least one column: tick a field or drag it here.')}</p>
            ) : (
              <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
                {definition.columns.map((key, index) => (
                  <li key={key} className="flex items-center gap-1 rounded border border-(--table-border) bg-(--table-hover-bg) py-0.5 pr-1 pl-2 text-[12px]">
                    <span className="text-(--text-secondary)">{index + 1}.</span>
                    {fieldLabel(fieldsByKey[key] || { key, label: key }, t)}
                    <button type="button" className="cursor-pointer border-0 bg-transparent p-0.5 disabled:cursor-not-allowed disabled:opacity-40" disabled={index === 0}
                      aria-label={t('reportsMoveLeft', 'Move earlier')} onClick={() => moveColumn(index, -1)}><ArrowUp size={12} /></button>
                    <button type="button" className="cursor-pointer border-0 bg-transparent p-0.5 disabled:cursor-not-allowed disabled:opacity-40" disabled={index === definition.columns.length - 1}
                      aria-label={t('reportsMoveRight', 'Move later')} onClick={() => moveColumn(index, 1)}><ArrowDown size={12} /></button>
                    <button type="button" className="cursor-pointer border-0 bg-transparent p-0.5" aria-label={t('reportsRemoveColumn', 'Remove column')} onClick={() => removeColumn(key)}><X size={12} /></button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Preview: grouping, sort, first rows; a field dropped here becomes the last column */}
          <section
            aria-labelledby="report-preview-title"
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes(DRAG_FIELD)) {
                event.preventDefault();
                setDropActive(true);
              }
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setDropActive(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDropActive(false);
              addColumn(event.dataTransfer.getData(DRAG_FIELD));
            }}
            className={`flex flex-col gap-3 rounded-lg border bg-white p-4 ${dropActive ? 'border-dashed border-(--btn-primary)' : 'border-(--table-border)'}`}
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 id="report-preview-title" className="m-0 text-[14px] font-semibold text-(--pageheader-title)">
                {t('reportsPreview', 'Preview')}
                <span className="ml-2 text-[12px] font-normal text-(--text-secondary)">
                  {t('reportsColumnCount', '{count} column(s)').replace('{count}', String(definition.columns.length))}
                </span>
              </h3>
              <div className="flex flex-wrap items-end gap-3">
                <AppDropdown
                  label={t('reportsSortBy', 'Sort by')}
                  searchable
                  options={[{ value: '', label: t('reportsSortDefault', 'Default') }, ...fields.map((f) => ({ value: f.key, label: fieldLabel(f, t) }))]}
                  value={definition.sortBy || ''}
                  onChange={(value) => update({ sortBy: value || null })}
                  width={200}
                />
                <AppDropdown
                  label={t('reportsSortOrder', 'Order')}
                  options={[{ value: 'asc', label: t('reportsAscending', 'Ascending') }, { value: 'desc', label: t('reportsDescending', 'Descending') }]}
                  value={definition.sortDir}
                  onChange={(sortDir) => update({ sortDir })}
                  disabled={!definition.sortBy}
                  width={140}
                />
                <AppButton size="xs" variant="tertiary" color="danger" onClick={() => update({ columns: [] })} disabled={definition.columns.length === 0}>
                  {t('reportsRemoveAllColumns', 'Remove All Columns')}
                </AppButton>
              </div>
            </div>

            <ReportResultTable
              result={run}
              appId={appId}
              loading={preview.loading && !preview.error}
              error={preview.error || undefined}
              emptyMessage={t('reportsNoResultsPreview', 'No rows match the filters and time frame.')}
            />
            {run && (
              <p className="m-0 flex items-center gap-1 text-[12px] text-(--text-secondary)">
                {t('reportsPreviewCount', 'Showing the first {shown} of {total} row(s).')
                  .replace('{shown}', String(Math.min(PREVIEW_ROWS, run.totalItems)))
                  .replace('{total}', String(run.totalItems))}
              </p>
            )}
          </section>
        </div>
      </div>

      {modal && (
        <ReportPropertiesModal
          mode={modal.mode}
          folders={folders}
          initial={modal.mode === 'save-as'
            ? { ...properties, name: t('reportsCopyOf', 'Copy of {name}').replace('{name}', properties.name) }
            : properties}
          onClose={() => setModal(null)}
          onSubmit={submitModal}
        />
      )}
      {confirmClose && (
        <AppConfirmDialog
          title={t('reportsDiscardTitle', 'Discard changes?')}
          message={t('reportsDiscardText', 'The changes to this report are not saved.')}
          confirmLabel={t('reportsDiscard', 'Discard')}
          onConfirm={close}
          onClose={() => setConfirmClose(false)}
        />
      )}
    </div>
  );
};

export default ReportBuilder;
