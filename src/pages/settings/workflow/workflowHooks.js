import { useCallback, useEffect, useState } from 'react';
import { listConfig, masterOptions } from '../../../services/workflow.service';

export const apiErrorText = (err, fallback = 'Request failed') => {
  const data = err?.response?.data;
  const fieldErrors = data?.details?.fieldErrors;
  const extra = fieldErrors && Object.keys(fieldErrors).length
    ? ` (${Object.entries(fieldErrors).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join('; ')})`
    : '';
  return `${data?.message || err?.message || fallback}${extra}`;
};

/** Loads one workflow list. Re-runs when `deps` change; `reload()` forces a refresh. Returns { rows, meta, loading, error, reload }. */
export const useWorkflowList = (appId, kind, params, enabled = true) => {
  const [state, setState] = useState({ rows: [], meta: null, loading: true, error: '' });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(params || {});
  useEffect(() => {
    if (!enabled || !appId) return undefined;
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    listConfig(appId, kind, JSON.parse(key))
      .then((res) => { if (!cancelled) setState({ rows: res?.data || [], meta: res, loading: false, error: '' }); })
      .catch((err) => { if (!cancelled) setState({ rows: [], meta: null, loading: false, error: apiErrorText(err) }); });
    return () => { cancelled = true; };
  }, [appId, kind, key, tick, enabled]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, reload };
};

/** Master-data picker options ({ value, label }) for an entity such as teams / processes / countries. */
export const useMasterOptions = (entity) => {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    let cancelled = false;
    masterOptions(entity)
      .then((rows) => { if (!cancelled) setOptions(rows.map((o) => ({ value: o.id, label: o.name }))); })
      .catch(() => { if (!cancelled) setOptions([]); });
    return () => { cancelled = true; };
  }, [entity]);
  return options;
};
