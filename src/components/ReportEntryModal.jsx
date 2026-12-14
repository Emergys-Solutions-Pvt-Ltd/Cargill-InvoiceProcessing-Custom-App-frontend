import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageContext } from '../context/LanguageContext';
import { apiClient } from '../services/network.service';
import AppModal from './AppModal';
import AppButton from './AppButton';

/**
 * The "Report" button pop-up of an app's invoice list ("Select Report Type").
 * GET /apps/{appId}/reports/entries: GP -> Invoice / PO / History (each opens its report; an entry whose report is not saved yet is disabled);
 * SJO / ROSPBU -> one folder entry: the folder's reports are listed (GET /reports?folderId=).
 * Props: appId, onClose.
 */
const ENTRY_LABELS = {
  INVOICE: ['reportEntryInvoice', 'Invoice'],
  PO: ['reportEntryPo', 'PO'],
  HISTORY: ['reportEntryHistory', 'History'],
};

const ReportEntryModal = ({ appId, onClose }) => {
  const { t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: null, entries: [], folderReports: null });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await apiClient.get(`/apps/${appId}/reports/entries`);
        const entries = data.data || [];
        const folder = entries.find((e) => e.kind === 'folder' && e.folderId);
        let folderReports = null;
        if (folder) {
          const list = await apiClient.get(`/apps/${appId}/reports`, { params: { folderId: folder.folderId, limit: 100 } });
          folderReports = list.data.data || [];
        }
        if (alive) setState({ loading: false, error: null, entries, folderReports });
      } catch (err) {
        if (alive) setState({ loading: false, error: err.response?.data?.message || t('reportsEntriesFailed', 'Failed to load the reports.'), entries: [], folderReports: null });
      }
    })();
    return () => { alive = false; };
  }, [appId, t]);

  const open = (reportId) => {
    onClose();
    navigate(`/app/${appId}/reports/${reportId}`);
  };

  return (
    <AppModal
      title={state.folderReports ? t('reportFolderTitle', 'Reports') : t('reportSelectType', 'Select Report Type')}
      subtitle={state.folderReports ? t('reportFolderHint', 'Click a report name to open it.') : undefined}
      width={480}
      onClose={onClose}
      footer={<AppButton color="neutral" size="sm" onClick={onClose}>{t('cancel', 'Cancel')}</AppButton>}
    >
      {state.loading && <p className="m-0 text-(--text-secondary)">{t('reportsLoading', 'Loading reports...')}</p>}
      {state.error && <div className="form-error" role="alert">{state.error}</div>}
      {!state.loading && !state.error && state.entries.length === 0 && (
        <p className="m-0 text-(--text-secondary)">{t('reportsNone', 'No reports yet.')}</p>
      )}
      <div className="flex flex-col gap-2">
        {state.folderReports
          ? (state.folderReports.length === 0
            ? <p className="m-0 text-(--text-secondary)">{t('reportsFolderEmpty', 'No reports to display.')}</p>
            : state.folderReports.map((r) => (
              <AppButton key={r.id} variant="secondary" onClick={() => open(r.id)}>{r.name}</AppButton>
            )))
          : state.entries.map((e) => (
            <AppButton
              key={e.key}
              variant="secondary"
              disabled={!e.reportId}
              title={!e.reportId ? t('reportEntryMissing', 'This report is not saved yet.') : e.reportName || undefined}
              onClick={() => open(e.reportId)}
            >
              {ENTRY_LABELS[e.key] ? t(...ENTRY_LABELS[e.key]) : e.label}
            </AppButton>
          ))}
      </div>
    </AppModal>
  );
};

export default ReportEntryModal;
