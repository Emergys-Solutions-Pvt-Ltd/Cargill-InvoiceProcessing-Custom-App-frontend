import { apiClient } from './network.service';

// The details Save no longer takes the assigned user (400). The assignee has its own route: PUT .../assignees/ASSIGNED_USER { userId } (null clears).
// The server decides who may assign ("You cannot assign users on this invoice: it is not with you."): show its message.
export const setAssignedUser = (appId, invoiceId, userId) =>
  apiClient.put(`/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}/assignees/ASSIGNED_USER`, { userId: userId || null }).then((r) => r.data);
