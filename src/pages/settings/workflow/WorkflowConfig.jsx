import React, { useContext } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { LanguageContext } from '../../../context/LanguageContext';
import { APPS } from '../../../utils/appHelper';
import AppPageHeader from '../../../components/AppPageHeader';
import AppTabbedCard from '../../../components/AppTabbedCard';
import AppDropdown from '../../../components/AppDropdown';
import { TeamsTab, RolesTab, StatusesTab, TransitionsTab, ProcessesTab, AuditTab } from './WorkflowTabs';
import MembersTab from './MembersTab';
import FieldAccessTab from './FieldAccessTab';

const TAB_IDS = ['teams', 'roles', 'members', 'statuses', 'transitions', 'processes', 'field-access', 'audit'];
const LAST_APP_KEY = 'workflowConfigApp';

const WorkflowConfig = () => {
  const { t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const { tab } = useParams();
  const stored = localStorage.getItem(LAST_APP_KEY);
  const [appId, setAppId] = React.useState(APPS.some((a) => a.id === stored) ? stored : APPS[0].id);

  if (!TAB_IDS.includes(tab || 'teams')) return <Navigate to="/settings/workflow" replace />;
  const current = tab || 'teams';

  const labels = {
    teams: t('wfTabTeams', 'Teams'), roles: t('wfTabRoles', 'Roles'), members: t('wfTabMembers', 'Members'),
    statuses: t('wfTabStatuses', 'Statuses'), transitions: t('wfTabTransitions', 'Transitions'), processes: t('wfTabProcesses', 'Processes'),
    'field-access': t('wfTabFieldAccess', 'Field access'), audit: t('wfTabAudit', 'Audit')
  };
  const items = TAB_IDS.map((id) => ({ id, label: labels[id] }));
  const changeApp = (id) => { localStorage.setItem(LAST_APP_KEY, id); setAppId(id); };

  // key={appId} resets each tab's filters and paging when the application changes
  const body = {
    teams: <TeamsTab key={appId} appId={appId} />,
    roles: <RolesTab key={appId} appId={appId} />,
    members: <MembersTab key={appId} appId={appId} />,
    statuses: <StatusesTab key={appId} appId={appId} />,
    transitions: <TransitionsTab key={appId} appId={appId} />,
    processes: <ProcessesTab key={appId} appId={appId} />,
    'field-access': <FieldAccessTab key={appId} appId={appId} />,
    audit: <AuditTab key={appId} appId={appId} />
  }[current];

  return (
    <div className="flex flex-col gap-5">
      <AppPageHeader title={t('workflowMenu', 'Workflow')} subtitle={t('wfSubtitle', 'Teams, roles, statuses, transitions and field access per application')}
        actions={(
          <AppDropdown labelPosition="inline" label={t('wfApplication', 'Application')} value={appId} onChange={changeApp}
            options={APPS.map((a) => ({ value: a.id, label: t(a.nameKey, a.name) }))} />
        )} />
      <AppTabbedCard items={items} value={current} onChange={(id) => navigate(id === 'teams' ? '/settings/workflow' : `/settings/workflow/${id}`)}>
        {body}
      </AppTabbedCard>
    </div>
  );
};

export default WorkflowConfig;
