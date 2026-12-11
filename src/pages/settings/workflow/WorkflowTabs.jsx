import React, { useContext, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { LanguageContext } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { createConfig, deactivateConfig, updateConfig } from '../../../services/workflow.service';
import { formatDateTime } from '../../../utils/dateTime';
import AppButton from '../../../components/AppButton';
import AppTable, { AppTableActionButton } from '../../../components/AppTable';
import AppConfirmDialog from '../../../components/AppConfirmDialog';
import AppToggle from '../../../components/AppToggle';
import AppTableToolbar from '../../../components/AppTableToolbar';
import AppPager from '../../../components/AppPager';
import AppModal from '../../../components/AppModal';
import AppDropdown from '../../../components/AppDropdown';
import AppStatusBadge from '../../../components/AppStatusBadge';
import WorkflowCrudTab from './WorkflowCrudTab';
import TransitionMatrix from './TransitionMatrix';
import { apiErrorText, useMasterOptions, useWorkflowList } from './workflowHooks';

const TEAM_TYPES = ['WORK', 'APPROVER', 'EXCEPTION', 'SUPER_USER', 'READ_ONLY'];
const ROLE_KINDS = ['TEAM', 'ASSIGNEE', 'SUPER_USER', 'ANY_USER', 'SYSTEM'];
const ACTION_KINDS = ['STATUS_CHANGE', 'APPROVE', 'REJECT', 'RETURN', 'PREVIOUS_TEAM', 'SYSTEM'];
const PATHS = ['NORMAL', 'TURN_DOWN'];
const PROCESS_PARAMS = { includeInactive: true };
const codeOptions = (codes) => codes.map((c) => ({ value: c, label: c }));

export const TeamsTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const teams = useMasterOptions('teams');
  const fields = [
    { key: 'teamId', label: t('wfTeam', 'Team'), type: 'select', options: teams, required: true },
    { key: 'teamType', label: t('wfTeamType', 'Team type'), type: 'select', options: codeOptions(TEAM_TYPES), required: true },
    { key: 'sortOrder', label: t('wfSortOrder', 'Sort order'), type: 'number' }
  ];
  const columns = [
    { key: 'teamName', label: t('wfTeam', 'Team') },
    { key: 'teamCode', label: t('wfCode', 'Code') },
    { key: 'teamType', label: t('wfTeamType', 'Team type') },
    { key: 'sortOrder', label: t('wfSortOrder', 'Sort order') }
  ];
  return <WorkflowCrudTab appId={appId} kind="teams" columns={columns} fields={fields} searchKeys={['teamName', 'teamCode', 'teamType']}
    addLabel={t('wfAddTeam', 'Add team')} entityLabel={t('wfTeam', 'Team')} emptyMessage={t('wfEmptyTeams', 'No teams are linked to this application yet.')} />;
};

export const RolesTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const teams = useMasterOptions('teams');
  const fields = [
    { key: 'code', label: t('wfCode', 'Code'), type: 'text', required: true },
    { key: 'name', label: t('wfName', 'Name'), type: 'text', required: true },
    { key: 'roleKind', label: t('wfRoleKind', 'Role kind'), type: 'select', options: codeOptions(ROLE_KINDS), required: true },
    { key: 'teamId', label: t('wfTeam', 'Team'), type: 'select', options: teams },
    { key: 'assigneeSource', label: t('wfAssigneeSource', 'Assignee source'), type: 'text' },
    { key: 'precedence', label: t('wfPrecedence', 'Precedence'), type: 'number' },
    { key: 'inheritsOwnerTeamRules', label: t('wfInheritsOwnerTeamRules', 'Inherits owner team rules'), type: 'toggle', default: false }
  ];
  const columns = [
    { key: 'name', label: t('wfName', 'Name') },
    { key: 'code', label: t('wfCode', 'Code') },
    { key: 'roleKind', label: t('wfRoleKind', 'Role kind') },
    { key: 'teamName', label: t('wfTeam', 'Team') },
    { key: 'precedence', label: t('wfPrecedence', 'Precedence') }
  ];
  return <WorkflowCrudTab appId={appId} kind="roles" columns={columns} fields={fields} searchKeys={['name', 'code', 'roleKind', 'teamName']}
    addLabel={t('wfAddRole', 'Add role')} entityLabel={t('wfRole', 'Role')} emptyMessage={t('wfEmptyRoles', 'No roles are defined for this application yet.')} />;
};

