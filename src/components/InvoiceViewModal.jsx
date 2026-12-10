import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient } from '../services/network.service';
import { LanguageContext } from '../context/LanguageContext';
import AppModal from './AppModal';
import AppButton from './AppButton';
import AppDropdown from './AppDropdown';
import AppInputField from './AppInputField';
import AppSearchInput from './AppSearchInput';
import AppToggle from './AppToggle';
import ReportFilterRow from './ReportFilterRow';
import { FIELD_GROUPS, apiErrorText, fieldGroupLabel, fieldLabel } from '../pages/app/reportsUi';

const FIXED_COLUMN = 'invoice_code';
const MAX_FILTERS = 30;

/**
 * New View / Edit View of the invoice list "View" filter: name, Public, Show (all / mine), the columns (a checkbox per field of the
 * app's invoice catalog, GET /apps/:appId/reports/fields?type=invoices; Invoice ID always first), filters (all must match) and the sort.
 * Saves with POST /apps/:appId/invoice-views (new, or a copy of the built-in view) or PUT .../:viewId (the creator's own view).
 * Props: appId, appName, view (null = new; the built-in "All Invoices" or a view of someone else = new, starting from its definition),
 * onClose, onSaved(view). An API error (e.g. the name is already used) is shown in the modal.
 */
