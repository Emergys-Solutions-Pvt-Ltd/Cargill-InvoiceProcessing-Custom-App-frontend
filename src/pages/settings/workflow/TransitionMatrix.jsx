import React, { useContext, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from '../../../context/LanguageContext';
import { listConfig } from '../../../services/workflow.service';
import AppTable from '../../../components/AppTable';
import { apiErrorText } from './workflowHooks';

const MAX_PAGES = 20;

/** Read-only role x from-status matrix: each cell counts the active transitions a role can take from that status (all pages loaded, 200 each). */
const TransitionMatrix = ({ appId, roles, states }) => {
  const { t } = useContext(LanguageContext);
  const [all, setAll] = useState({ rows: [], loading: true, error: '' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let page = 1;
        let totalPages = 1;
        const rows = [];
        do {
          const res = await listConfig(appId, 'transitions', { page, limit: 200 });
          rows.push(...(res?.data || []));
          totalPages = res?.totalPages || 1;
          page += 1;
        } while (page <= totalPages && page <= MAX_PAGES);
        if (!cancelled) setAll({ rows, loading: false, error: '' });
      } catch (err) {
        if (!cancelled) setAll({ rows: [], loading: false, error: apiErrorText(err) });
      }
    })();
    return () => { cancelled = true; };
  }, [appId]);

  const counts = useMemo(() => {
    const map = new Map();
    all.rows.forEach((r) => {
      const key = `${r.actorRoleId}|${r.fromStateId || ''}`;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [all.rows]);

  const columns = [
    { key: 'name', label: t('wfRole', 'Role') },
    ...states.map((s) => ({ key: s.id, label: s.name, align: 'center', render: (r) => counts.get(`${r.id}|${s.id}`) || '' }))
  ];
  return <AppTable rowKey="id" columns={columns} rows={roles} loading={all.loading} error={all.error} emptyMessage={t('wfEmptyRoles', 'No roles are defined for this application yet.')} />;
};

export default TransitionMatrix;
