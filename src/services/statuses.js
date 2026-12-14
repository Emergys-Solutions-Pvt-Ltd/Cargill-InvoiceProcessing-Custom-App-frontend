import { useEffect, useState } from 'react';
import { apiClient } from './network.service';

// Fallback until /api/lookups answers (and the core codes that have translations)
export const DEFAULT_STATUSES = [
  { code: 'Pending', name: 'Pending', color: 'warning' },
  { code: 'Approved', name: 'Approved', color: 'success' },
  { code: 'Processed', name: 'Processed', color: 'info' },
  { code: 'Rejected', name: 'Rejected', color: 'danger' }
];

// One list per app: each app has its own status picklist (LATAM_V2). Key '' = the API default (GP).
const cache = new Map();

/** Invoice statuses of an app (active, in workflow order). force = reload; force without appId clears every app. */
export const loadStatuses = (force = false, appId = '') => {
  if (force && !appId) cache.clear();
  if (!cache.has(appId) || force) {
    const request = apiClient
      .get('/lookups', { params: appId ? { appId } : undefined })
      .then((response) => (response.data.statuses?.length ? response.data.statuses : DEFAULT_STATUSES))
      .catch(() => {
        cache.delete(appId);
        return DEFAULT_STATUSES;
      });
    cache.set(appId, request);
  }
  return cache.get(appId);
};

export const useStatuses = (appId = '') => {
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES);
  useEffect(() => {
    let alive = true;
    loadStatuses(false, appId).then((list) => alive && setStatuses(list));
    return () => {
      alive = false;
    };
  }, [appId]);
  return statuses;
};