export const StatusesTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const teams = useMasterOptions('teams');
  const [kind, setKind] = useState('');
  const extraParams = useMemo(() => (kind ? { kind } : {}), [kind]);
  const fields = [
    { key: 'statusCode', label: t('wfStatusCode', 'Status code'), type: 'text', required: true },
    { key: 'kind', label: t('wfKind', 'Kind'), type: 'select', options: codeOptions(['STATUS', 'STAGE']), required: true },
    { key: 'isInitial', label: t('wfIsInitial', 'Initial status'), type: 'toggle', default: false },
    { key: 'isClosed', label: t('wfIsClosed', 'Closed status'), type: 'toggle', default: false },
    { key: 'defaultOwnerTeamId', label: t('wfDefaultOwnerTeam', 'Default owner team'), type: 'select', options: teams },
    { key: 'color', label: t('wfColor', 'Color'), type: 'text' },
    { key: 'sortOrder', label: t('wfSortOrder', 'Sort order'), type: 'number' }
  ];
  const columns = [
    { key: 'name', label: t('wfName', 'Name') },
    { key: 'statusCode', label: t('wfStatusCode', 'Status code') },
    { key: 'kind', label: t('wfKind', 'Kind') },
    { key: 'flags', label: t('wfFlags', 'Flags'),
      render: (r) => (
        <div className="flex gap-1">
          {r.isInitial && <AppStatusBadge tone="info">{t('wfInitial', 'Initial')}</AppStatusBadge>}
          {r.isClosed && <AppStatusBadge tone="neutral">{t('wfClosed', 'Closed')}</AppStatusBadge>}
        </div>
      ) },
    { key: 'defaultOwnerTeamName', label: t('wfDefaultOwnerTeam', 'Default owner team') },
    { key: 'sortOrder', label: t('wfSortOrder', 'Sort order') }
  ];
  const filters = (
    <AppDropdown labelPosition="inline" label={t('wfKind', 'Kind')} value={kind} onChange={setKind}
      options={[{ value: '', label: t('wfAll', 'All') }, ...codeOptions(['STATUS', 'STAGE'])]} />
  );
  return <WorkflowCrudTab appId={appId} kind="states" columns={columns} fields={fields} extraParams={extraParams} filters={filters}
    searchKeys={['name', 'statusCode']} addLabel={t('wfAddStatus', 'Add status')} entityLabel={t('wfStatus', 'Status')}
    emptyMessage={t('wfEmptyStatuses', 'No statuses are defined for this application yet.')} />;
};

const labelOptions = (rows, labelKey) => rows.map((r) => ({ value: r.id, label: r[labelKey] }));

