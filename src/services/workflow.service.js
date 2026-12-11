import { apiClient } from './network.service';

// Workflow configuration admin API (contract tags "Workflow"). Paths are without /api; :appId = module slug (GP, sjo, rospbu).
const base = (appId) => `/apps/${appId}/workflow`;

export const listConfig = (appId, kind, params) =>
  apiClient.get(`${base(appId)}/${kind}`, { params }).then((r) => r.data);

export const createConfig = (appId, kind, body) =>
  apiClient.post(`${base(appId)}/${kind}`, body).then((r) => r.data);

export const updateConfig = (appId, kind, id, body) =>
  apiClient.put(`${base(appId)}/${kind}/${id}`, body).then((r) => r.data);

// DELETE = deactivate (soft); PUT { isActive: true } re-activates
export const deactivateConfig = (appId, kind, id) =>
  apiClient.delete(`${base(appId)}/${kind}/${id}`).then((r) => r.data);

// Global master-data lists used for pickers (teams, processes, countries)
export const masterOptions = (entity) =>
  apiClient.get(`/master-data/${entity}/options`).then((r) => (Array.isArray(r.data) ? r.data : r.data?.data || []));

// Team members (admin): one row per team link. POST { name, email, alias?, team } adds the user to ONE team (team = the team NAME as the list returns it);
// a user can be in several teams (one call per team; 409 = already in that team). DELETE removes ONE team link (the user's other teams stay).
export const addMember = (appId, body) => apiClient.post(`${base(appId)}/members`, body).then((r) => r.data);
export const removeMember = (appId, linkId) => apiClient.delete(`${base(appId)}/members/${linkId}`).then((r) => r.data);
