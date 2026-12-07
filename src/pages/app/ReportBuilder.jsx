import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Calendar, ChevronDown, ChevronRight, ChevronUp, Filter, Hash, Play, Plus, Save, Settings2, ToggleLeft, Type,
} from 'lucide-react';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import AppButton from '../../components/AppButton';
import AppDropdown from '../../components/AppDropdown';
import AppInputField from '../../components/AppInputField';
import AppSearchInput from '../../components/AppSearchInput';
import AppTable, { AppTableActionButton } from '../../components/AppTable';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import ReportPropertiesModal from '../../components/ReportPropertiesModal';
import ReportTimeFrame from '../../components/ReportTimeFrame';
import {
  FIELD_GROUPS, FIELD_TYPES, apiErrorText, fieldGroupLabel, fieldLabel, fieldTypeGroup, fieldTypeLabel, formatCell, fullDefinition,
  REPORT_KINDS, newDefinition, operatorLabel, operatorNeedsValue, operatorsFor, reportKindHint, reportKindLabel, showLabel,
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

const FilterRow = ({ filter, fields, fieldsByKey, onChange, onRemove, t }) => {
  const field = fieldsByKey[filter.field];
  const type = field?.type || 'text';
  const operators = operatorsFor(type);
  const placeholder = {
    date: 'YYYY-MM-DD', number: '0',
  }[fieldTypeGroup(type)] || t('reportsValueHint', 'Value (commas separate several)');

  return (
    <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto]">
      <AppDropdown
        label={t('reportsField', 'Field')}
        searchable
        options={fields.map((f) => ({ value: f.key, label: fieldLabel(f, t) }))}
        value={filter.field}
        onChange={(key) => {
          const nextType = fieldsByKey[key]?.type || 'text';
          onChange({ field: key, operator: operatorsFor(nextType).includes(filter.operator) ? filter.operator : 'equals', value: '' });
        }}
      />
      <AppDropdown
        label={t('reportsOperator', 'Operator')}
        options={operators.map((op) => ({ value: op, label: operatorLabel(op, t) }))}
        value={filter.operator}
        onChange={(operator) => onChange({ operator })}
      />
      {fieldTypeGroup(type) === 'boolean' && operatorNeedsValue(filter.operator) ? (
        <AppDropdown
          label={t('reportsValue', 'Value')}
          options={[{ value: 'true', label: t('yes', 'Yes') }, { value: 'false', label: t('no', 'No') }]}
          value={filter.value}
          onChange={(value) => onChange({ value })}
        />
      ) : (
        <AppInputField
          label={t('reportsValue', 'Value')}
          value={operatorNeedsValue(filter.operator) ? filter.value : ''}
          onChange={(value) => onChange({ value })}
          placeholder={placeholder}
          disabled={!operatorNeedsValue(filter.operator)}
          inputProps={{ maxLength: 2000 }}
        />
      )}
      <div className="flex h-8 items-center px-1">
        <AppTableActionButton icon="delete" label={t('reportsRemoveFilter', 'Remove filter')} onClick={onRemove} />
      </div>
    </div>
  );
};