export const TransitionsTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const teams = useMasterOptions('teams');
  const countries = useMasterOptions('countries');
  const roles = useWorkflowList(appId, 'roles', {}).rows;
  const states = useWorkflowList(appId, 'states', {}).rows;
  const processes = useWorkflowList(appId, 'processes', {}).rows;
  const [roleId, setRoleId] = useState('');
  const [fromStateId, setFromStateId] = useState('');
  const [processId, setProcessId] = useState('');
  const [view, setView] = useState('list');

  const extraParams = useMemo(() => {
    const p = {};
    if (roleId) p.actorRoleId = roleId;
    if (fromStateId) p.fromStateId = fromStateId;
    if (processId) p.processId = processId;
    return p;
  }, [roleId, fromStateId, processId]);

  const closedIds = new Set(states.filter((s) => s.isClosed).map((s) => s.id));
  const roleOptions = labelOptions(roles, 'name');
  const statusOptions = labelOptions(states.filter((s) => s.kind === 'STATUS'), 'name');
  const stageOptions = labelOptions(states.filter((s) => s.kind === 'STAGE'), 'name');
  const processOptions = labelOptions(processes, 'name');
  const all = (label, options) => [{ value: '', label }, ...options];

  const fields = [
    { key: 'actorRoleId', label: t('wfActorRole', 'Acting role'), type: 'select', options: roleOptions, required: true },
    { key: 'fromStateId', label: t('wfFromStatus', 'From status'), type: 'select', options: statusOptions },
    { key: 'actionKind', label: t('wfActionKind', 'Action'), type: 'select', options: codeOptions(ACTION_KINDS), required: true },
    { key: 'toStateId', label: t('wfToStatus', 'To status'), type: 'select', options: statusOptions, required: true },
    { key: 'toStageId', label: t('wfToStage', 'To stage'), type: 'select', options: stageOptions },
    { key: 'processId', label: t('wfProcess', 'Process'), type: 'select', options: processOptions },
    { key: 'path', label: t('wfPath', 'Path'), type: 'select', options: codeOptions(PATHS) },
    { key: 'countryId', label: t('wfCountry', 'Country'), type: 'select', options: countries },
    { key: 'ownerTeamId', label: t('wfOwnerTeam', 'Owner team'), type: 'select', options: teams },
    { key: 'nextOwnerTeamId', label: t('wfNextTeam', 'Next team'), type: 'select', options: teams },
    { key: 'guardCodes', label: t('wfGuards', 'Guards'), type: 'csv', helper: t('wfCsvHelp', 'Comma-separated codes') },
    { key: 'requiresAssigneeRoleId', label: t('wfRequiresAssignee', 'Requires assignee role'), type: 'select', options: roleOptions },
    { key: 'clearsAssigneeRoleIds', label: t('wfClearsAssignees', 'Clears assignee roles'), type: 'multiselect', options: roleOptions },
    { key: 'setFlags', label: t('wfSideEffects', 'Side-effects (flags, JSON)'), type: 'json', helper: t('wfJsonHelp', 'For example {"codingComplete": true}') },
    { key: 'reopensClosed', label: t('wfReopensClosed', 'Reopens a closed status'), type: 'toggle', default: false, visibleWhen: (v) => closedIds.has(v.fromStateId) },
    { key: 'sortOrder', label: t('wfSortOrder', 'Sort order'), type: 'number' },
    { key: 'notes', label: t('wfNotes', 'Notes'), type: 'text' }
  ];
  const columns = [
    { key: 'actorRoleCode', label: t('wfActorRole', 'Acting role') },
    { key: 'fromStatus', label: t('wfFromStatus', 'From status') },
    { key: 'actionKind', label: t('wfActionKind', 'Action') },
    { key: 'toStatus', label: t('wfToStatus', 'To status') },
    { key: 'toStage', label: t('wfToStage', 'To stage') },
    { key: 'processName', label: t('wfProcess', 'Process') },
    { key: 'path', label: t('wfPath', 'Path') },
    { key: 'nextOwnerTeamName', label: t('wfNextTeam', 'Next team') },
    { key: 'guardCodes', label: t('wfGuards', 'Guards'), render: (r) => (r.guardCodes || []).join(', ') },
    { key: 'reopensClosed', label: t('wfReopens', 'Reopens'), render: (r) => (r.reopensClosed ? <AppStatusBadge tone="info">{t('wfReopens', 'Reopens')}</AppStatusBadge> : null) },
    { key: 'setFlags', label: t('wfSideEffects', 'Side-effects (flags, JSON)'),
      render: (r) => (r.setFlags && Object.keys(r.setFlags).length ? Object.entries(r.setFlags).map(([k, v]) => `${k}=${v}`).join(', ') : '') }
  ];
  const filters = (
    <>
      <AppDropdown labelPosition="inline" label={t('wfActorRole', 'Acting role')} value={roleId} onChange={(v) => setRoleId(v)} searchable
        options={all(t('wfAll', 'All'), roleOptions)} />
      <AppDropdown labelPosition="inline" label={t('wfFromStatus', 'From status')} value={fromStateId} onChange={(v) => setFromStateId(v)} searchable
        options={all(t('wfAll', 'All'), statusOptions)} />
      <AppDropdown labelPosition="inline" label={t('wfProcess', 'Process')} value={processId} onChange={(v) => setProcessId(v)}
        options={all(t('wfAll', 'All'), processOptions)} />
      <AppDropdown labelPosition="inline" label={t('wfView', 'View')} value={view} onChange={setView}
        options={[{ value: 'list', label: t('wfViewList', 'List') }, { value: 'matrix', label: t('wfViewMatrix', 'Role x status matrix') }]} />
    </>
  );
  if (view === 'matrix') {
    return (
      <div>
        <AppTableToolbar className="mb-3" filters={filters} />
        <TransitionMatrix appId={appId} roles={roles} states={states.filter((s) => s.kind === 'STATUS')} />
      </div>
    );
  }
  return <WorkflowCrudTab appId={appId} kind="transitions" serverPaged serverSearch columns={columns} fields={fields}
    extraParams={extraParams} filters={filters} addLabel={t('wfAddTransition', 'Add transition')} entityLabel={t('wfTransition', 'Transition')}
    emptyMessage={t('wfEmptyTransitions', 'No transitions match.')} />;
};

