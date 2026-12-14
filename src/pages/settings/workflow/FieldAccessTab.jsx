import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { LanguageContext } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { createConfig, deactivateConfig, listConfig, updateConfig } from '../../../services/workflow.service';
import AppButton from '../../../components/AppButton';
import AppTable from '../../../components/AppTable';
import AppTableToolbar from '../../../components/AppTableToolbar';
import AppDropdown from '../../../components/AppDropdown';
import AppInputField from '../../../components/AppInputField';
import AppStatusBadge from '../../../components/AppStatusBadge';
import WorkflowCrudTab from './WorkflowCrudTab';
import { apiErrorText, useWorkflowList } from './workflowHooks';

const MAX_PAGES = 20;
const ANY = '__any__';
const ACCESS = ['EDITABLE', 'READ_ONLY', 'HIDDEN', 'REQUIRED'];
const hasCondition = (rule) => Boolean(rule.condition && Object.keys(rule.condition).length);

/*
 * Two views of the same rules. "Rules" is the full list with condition / source / provisional / REQUIRED (create, edit, deactivate, filters);
 * "Grid" is the quick field x role editor and only handles rules WITHOUT a condition (a conditional rule is edited in the list).
 *
 * Grid: field x role grid for one screen and one status (or "any status"). A cell is the rule for (field, role, status):
 * EDITABLE / READ_ONLY / HIDDEN, or "no rule" (the server treats an unlisted field as READ_ONLY). The contract has no field catalog,
 * so the rows are the field keys that already have a rule for this screen, plus field keys the admin adds by hand.
 */