const ReportBuilder = () => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const navigate = useNavigate();
  const { appId, appName } = useOutletContext() || {};
  const { reportId } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = !reportId;
  const initialKind = searchParams.get('type') === 'invoice-history' ? 'invoice-history' : 'invoices';

  const [report, setReport] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [kind, setKind] = useState(isNew ? initialKind : null);
  const [definition, setDefinition] = useState(isNew ? newDefinition(initialKind) : null);
  const [properties, setProperties] = useState({ name: '', description: '', isPublic: false });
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
        setProperties({ name: data.name, description: data.description || '', isPublic: data.isPublic });
        setDirty(false);
      })
      .catch((err) => alive && setLoadError(err.response?.status === 404
        ? t('reportsNotFound', 'This report does not exist or is private.')
        : apiErrorText(err, t('reportsLoadOneFailed', 'Failed to load the report.'))));
    return () => { alive = false; };
  }, [appId, reportId, isNew, t]);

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
      apiClient.post(`/apps/${appId}/reports/preview`, { reportType: kind, definition, page: 1, limit: PREVIEW_ROWS })
        .then(({ data }) => alive && setPreview({ loading: false, error: null, data }))
        .catch((err) => alive && setPreview({ loading: false, error: apiErrorText(err, t('reportsPreviewFailed', 'The preview could not run.')), data: null }));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appId, kind, definition, t]);

  const fieldsByKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const canSave = isNew || report?.isOwner;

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
  const removeFilter = (index) => update({ filters: definition.filters.filter((_, i) => i !== index) });
  const addFilter = () => {
    const first = fieldsByKey.status || fields[0];
    if (first) update({ filters: [...definition.filters, { field: first.key, operator: 'equals', value: '' }] });
  };

  // ---- save / run / close ----
  const detailsUrl = (id) => `/app/${appId}/reports/${id}`;

  const createReport = async (values) => {
    const { data } = await apiClient.post(`/apps/${appId}/reports`, { ...values, reportType: kind, definition });
    return data.data;
  };

  const saveExisting = async () => {
    setSaving(true);
    try {
      const { data } = await apiClient.put(`/apps/${appId}/reports/${report.id}`, { ...properties, definition });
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
  const groupOptions = [{ value: '', label: t('reportsNoneOption', 'None') }, ...fields.map((f) => ({ value: f.key, label: fieldLabel(f, t) }))];
  const run = preview.data;
  const previewColumns = (run?.columns || []).map((c) => ({
    key: c.key,
    label: fieldLabel(c, t),
    render: (row) => formatCell(row[c.key], c.type, t),
  }));
  const groupKey = run?.groupBy?.key;
  const groupHeader = groupKey ? (row, i) => {
    if (i > 0 && run.data[i - 1][groupKey] === row[groupKey]) return null;
    const count = run.groups?.find((g) => g.value === row[groupKey])?.count;
    const value = formatCell(row[groupKey], run.groupBy.type, t) || t('reportsEmptyValue', '(empty)');
    return `${fieldLabel(run.groupBy, t)}: ${value}${count !== undefined ? ` (${count})` : ''}`;
  } : undefined;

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
                options={REPORT_KINDS.map((value) => ({ value, label: reportKindLabel(value, t) }))}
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
                options={['all', 'mine'].map((value) => ({ value, label: showLabel(value, kind, t) }))}
                value={definition.show}
                onChange={(show) => update({ show })}
              />
            </div>
            <ReportTimeFrame definition={definition} fields={fields} onChange={update} />
            {definition.filters.length === 0 ? (
              <p className="m-0 text-[13px] text-(--text-secondary)">
                {t('reportsNoFilters', 'No filters: the report lists every row of the time frame. Filters must all match.')}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {definition.filters.map((filter, index) => (
                  <FilterRow
                    key={index}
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
                  label={t('reportsSummarizeBy', 'Summarize information by')}
                  searchable
                  options={groupOptions}
                  value={definition.groupBy || ''}
                  onChange={(value) => update({ groupBy: value || null })}
                  width={220}
                />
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

            <AppTable
              columns={previewColumns.length ? previewColumns : [{ key: 'none', label: '' }]}
              rows={run?.data || []}
              rowKey={(row) => JSON.stringify(row)}
              loading={preview.loading && !preview.error}
              error={preview.error || undefined}
              emptyMessage={t('reportsNoResultsPreview', 'No rows match the filters and time frame.')}
              groupHeader={groupHeader}
            />
            {run && (
              <p className="m-0 flex items-center gap-1 text-[12px] text-(--text-secondary)">
                {definition.sortBy && (definition.sortDir === 'desc' ? <ChevronDown size={12} aria-hidden="true" /> : <ChevronUp size={12} aria-hidden="true" />)}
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
