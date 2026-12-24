import React, { useCallback, useContext, useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { apiClient } from '../services/network.service';
import { LanguageContext } from '../context/LanguageContext';
import { formatDateTime, userTimeZone } from '../utils/dateTime';
import { usesNewDesign } from '../utils/appHelper';
import AppTable from './AppTable';
import AppTableToolbar from './AppTableToolbar';
import AppSearchInput from './AppSearchInput';
import AppButton from './AppButton';
import AppPager from './AppPager';

/*
 * Invoice Details > Audit History (every app): created / updated / deleted events of the invoice, newest first.
 * GET /apps/:appId/invoices/:invoiceId/audit-history -> { data: [{ id, action, changedAt, user, changes }] }.
 * Recorded by a database trigger, so changes from SAP / OnBase sync and the mailbox appear too (user = null: "System").
 * Apps on the new design (usesNewDesign) get the Figma list (SJO > Invoice Details > Audit History, frame 418:109598): search by
 * user or action, Refresh, AppTable and AppPager; the API sends every event, so search and paging happen here. ROSPBU keeps the old table.
 */

const ACTION_BADGES = { Created: 'badge-success', Updated: 'badge-info', Deleted: 'badge-danger' };

/** Column name -> label: known fields are translated, others humanized (process_id -> "Process"). */
const FIELD_LABELS = {
  status: ['auditFieldStatus', 'Status'],
  team_id: ['auditFieldStage', 'Stage'],
  process_id: ['auditFieldProcess', 'Process'],
  assigned_user_id: ['auditFieldAssignedUser', 'Assigned user'],
  origin_city_id: ['auditFieldOrigin', 'Origin'],
  destination_city_id: ['auditFieldDestination', 'Destination'],
  claim_number: ['auditFieldClaimNumber', 'Claim number'],
  additional_info: ['auditFieldAdditionalInfo', 'Additional info'],
  amount: ['auditFieldAmount', 'Amount'],
  currency_code: ['auditFieldCurrency', 'Currency'],
  vendor_id: ['auditFieldVendor', 'Vendor'],
  invoice_date: ['auditFieldInvoiceDate', 'Invoice date'],
  reception_date: ['auditFieldReceptionDate', 'Reception date'],
};

const humanize = (field) => {
  const text = field.replace(/_id$/, '').replace(/_/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const InvoiceAuditTab = ({ appId, invoiceId }) => {
  const { t } = useContext(LanguageContext);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/apps/${appId}/invoices/${encodeURIComponent(invoiceId)}/audit-history`);
      setEvents(res.data?.data ?? []);
      setLoadError(null);
    } catch (err) {
      setLoadError(err.response?.data?.message || t('auditLoadFailed', 'Failed to load the audit history'));
    } finally {
      setLoading(false);
    }
  }, [appId, invoiceId, t]);

  useEffect(() => { load(); }, [load]);

  const fieldLabel = (field) => {
    const known = FIELD_LABELS[field];
    return known ? t(known[0], known[1]) : humanize(field);
  };

  const formatValue = (value) => {
    if (value === null || value === undefined || value === '') return <span className="text-(--text-muted)">{t('auditEmpty', '(empty)')}</span>;
    if (value === 'true') return t('yes', 'Yes');
    if (value === 'false') return t('no', 'No');
    return value;
  };

  const actionLabel = (action) =>
    ({ Created: t('auditCreated', 'Created'), Updated: t('auditUpdated', 'Updated'), Deleted: t('auditDeleted', 'Deleted') })[action] || action;

  if (usesNewDesign(appId)) {
    const userName = (event) => event.user?.name || t('auditSystem', 'System');
    const needle = query.trim().toLowerCase();
    const matches = needle
      ? events.filter((event) => `${userName(event)} ${actionLabel(event.action)}`.toLowerCase().includes(needle))
      : events;
    const totalPages = Math.max(1, Math.ceil(matches.length / limit));
    const current = Math.min(page, totalPages);

    // "Status: Pending → Approved", one line per changed field
    const changesOf = (event) => {
      if (!event.changes?.length) {
        if (event.action === 'Created') return t('auditInvoiceCreated', 'Invoice created');
        if (event.action === 'Deleted') return t('auditInvoiceDeleted', 'Invoice deleted');
        return '-';
      }
      return event.changes.map((change) => (
        <span key={change.field} className="block">
          {fieldLabel(change.field)}: {formatValue(change.oldValue)}
          <ArrowRight size={13} className="mx-1 inline align-[-2px]" aria-label={t('auditChangedTo', 'changed to')} />
          {formatValue(change.newValue)}
        </span>
      ));
    };

    const columns = [
      { key: 'changedAt', label: t('auditDateTime', 'Date & time'), width: 170, render: (event) => <span title={userTimeZone()}>{formatDateTime(event.changedAt)}</span> },
      { key: 'action', label: t('auditAction', 'Action'), width: 140, render: (event) => actionLabel(event.action) },
      { key: 'user', label: t('auditUser', 'User'), width: 160, render: userName },
      { key: 'changes', label: t('auditChanges', 'Changes'), render: (event) => <div className="min-w-[280px] py-2 whitespace-normal">{changesOf(event)}</div> },
    ];

    return (
      <div>
        <AppTableToolbar
          className="mb-3"
          search={(
            <AppSearchInput
              value={query}
              onChange={(value) => { setQuery(value); setPage(1); }}
              placeholder={t('auditSearch', 'Search by User or Action')}
            />
          )}
          actions={(
            <AppButton variant="tertiary" color="neutral" size="xs" startIcon={<RefreshCw />} onClick={load} disabled={loading}>
              {t('refresh', 'Refresh')}
            </AppButton>
          )}
        />
        <AppTable
          columns={columns}
          rows={matches.slice((current - 1) * limit, current * limit)}
          loading={loading}
          error={loadError}
          emptyMessage={needle ? t('noRecords', 'No records found') : t('auditNoEvents', 'No changes recorded for this invoice yet.')}
          footer={(
            <AppPager
              page={current}
              limit={limit}
              totalItems={matches.length}
              totalPages={totalPages}
              loading={loading}
              sizes={[8, 20, 50]}
              onPageChange={setPage}
              onLimitChange={(value) => { setLimit(value); setPage(1); }}
            />
          )}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[0.8125rem] text-(--text-secondary)">
          {t('auditHint', 'Every change to this invoice: who made it, when, and which fields changed.')}
        </p>
        <button type="button" className="btn btn-outline" onClick={load} disabled={loading}>
          <RefreshCw size={14} /> {t('refresh', 'Refresh')}
        </button>
      </div>

      {loadError && <div className="form-error">{loadError}</div>}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th className="w-[190px]">{t('auditDateTime', 'Date & time')}</th>
              <th className="w-[110px]">{t('auditAction', 'Action')}</th>
              <th className="w-[200px]">{t('auditUser', 'User')}</th>
              <th>{t('auditChanges', 'Changes')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="p-10 text-center text-(--text-secondary)">{t('loading', 'Loading...')}</td>
              </tr>
            ) : events.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-10 text-center text-(--text-secondary)">
                  {loadError ? '–' : t('auditNoEvents', 'No changes recorded for this invoice yet.')}
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <tr key={event.id} className="align-top">
                  <td className="whitespace-nowrap" title={userTimeZone()}>{formatDateTime(event.changedAt)}</td>
                  <td>
                    <span className={`badge ${ACTION_BADGES[event.action] || 'badge-neutral'}`}>{actionLabel(event.action)}</span>
                  </td>
                  <td>{event.user?.name || <span className="text-(--text-secondary)">{t('auditSystem', 'System')}</span>}</td>
                  <td>
                    {event.changes?.length ? (
                      <ul className="m-0 flex list-none flex-col gap-1 p-0">
                        {event.changes.map((change) => (
                          <li key={change.field} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]">
                            <span className="font-semibold text-(--text-primary)">{fieldLabel(change.field)}:</span>
                            <span className="text-(--text-secondary) line-through decoration-[rgba(0,0,0,0.25)]">
                              {formatValue(change.oldValue)}
                            </span>
                            <ArrowRight size={13} className="text-(--text-muted)" aria-label={t('auditChangedTo', 'changed to')} />
                            <span className="text-(--text-primary)">{formatValue(change.newValue)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-(--text-secondary)">
                        {event.action === 'Created'
                          ? t('auditInvoiceCreated', 'Invoice created')
                          : event.action === 'Deleted'
                            ? t('auditInvoiceDeleted', 'Invoice deleted')
                            : '–'}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InvoiceAuditTab;