const FieldAccessGrid = ({ appId, view }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const roles = useWorkflowList(appId, 'roles', {}).rows;
  const states = useWorkflowList(appId, 'states', {}).rows;
  const [screen, setScreen] = useState('invoice_details');
  const [stateId, setStateId] = useState(ANY);
  const [extraKeys, setExtraKeys] = useState([]);
  const [newKey, setNewKey] = useState('');
  const [data, setData] = useState({ rules: [], loading: true, error: '' });
  const [tick, setTick] = useState(0);
  const [busyCell, setBusyCell] = useState('');

  useEffect(() => {
    let cancelled = false;
    setData((d) => ({ ...d, loading: true, error: '' }));
    (async () => {
      try {
        const rules = [];
        let page = 1;
        let totalPages = 1;
        do {
          const res = await listConfig(appId, 'field-access', { screen: screen.trim(), includeInactive: true, page, limit: 200 });
          rules.push(...(res?.data || []));
          totalPages = res?.totalPages || 1;
          page += 1;
        } while (page <= totalPages && page <= MAX_PAGES);
        if (!cancelled) setData({ rules, loading: false, error: '' });
      } catch (err) {
        if (!cancelled) setData({ rules: [], loading: false, error: apiErrorText(err) });
      }
    })();
    return () => { cancelled = true; };
  }, [appId, screen, tick]);

  const wantedState = stateId === ANY ? null : stateId;
  const scoped = useMemo(() => data.rules.filter((r) => (r.stateId || null) === wantedState && !hasCondition(r)), [data.rules, wantedState]);
  // the list carries inactive rules too: a deactivated rule still exists, so setting the cell again re-activates it (a new rule would answer 409)
  const anyRuleFor = (fieldKey, roleId) => scoped.find((r) => r.fieldKey === fieldKey && (r.roleId || null) === roleId);
  const ruleFor = (fieldKey, roleId) => { const r = anyRuleFor(fieldKey, roleId); return r && r.isActive !== false ? r : undefined; };
  const fieldKeys = useMemo(() => [...new Set([...scoped.filter((r) => r.isActive !== false).map((r) => r.fieldKey), ...extraKeys])].sort(), [scoped, extraKeys]);

  const changeCell = async (fieldKey, roleId, value) => {
    const existing = anyRuleFor(fieldKey, roleId);
    setBusyCell(`${fieldKey}|${roleId}`);
    try {
      if (!value) {
        if (existing && existing.isActive !== false) await deactivateConfig(appId, 'field-access', existing.id);
      } else if (existing) {
        await updateConfig(appId, 'field-access', existing.id, existing.isActive === false ? { access: value, isActive: true } : { access: value });
      } else {
        await createConfig(appId, 'field-access', { screen: screen.trim(), fieldKey, roleId, stateId: wantedState, access: value });
      }
      toast.success(t('wfSaved', 'Saved'));
      setTick((n) => n + 1);
    } catch (err) {
      toast.error(apiErrorText(err));
    } finally {
      setBusyCell('');
    }
  };

  const accessOptions = [
    { value: '', label: t('wfNoRule', 'No rule (read-only)') },
    { value: 'EDITABLE', label: t('wfEditable', 'Editable') },
    { value: 'READ_ONLY', label: t('wfReadOnly', 'Read-only') },
    { value: 'HIDDEN', label: t('wfHidden', 'Hidden') },
    { value: 'REQUIRED', label: t('wfRequired', 'Required') }
  ];
  const roleColumns = [{ id: null, name: t('wfAnyRole', 'Any role') }, ...roles];
  const columns = [
    { key: 'fieldKey', label: t('wfFieldKey', 'Field') },
    ...roleColumns.map((role) => ({
      key: `role-${role.id}`, label: role.name, width: 170,
      render: (row) => {
        const rule = ruleFor(row.fieldKey, role.id);
        return (
          <AppDropdown aria-label={`${row.fieldKey} / ${role.name}`} value={rule && ACCESS.includes(rule.access) ? rule.access : ''}
            options={accessOptions} disabled={busyCell === `${row.fieldKey}|${role.id}`} onChange={(v) => changeCell(row.fieldKey, role.id, v)} />
        );
      }
    }))
  ];

  const addKey = () => {
    const key = newKey.trim();
    if (key && !fieldKeys.includes(key)) setExtraKeys((k) => [...k, key]);
    setNewKey('');
  };

  return (
    <div>
      <AppTableToolbar className="mb-3"
        filters={(
          <>
            <AppInputField label={t('wfScreen', 'Screen')} value={screen} onChange={setScreen} />
            <AppDropdown labelPosition="inline" label={t('wfStatus', 'Status')} value={stateId} onChange={setStateId} searchable
              options={[{ value: ANY, label: t('wfAnyStatus', 'Any status') }, ...states.map((s) => ({ value: s.id, label: s.name }))]} />
            {view}
          </>
        )}
        actions={(
          <>
            <AppInputField value={newKey} onChange={setNewKey} placeholder={t('wfNewFieldKey', 'New field key')} />
            <AppButton size="xs" startIcon={<Plus />} disabled={!newKey.trim()} onClick={addKey}>{t('wfAddField', 'Add field')}</AppButton>
          </>
        )} />
      <AppTable rowKey="fieldKey" columns={columns} rows={fieldKeys.map((fieldKey) => ({ fieldKey }))} loading={data.loading} error={data.error}
        emptyMessage={t('wfEmptyFieldAccess', 'No field rules for this screen and status yet. Add a field key to start.')} />
    </div>
  );
};

const conditionText = (condition) => (hasCondition({ condition }) ? JSON.stringify(condition) : '');