const InvoiceViewModal = ({ appId, appName, view, onClose, onSaved }) => {
  const { t } = useContext(LanguageContext);
  const editing = !!view?.id && view.isOwner;
  const start = view?.definition || {};
  const [name, setName] = useState(editing ? view.name : '');
  const [isPublic, setIsPublic] = useState(editing ? !!view.isPublic : false);
  const [show, setShow] = useState(start.show || 'all');
  const [columns, setColumns] = useState(() => {
    const cols = (start.columns || []).filter((c) => c !== FIXED_COLUMN);
    return [FIXED_COLUMN, ...cols];
  });
  const [filters, setFilters] = useState(start.filters || []);
  const [sortBy, setSortBy] = useState(start.sortBy || '');
  const [sortDir, setSortDir] = useState(start.sortDir || 'asc');
  const [fields, setFields] = useState([]);
  const [fieldsError, setFieldsError] = useState('');
  const [fieldsLoading, setFieldsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient.get(`/apps/${appId}/reports/fields`, { params: { type: 'invoices' } })
      .then((r) => active && setFields(r.data?.data || []))
      .catch((err) => active && setFieldsError(apiErrorText(err, t('invoiceViewFieldsFailed', 'The fields could not be loaded.'))))
      .finally(() => active && setFieldsLoading(false));
    return () => {
      active = false;
    };
    // the translation is not a dependency of the load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId]);

  const fieldsByKey = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, f])), [fields]);
  const needle = query.trim().toLowerCase();
  const visible = fields.filter((f) => !needle || fieldLabel(f, t).toLowerCase().includes(needle) || f.key.includes(needle));

  const toggleColumn = (key) => {
    if (key === FIXED_COLUMN) return;
    setColumns((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
  };

  const addFilter = () => {
    const first = fieldsByKey.status ? 'status' : fields[0]?.key;
    if (first) setFilters((cur) => [...cur, { field: first, operator: 'equals', value: '' }]);
  };

  const submit = async () => {
    if (!name.trim()) {
      setError(t('invoiceViewNameRequired', 'Enter a view name.'));
      return;
    }
    setBusy(true);
    setError('');
    const body = {
      name: name.trim(),
      isPublic,
      definition: {
        ...start,
        columns,
        filters,
        show,
        sortBy: sortBy || null,
        sortDir,
      },
    };
    delete body.definition.groupBy;
    delete body.definition.search;
    try {
      const r = editing
        ? await apiClient.put(`/apps/${appId}/invoice-views/${view.id}`, body)
        : await apiClient.post(`/apps/${appId}/invoice-views`, body);
      onSaved(r.data.data);
    } catch (err) {
      setError(apiErrorText(err, t('invoiceViewSaveFailed', 'The view could not be saved.')));
    } finally {
      setBusy(false);
    }
  };

  const sortOptions = [
    { value: '', label: t('invoiceViewSortDefault', 'Default (Reception Date)') },
    ...columns.map((key) => ({ value: key, label: fieldLabel(fieldsByKey[key] || { key, label: key }, t) })),
  ];

  return (
    <AppModal
      width={880}
      title={editing ? t('invoiceViewEdit', 'Edit View') : t('invoiceViewNew', 'New View')}
      subtitle={t('invoiceViewSubtitle', 'Choose the columns and the filters of the invoice list.')}
      onClose={busy ? undefined : onClose}
      footer={(
        <>
          <AppButton color="neutral" size="sm" onClick={onClose} disabled={busy}>{t('cancel', 'Cancel')}</AppButton>
          <AppButton size="sm" onClick={submit} disabled={busy || fieldsLoading || !!fieldsError}>{t('save', 'Save')}</AppButton>
        </>
      )}
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
          <AppInputField
            label={t('invoiceViewName', 'View Name')}
            value={name}
            onChange={setName}
            placeholder={t('invoiceViewNamePlaceholder', 'e.g. My pending invoices')}
            inputProps={{ maxLength: 100 }}
            error={!!error && !name.trim()}
          />
          <AppDropdown
            label={t('reportsShow', 'Show')}
            options={[
              { value: 'all', label: t('invoiceViewShowAll', 'All invoices') },
              { value: 'mine', label: t('invoiceViewShowMine', 'My invoices') },
            ]}
            value={show}
            onChange={setShow}
          />
          <div className="flex h-8 items-center">
            <AppToggle checked={isPublic} onChange={setIsPublic} label={t('invoiceViewPublic', 'Public (every user of the app)')} />
          </div>
        </div>

        {error && <div role="alert" className="form-error">{error}</div>}

        <section className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-[14px] font-semibold">{t('invoiceViewColumns', 'Columns')}</h3>
              <span className="text-[12px] text-(--text-secondary)">
                {t('invoiceViewColumnsCount', '{count} selected').replace('{count}', String(columns.length))}
              </span>
            </div>
            <AppSearchInput value={query} onChange={setQuery} placeholder={t('reportsQuickFind', 'Quick Find')} />
            <div className="max-h-[320px] overflow-y-auto rounded-lg border border-(--table-border) p-2">
              {fieldsLoading && <div className="p-2 text-[13px] text-(--text-secondary)">{t('loading', 'Loading...')}</div>}
              {fieldsError && <div role="alert" className="form-error p-2">{fieldsError}</div>}
              {!fieldsLoading && !fieldsError && visible.length === 0 && (
                <div className="p-2 text-[13px] text-(--text-secondary)">{t('invoiceViewNoFields', 'No fields match.')}</div>
              )}
              {FIELD_GROUPS.map((group) => {
                const list = visible.filter((f) => f.group === group);
                if (!list.length) return null;
                return (
                  <div key={group} className="mb-2">
                    <div className="px-1 py-1 text-[11px] font-semibold uppercase tracking-wide text-(--text-secondary)">
                      {fieldGroupLabel(group, t, appName)}
                    </div>
                    {list.map((f) => {
                      const fixed = f.key === FIXED_COLUMN;
                      return (
                        <label
                          key={f.key}
                          className={`flex items-center gap-2 rounded px-1 py-[3px] text-[13px] hover:bg-(--table-hover-bg) ${fixed ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
                        >
                          <input
                            type="checkbox"
                            checked={columns.includes(f.key)}
                            disabled={fixed}
                            onChange={() => toggleColumn(f.key)}
                            className="m-0 h-3.5 w-3.5 shrink-0 accent-(--btn-primary)"
                          />
                          <span className="truncate">{fieldLabel(f, t)}</span>
                        </label>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-[14px] font-semibold">{t('reportsFilters', 'Filters')}</h3>
              <AppButton
                variant="secondary"
                size="xs"
                startIcon={<Plus size={14} />}
                onClick={addFilter}
                disabled={!fields.length || filters.length >= MAX_FILTERS}
              >
                {t('reportsAddFilter', 'Add Filter')}
              </AppButton>
            </div>
            {filters.length === 0 ? (
              <div className="rounded-lg border border-dashed border-(--table-border) p-4 text-center text-[13px] text-(--text-secondary)">
                {t('invoiceViewNoFilters', 'No filters: every invoice is listed.')}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filters.map((filter, index) => (
                  <ReportFilterRow
                    // filters have no id; the position is their identity while the modal is open
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                    filter={filter}
                    fields={fields}
                    fieldsByKey={fieldsByKey}
                    t={t}
                    onChange={(change) => setFilters((cur) => cur.map((f, i) => (i === index ? { ...f, ...change } : f)))}
                    onRemove={() => setFilters((cur) => cur.filter((_, i) => i !== index))}
                  />
                ))}
              </div>
            )}

            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AppDropdown label={t('invoiceViewSortBy', 'Sort By')} options={sortOptions} value={sortBy} onChange={setSortBy} />
              <AppDropdown
                label={t('invoiceViewSortDirection', 'Order')}
                options={[
                  { value: 'asc', label: t('reportsAscending', 'Ascending') },
                  { value: 'desc', label: t('reportsDescending', 'Descending') },
                ]}
                value={sortDir}
                onChange={setSortDir}
              />
            </div>
          </div>
        </section>
      </div>
    </AppModal>
  );
};

export default InvoiceViewModal;
