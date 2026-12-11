import React, { useContext, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { LanguageContext } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { createConfig, updateConfig, deactivateConfig } from '../../../services/workflow.service';
import AppButton from '../../../components/AppButton';
import AppTable, { AppTableActionButton } from '../../../components/AppTable';
import AppTableToolbar from '../../../components/AppTableToolbar';
import AppSearchInput from '../../../components/AppSearchInput';
import AppStatusBadge from '../../../components/AppStatusBadge';
import AppPager from '../../../components/AppPager';
import AppModal from '../../../components/AppModal';
import AppConfirmDialog from '../../../components/AppConfirmDialog';
import AppInputField from '../../../components/AppInputField';
import AppDropdown from '../../../components/AppDropdown';
import AppToggle from '../../../components/AppToggle';
import { apiErrorText, useWorkflowList } from './workflowHooks';

/*
 * One generic list + create / edit modal + deactivate tab for the workflow configuration kinds
 * (teams, roles, states, transitions, field-access). Business rules stay on the server; this only sends what the contract allows.
 *
 * kind         path segment under /apps/:appId/workflow
 * columns      [{ key, label, render? }] shown before the Status and Actions columns
 * fields       form definition: { key, label, type: text|number|select|multiselect|toggle|csv|json, options?, required?, helper?, visibleWhen?(values) }
 *               a field with visibleWhen that answers false is hidden and sent as its empty / default value (toggle: false)
 * serverPaged  the list endpoint returns { data, totalItems, totalPages, page, limit } (transitions, field-access); else paged here
 * serverSearch the endpoint has a `search` query param
 * searchKeys   row keys searched on the client for unpaged lists
 * extraParams  extra query params (filters of the tab); filters = the filter controls shown in the toolbar
 */

const emptyValue = (field) => {
  if (field.type === 'toggle') return field.default ?? true;
  if (field.type === 'multiselect' || field.type === 'csv') return [];
  return field.default ?? '';
};

const toFormValue = (field, row) => {
  const raw = row?.[field.key];
  if (row === null || row === undefined) return emptyValue(field);
  if (field.type === 'csv') return (raw || []).join(', ');
  if (field.type === 'json') return raw && Object.keys(raw).length ? JSON.stringify(raw) : '';
  if (field.type === 'multiselect') return raw || [];
  if (field.type === 'toggle') return raw ?? true;
  return raw ?? '';
};

// form value -> API value; undefined = leave out
const toApiValue = (field, value, isEdit) => {
  switch (field.type) {
    case 'toggle': return Boolean(value);
    case 'number': return value === '' || value === null ? (isEdit ? undefined : undefined) : Number(value);
    case 'csv': {
      const list = String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
      return list.length || isEdit ? list : undefined;
    }
    case 'json': {
      const text = String(value || '').trim();
      return text ? JSON.parse(text) : (isEdit ? {} : undefined);
    }
    case 'multiselect': return (value || []).length || isEdit ? value : undefined;
    default: {
      if (value === '' || value === null || value === undefined) return isEdit && !field.required ? null : undefined;
      return typeof value === 'string' ? value.trim() : value;
    }
  }
};

const FieldInput = ({ field, value, onChange, error }) => {
  const { t } = useContext(LanguageContext);
  if (field.type === 'toggle') {
    return <AppToggle checked={Boolean(value)} onChange={onChange} label={field.label} />;
  }
  if (field.type === 'select' || field.type === 'multiselect') {
    const options = field.type === 'select' && !field.required
      ? [{ value: '', label: t('wfNone', 'None') }, ...(field.options || [])]
      : field.options || [];
    return (
      <AppDropdown label={field.label} options={options} value={value} onChange={onChange}
        multiple={field.type === 'multiselect'} searchable error={Boolean(error)} helperText={error || field.helper} />
    );
  }
  return (
    <AppInputField label={field.label} value={value} onChange={onChange} error={Boolean(error)} helperText={error || field.helper}
      type={field.type === 'number' ? 'number' : 'text'} multiline={field.type === 'json'} rows={2} />
  );
};

const WorkflowCrudTab = ({
  appId, kind, columns, fields, serverPaged = false, serverSearch = false, searchKeys = [], extraParams = {}, filters = null,
  addLabel, emptyMessage, entityLabel, canCreate = true
}) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [form, setForm] = useState(null); // { row|null, values }
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmRow, setConfirmRow] = useState(null);

  const params = useMemo(() => {
    const p = { includeInactive: showInactive, ...extraParams };
    if (serverPaged) { p.page = page; p.limit = limit; }
    if (serverSearch && search.trim()) p.search = search.trim();
    return p;
  }, [showInactive, extraParams, serverPaged, serverSearch, page, limit, search]);

  const { rows, meta, loading, error, reload } = useWorkflowList(appId, kind, params);

  const visibleRows = useMemo(() => {
    if (serverPaged) return rows;
    const q = search.trim().toLowerCase();
    const filtered = q ? rows.filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q))) : rows;
    return filtered;
  }, [rows, serverPaged, search, searchKeys]);

  const pagedRows = serverPaged ? visibleRows : visibleRows.slice((page - 1) * limit, page * limit);
  const totalItems = serverPaged ? meta?.totalItems ?? 0 : visibleRows.length;
  const totalPages = serverPaged ? meta?.totalPages ?? 1 : Math.max(1, Math.ceil(visibleRows.length / limit));

  const openForm = (row) => {
    setFormError('');
    setForm({ row, values: Object.fromEntries(fields.map((f) => [f.key, toFormValue(f, row)])) });
  };

  const setValue = (key, value) => setForm((f) => ({ ...f, values: { ...f.values, [key]: value } }));

  const isShown = (f, values) => !f.visibleWhen || f.visibleWhen(values);

  const save = async () => {
    const isEdit = Boolean(form.row);
    const values = Object.fromEntries(fields.map((f) => [f.key, isShown(f, form.values) ? form.values[f.key] : emptyValue(f)]));
    const missing = fields.find((f) => isShown(f, form.values) && f.required && (values[f.key] === '' || values[f.key] === null || (Array.isArray(values[f.key]) && !values[f.key].length)));
    if (missing) { setFormError(t('wfRequiredField', { field: missing.label })); return; }
    const body = {};
    try {
      fields.forEach((f) => {
        const next = toApiValue(f, values[f.key], isEdit);
        if (next === undefined) return;
        if (isEdit && JSON.stringify(next) === JSON.stringify(f.type === 'csv' || f.type === 'json' ? toApiValue(f, toFormValue(f, form.row), true) : form.row[f.key] ?? null)) return;
        body[f.key] = next;
      });
    } catch {
      setFormError(t('wfInvalidJson', 'A JSON field is not valid JSON.'));
      return;
    }
    if (isEdit && !Object.keys(body).length) { setForm(null); return; }
    setSaving(true);
    setFormError('');
    try {
      const res = isEdit ? await updateConfig(appId, kind, form.row.id, body) : await createConfig(appId, kind, body);
      toast.success(res?.message || t('wfSaved', 'Saved'));
      setForm(null);
      reload();
    } catch (err) {
      setFormError(apiErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    const res = await deactivateConfig(appId, kind, confirmRow.id); // errors show inside the dialog
    toast.success(res?.message || t('wfDeactivated', 'Deactivated'));
    setConfirmRow(null);
    reload();
  };

  const reactivate = async (row) => {
    try {
      const res = await updateConfig(appId, kind, row.id, { isActive: true });
      toast.success(res?.message || t('wfSaved', 'Saved'));
      reload();
    } catch (err) {
      toast.error(apiErrorText(err));
    }
  };

  const tableColumns = [
    ...columns,
    { key: 'isActive', label: t('status', 'Status'), width: 110,
      render: (row) => <AppStatusBadge tone={row.isActive ? 'success' : 'neutral'}>{row.isActive ? t('active', 'Active') : t('inactive', 'Inactive')}</AppStatusBadge> },
    { key: 'actions', label: t('actions', 'Actions'), align: 'center', width: 150, pin: 'right',
      render: (row) => (
        <div className="flex justify-center gap-3">
          <AppTableActionButton icon="edit" label={t('edit', 'Edit')} onClick={() => openForm(row)} />
          {row.isActive
            ? <AppTableActionButton icon="delete" label={t('wfDeactivate', 'Deactivate')} onClick={() => setConfirmRow(row)} />
            : <AppButton variant="tertiary" size="xs" onClick={() => reactivate(row)}>{t('wfReactivate', 'Reactivate')}</AppButton>}
        </div>
      ) }
  ];

  return (
    <div>
      <AppTableToolbar className="mb-3"
        search={<AppSearchInput value={search} onChange={(text) => { setSearch(text); setPage(1); }} />}
        filters={(
          <>
            {filters}
            <AppToggle checked={showInactive} onChange={(v) => { setShowInactive(v); setPage(1); }} label={t('wfShowInactive', 'Show inactive')} />
          </>
        )}
        actions={canCreate ? <AppButton size="xs" startIcon={<Plus />} onClick={() => openForm(null)}>{addLabel}</AppButton> : null} />
      <AppTable columns={tableColumns} rows={pagedRows} rowKey="id" loading={loading} error={error}
        emptyMessage={search.trim() ? t('wfNoMatch', 'No results match your search.') : (emptyMessage || t('wfEmpty', 'Nothing configured yet.'))}
        footer={(
          <AppPager page={page} limit={limit} totalItems={totalItems} totalPages={totalPages} loading={loading}
            onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} />
        )} />

      {form && (
        <AppModal width={560} title={form.row ? t('wfEditTitle', { item: entityLabel }) : addLabel} onClose={() => !saving && setForm(null)}
          footer={(
            <>
              <AppButton color="neutral" size="sm" disabled={saving} onClick={() => setForm(null)}>{t('cancel', 'Cancel')}</AppButton>
              <AppButton size="sm" disabled={saving} onClick={save}>{saving ? t('saving', 'Saving...') : t('save', 'Save')}</AppButton>
            </>
          )}>
          <div className="flex flex-col gap-4">
            {fields.filter((f) => isShown(f, form.values)).map((f) => (
              <FieldInput key={f.key} field={f} value={form.values[f.key]} onChange={(v) => setValue(f.key, v)} />
            ))}
            {formError && <p role="alert" className="m-0 text-sm text-(--field-error)">{formError}</p>}
          </div>
        </AppModal>
      )}
      {confirmRow && (
        <AppConfirmDialog title={t('wfDeactivateTitle', { item: entityLabel })}
          message={t('wfDeactivateMessage', 'This only deactivates the entry; it can be re-activated later.')}
          confirmLabel={t('wfDeactivate', 'Deactivate')} onConfirm={deactivate} onClose={() => setConfirmRow(null)} />
      )}
    </div>
  );
};

export default WorkflowCrudTab;