const FieldAccessRules = ({ appId, view }) => {
  const { t } = useContext(LanguageContext);
  const roles = useWorkflowList(appId, 'roles', {}).rows;
  const states = useWorkflowList(appId, 'states', {}).rows;
  const [screen, setScreen] = useState('invoice_details');
  const [source, setSource] = useState('');
  const [provisional, setProvisional] = useState('');
  const extraParams = useMemo(() => {
    const p = { screen: screen.trim() || 'invoice_details' };
    if (source.trim()) p.source = source.trim();
    if (provisional) p.isProvisional = provisional === 'yes';
    return p;
  }, [screen, source, provisional]);

  const roleOptions = roles.map((r) => ({ value: r.id, label: r.name }));
  const stateOptions = states.map((s) => ({ value: s.id, label: s.name }));
  const accessOptions = ACCESS.map((a) => ({ value: a, label: a }));
  const fields = [
    { key: 'screen', label: t('wfScreen', 'Screen'), type: 'text', required: true, default: extraParams.screen },
    { key: 'fieldKey', label: t('wfFieldKey', 'Field'), type: 'text', required: true },
    { key: 'roleId', label: t('wfRole', 'Role'), type: 'select', options: roleOptions },
    { key: 'stateId', label: t('wfStatus', 'Status'), type: 'select', options: stateOptions },
    { key: 'access', label: t('wfAccess', 'Access'), type: 'select', options: accessOptions, required: true },
    { key: 'condition', label: t('wfCondition', 'Condition (JSON)'), type: 'json',
      helper: t('wfConditionHelp', 'Empty = always. Keys: process, status, ownerTeam, fieldSet, fieldEmpty, fieldIn, not. The server validates it.') },
    { key: 'source', label: t('wfSource', 'Source'), type: 'text' },
    { key: 'sourceNote', label: t('wfSourceNote', 'Source note'), type: 'text' },
    { key: 'isProvisional', label: t('wfProvisional', 'Provisional'), type: 'toggle', default: false }
  ];
  const columns = [
    { key: 'fieldKey', label: t('wfFieldKey', 'Field') },
    { key: 'roleCode', label: t('wfRole', 'Role'), render: (r) => r.roleCode || t('wfAnyRole', 'Any role') },
    { key: 'statusCode', label: t('wfStatus', 'Status'), render: (r) => r.statusCode || t('wfAnyStatus', 'Any status') },
    { key: 'access', label: t('wfAccess', 'Access') },
    { key: 'condition', label: t('wfCondition', 'Condition (JSON)'),
      render: (r) => (hasCondition(r) ? <code title={conditionText(r.condition)} className="block max-w-[260px] truncate text-xs">{conditionText(r.condition)}</code> : null) },
    { key: 'source', label: t('wfSource', 'Source'), render: (r) => (r.source ? <span title={r.sourceNote || undefined}>{r.source}</span> : null) },
    { key: 'isProvisional', label: t('wfProvisional', 'Provisional'),
      render: (r) => (r.isProvisional ? <AppStatusBadge tone="warning">{t('wfProvisional', 'Provisional')}</AppStatusBadge> : null) }
  ];
  const filters = (
    <>
      <AppInputField label={t('wfScreen', 'Screen')} value={screen} onChange={setScreen} />
      <AppInputField label={t('wfSource', 'Source')} value={source} onChange={setSource} />
      <AppDropdown labelPosition="inline" label={t('wfProvisional', 'Provisional')} value={provisional} onChange={setProvisional}
        options={[{ value: '', label: t('wfAll', 'All') }, { value: 'yes', label: t('wfProvisionalOnly', 'Provisional') }, { value: 'no', label: t('wfConfirmedOnly', 'Confirmed') }]} />
      {view}
    </>
  );
  return (
    <WorkflowCrudTab appId={appId} kind="field-access" serverPaged columns={columns} fields={fields} extraParams={extraParams} filters={filters}
      addLabel={t('wfAddRule', 'Add rule')} entityLabel={t('wfRule', 'Rule')}
      emptyMessage={t('wfEmptyRules', 'No field rules match.')} />
  );
};

const FieldAccessTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const [mode, setMode] = useState('rules');
  const view = (
    <AppDropdown labelPosition="inline" label={t('wfView', 'View')} value={mode} onChange={setMode}
      options={[{ value: 'rules', label: t('wfViewRules', 'Rules') }, { value: 'grid', label: t('wfViewGrid', 'Role grid (no conditions)') }]} />
  );
  return mode === 'grid' ? <FieldAccessGrid appId={appId} view={view} /> : <FieldAccessRules appId={appId} view={view} />;
};

export default FieldAccessTab;
