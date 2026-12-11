import React, { useContext, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { LanguageContext } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { addMember, removeMember } from '../../../services/workflow.service';
import AppButton from '../../../components/AppButton';
import AppTable, { AppTableActionButton } from '../../../components/AppTable';
import AppTableToolbar from '../../../components/AppTableToolbar';
import AppSearchInput from '../../../components/AppSearchInput';
import AppPager from '../../../components/AppPager';
import AppModal from '../../../components/AppModal';
import AppConfirmDialog from '../../../components/AppConfirmDialog';
import AppInputField from '../../../components/AppInputField';
import AppDropdown from '../../../components/AppDropdown';
import { apiErrorText, useWorkflowList } from './workflowHooks';

/*
 * Members of the application's teams (GET /workflow/members, server paged). One row per team link: a user in two teams shows twice.
 * Add = one team per call (POST, team NAME); the same user + team again answers 409 and the server's message is shown.
 * Remove = one team link (DELETE); the user's other teams stay. Roles are not stored per user: they come from the team.
 */
const MembersTab = ({ appId }) => {
  const { t } = useContext(LanguageContext);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [teamId, setTeamId] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmRow, setConfirmRow] = useState(null);

  const teams = useWorkflowList(appId, 'teams', {}).rows;
  const roles = useWorkflowList(appId, 'roles', {}).rows;

  const params = useMemo(() => {
    const p = { page, limit };
    if (teamId) p.teamId = teamId;
    if (roleCode) p.roleCode = roleCode;
    if (search.trim()) p.search = search.trim();
    return p;
  }, [page, limit, teamId, roleCode, search]);
  const { rows, meta, loading, error, reload } = useWorkflowList(appId, 'members', params);

  const teamFilter = [{ value: '', label: t('wfAll', 'All') }, ...teams.map((x) => ({ value: x.teamId, label: x.teamName }))];
  const roleFilter = [{ value: '', label: t('wfAll', 'All') }, ...roles.map((x) => ({ value: x.code, label: x.name }))];
  const teamNames = teams.map((x) => ({ value: x.teamName, label: x.teamName }));

  const save = async () => {
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email || !form.team) { setFormError(t('wfMemberRequired', 'Name, email and team are required.')); return; }
    const body = { name, email, team: form.team };
    if (form.alias.trim()) body.alias = form.alias.trim();
    setSaving(true);
    setFormError('');
    try {
      const res = await addMember(appId, body);
      toast.success(res?.message || t('wfSaved', 'Saved'));
      setForm(null);
      reload();
    } catch (err) {
      setFormError(apiErrorText(err)); // 400 / 403 / 404 / 409 as the server words them
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const res = await removeMember(appId, confirmRow.id); // errors show inside the dialog
    toast.success(res?.message || t('wfMemberRemoved', 'Removed'));
    setConfirmRow(null);
    reload();
  };

  const columns = [
    { key: 'name', label: t('wfName', 'Name') },
    { key: 'email', label: t('wfEmail', 'Email') },
    { key: 'alias', label: t('wfAlias', 'Alias') },
    { key: 'team', label: t('wfTeam', 'Team') },
    { key: 'roleNames', label: t('wfTabRoles', 'Roles'), render: (r) => (r.roleNames || []).join(', ') },
    { key: 'actions', label: t('actions', 'Actions'), align: 'center', width: 110, pin: 'right',
      render: (row) => (
        <div className="flex justify-center">
          <AppTableActionButton icon="delete" label={t('wfRemoveFromTeam', 'Remove from team')} onClick={() => setConfirmRow(row)} />
        </div>
      ) }
  ];

  return (
    <div>
      <AppTableToolbar className="mb-3"
        search={<AppSearchInput value={search} onChange={(text) => { setSearch(text); setPage(1); }} />}
        filters={(
          <>
            <AppDropdown labelPosition="inline" label={t('wfTeam', 'Team')} value={teamId} onChange={(v) => { setTeamId(v); setPage(1); }} searchable options={teamFilter} />
            <AppDropdown labelPosition="inline" label={t('wfRole', 'Role')} value={roleCode} onChange={(v) => { setRoleCode(v); setPage(1); }} searchable options={roleFilter} />
          </>
        )}
        actions={<AppButton size="xs" startIcon={<Plus />} onClick={() => { setFormError(''); setForm({ name: '', email: '', alias: '', team: '' }); }}>{t('wfAddMember', 'Add member')}</AppButton>} />
      <AppTable rowKey="id" columns={columns} rows={rows} loading={loading} error={error}
        emptyMessage={search.trim() || teamId || roleCode ? t('wfNoMatch', 'No results match your search.') : t('wfEmptyMembers', 'No members yet.')}
        footer={<AppPager page={page} limit={limit} totalItems={meta?.totalItems ?? 0} totalPages={meta?.totalPages ?? 1} loading={loading}
          onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} />} />

      {form && (
        <AppModal width={520} title={t('wfAddMember', 'Add member')} subtitle={t('wfAddMemberHint', 'One team per entry: add the same user again to put them in another team.')}
          onClose={() => !saving && setForm(null)}
          footer={(
            <>
              <AppButton color="neutral" size="sm" disabled={saving} onClick={() => setForm(null)}>{t('cancel', 'Cancel')}</AppButton>
              <AppButton size="sm" disabled={saving} onClick={save}>{saving ? t('saving', 'Saving...') : t('save', 'Save')}</AppButton>
            </>
          )}>
          <div className="flex flex-col gap-4">
            <AppInputField label={t('wfName', 'Name')} value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} />
            <AppInputField label={t('wfEmail', 'Email')} type="email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} />
            <AppInputField label={t('wfAlias', 'Alias')} value={form.alias} onChange={(v) => setForm((f) => ({ ...f, alias: v }))} />
            <AppDropdown label={t('wfTeam', 'Team')} value={form.team} onChange={(v) => setForm((f) => ({ ...f, team: v }))} searchable options={teamNames} />
            {formError && <p role="alert" className="m-0 text-sm text-(--field-error)">{formError}</p>}
          </div>
        </AppModal>
      )}
      {confirmRow && (
        <AppConfirmDialog title={t('wfRemoveFromTeam', 'Remove from team')}
          message={t('wfRemoveMemberMessage', { name: confirmRow.name, team: confirmRow.team })}
          confirmLabel={t('wfRemove', 'Remove')} onConfirm={remove} onClose={() => setConfirmRow(null)} />
      )}
    </div>
  );
};

export default MembersTab;