export const ProcessesTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const processes = useMasterOptions('processes');
  const [showInactive, setShowInactive] = useState(false);
  const [confirmRow, setConfirmRow] = useState(null);
  // one request with the inactive links too (rows carry isActive): an inactive link is still linked, so Link process must not offer it again
  const { rows: everyRow, loading, error, reload } = useWorkflowList(appId, 'processes', PROCESS_PARAMS);
  const rows = showInactive ? everyRow : everyRow.filter((r) => r.isActive);
  const [open, setOpen] = useState(false);
  const [processId, setProcessId] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const linkedIds = new Set(everyRow.map((r) => r.id));

  const save = async () => {
    if (!processId) { setFormError(t('wfRequiredField', { field: t('wfProcess', 'Process') })); return; }
    setSaving(true);
    setFormError('');
    try {
      const res = await createConfig(appId, 'processes', { processId });
      toast.success(res?.message || t('wfSaved', 'Saved'));
      setOpen(false);
      setProcessId('');
      reload();
    } catch (err) {
      setFormError(apiErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    const res = await deactivateConfig(appId, 'processes', confirmRow.id); // errors show inside the dialog
    toast.success(res?.message || t('wfDeactivated', 'Deactivated'));
    setConfirmRow(null);
    reload();
  };

  const reactivate = async (row) => {
    try {
      const res = await updateConfig(appId, 'processes', row.id, { isActive: true });
      toast.success(res?.message || t('wfSaved', 'Saved'));
      reload();
    } catch (err) {
      toast.error(apiErrorText(err));
    }
  };

  const columns = [
    { key: 'name', label: t('wfName', 'Name') },
    { key: 'code', label: t('wfCode', 'Code') },
    { key: 'isActive', label: t('status', 'Status'), width: 110,
      render: (row) => <AppStatusBadge tone={row.isActive ? 'success' : 'neutral'}>{row.isActive ? t('active', 'Active') : t('inactive', 'Inactive')}</AppStatusBadge> },
    { key: 'actions', label: t('actions', 'Actions'), align: 'center', width: 150, pin: 'right',
      render: (row) => (row.isActive
        ? <div className="flex justify-center"><AppTableActionButton icon="delete" label={t('wfDeactivate', 'Deactivate')} onClick={() => setConfirmRow(row)} /></div>
        : <div className="flex justify-center"><AppButton variant="tertiary" size="xs" onClick={() => reactivate(row)}>{t('wfReactivate', 'Reactivate')}</AppButton></div>) }
  ];

  return (
    <div>
      <AppTableToolbar className="mb-3"
        filters={<AppToggle checked={showInactive} onChange={setShowInactive} label={t('wfShowInactive', 'Show inactive')} />}
        actions={<AppButton size="xs" startIcon={<Plus />} onClick={() => setOpen(true)}>{t('wfLinkProcess', 'Link process')}</AppButton>} />
      <AppTable rowKey="id" rows={rows} loading={loading} error={error} emptyMessage={t('wfEmptyProcesses', 'No processes are linked to this application yet.')}
        columns={columns} />
      {confirmRow && (
        <AppConfirmDialog title={t('wfDeactivateTitle', { item: t('wfProcess', 'Process') })}
          message={t('wfDeactivateMessage', 'This only deactivates the entry; it can be re-activated later.')}
          confirmLabel={t('wfDeactivate', 'Deactivate')} onConfirm={deactivate} onClose={() => setConfirmRow(null)} />
      )}
      {open && (
        <AppModal width={480} title={t('wfLinkProcess', 'Link process')} onClose={() => !saving && setOpen(false)}
          footer={(
            <>
              <AppButton color="neutral" size="sm" disabled={saving} onClick={() => setOpen(false)}>{t('cancel', 'Cancel')}</AppButton>
              <AppButton size="sm" disabled={saving} onClick={save}>{saving ? t('saving', 'Saving...') : t('save', 'Save')}</AppButton>
            </>
          )}>
          <div className="flex flex-col gap-4">
            <AppDropdown label={t('wfProcess', 'Process')} value={processId} onChange={setProcessId} searchable
              options={processes.filter((p) => !linkedIds.has(p.value))} />
            {formError && <p role="alert" className="m-0 text-sm text-(--field-error)">{formError}</p>}
          </div>
        </AppModal>
      )}
    </div>
  );
};

export const AuditTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const params = useMemo(() => ({ page, limit }), [page, limit]);
  const { rows, meta, loading, error } = useWorkflowList(appId, 'audit', params);
  const actions = { I: t('wfAuditInsert', 'Created'), U: t('wfAuditUpdate', 'Updated'), D: t('wfAuditDelete', 'Deactivated') };
  const columns = [
    { key: 'createdAt', label: t('wfWhen', 'When'), render: (r) => formatDateTime(r.createdAt) },
    { key: 'actorName', label: t('wfActor', 'User') },
    { key: 'tableName', label: t('wfTable', 'Table') },
    { key: 'action', label: t('wfAction', 'Change'), render: (r) => actions[r.action] || r.action },
    { key: 'rowId', label: t('wfRowId', 'Row id') }
  ];
  return (
    <AppTable rowKey="id" columns={columns} rows={rows} loading={loading} error={error} emptyMessage={t('wfEmptyAudit', 'No configuration changes recorded.')}
      footer={<AppPager page={page} limit={limit} totalItems={meta?.totalItems ?? 0} totalPages={meta?.totalPages ?? 1} loading={loading}
        onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} />} />
  );
};
