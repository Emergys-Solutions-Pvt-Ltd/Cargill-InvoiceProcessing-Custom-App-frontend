import React, { useContext, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import { formatDate } from '../../utils/dateTime';
import AppButton from '../../components/AppButton';
import AppTable, { AppTableLink } from '../../components/AppTable';
import AppTableToolbar from '../../components/AppTableToolbar';
import AppSearchInput from '../../components/AppSearchInput';
import AppDropdown from '../../components/AppDropdown';
import AppStatusBadge from '../../components/AppStatusBadge';
import AppPager from '../../components/AppPager';
import plusIcon from '../../assets/icons/table/table-plus.svg';
import { ownershipLabel, ownershipTone, reportKindLabel } from './reportsUi';

/**
 * Reports tab of one invoice app (/app/:appId/reports), for every user of the app.
 * GET /apps/{appId}/reports?search=&ownership=&type=&page=&limit= -> the app's public reports and the user's own.
 * Columns Name (opens the details page), Ownership, Created By, Created On; filters Ownership and Type.
 * Sorting is client-side on the current page (like the invoice list). "New Report" opens the report builder (type Invoices; it can be changed there).
 */

const apiErrorText = (err, fallback) => err.response?.data?.message || fallback;

const Reports = () => {
  const { t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const { appId } = useOutletContext() || {};

  const [search, setSearch] = useState('');
  const [ownership, setOwnership] = useState('all');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [folderId, setFolderId] = useState('all');
  const [folders, setFolders] = useState([]);
  const [reports, setReports] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [sortKey, setSortKey] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');

  useEffect(() => {
    if (!appId) return undefined;
    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await apiClient.get(`/apps/${appId}/reports`, { params: { search, ownership, type, page, limit, ...(folderId !== 'all' ? { folderId } : {}) } });
        if (!alive) return;
        setReports(data.data || []);
        setTotalItems(data.totalItems || 0);
        setTotalPages(data.totalPages || 1);
        setLoadError(null);
      } catch (err) {
        if (alive) setLoadError(apiErrorText(err, ''));
      } finally {
        if (alive) setLoading(false);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [appId, search, ownership, type, page, limit, folderId]);

  useEffect(() => {
    if (!appId) return;
    apiClient.get(`/apps/${appId}/reports/folders`).then(({ data }) => setFolders(data.data || [])).catch(() => setFolders([]));
  }, [appId]);

  const sortValue = (report, key) => {
    if (key === 'createdBy') return (report.createdBy?.name || '').toLowerCase();
    if (key === 'ownership') return ownershipLabel(report, t).toLowerCase();
    if (key === 'name') return report.name.toLowerCase();
    if (key === 'folderName') return (report.folderName || '').toLowerCase();
    return report[key] || '';
  };

  const sortedReports = !sortKey ? reports : [...reports].sort((a, b) => {
    const va = sortValue(a, sortKey);
    const vb = sortValue(b, sortKey);
    if (va < vb) return sortDirection === 'asc' ? -1 : 1;
    if (va > vb) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (key) => {
    if (sortKey === key) setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const openReport = (report) => navigate(`/app/${appId}/reports/${report.id}`);

  const columns = [
    {
      key: 'name', label: t('reportsName', 'Name'), sortKey: 'name', width: 280,
      render: (r) => (
        <div className="flex flex-col items-start">
          <AppTableLink strong onClick={() => openReport(r)}>{r.name}</AppTableLink>
          <span className="mt-0.5 max-w-[420px] truncate text-xs text-(--text-secondary)" title={r.description || undefined}>
            {reportKindLabel(r.reportType, t)}{r.description ? ` · ${r.description}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'ownership', label: t('reportsOwnership', 'Ownership'), sortKey: 'ownership', width: 170,
      render: (r) => <AppStatusBadge tone={ownershipTone(r)}>{ownershipLabel(r, t)}</AppStatusBadge>,
    },
    { key: 'folder', label: t('reportsFolder', 'Folder'), sortKey: 'folderName', width: 160, render: (r) => r.folderName || '-' },
    { key: 'createdBy', label: t('reportsCreatedBy', 'Created By'), sortKey: 'createdBy', width: 200, render: (r) => r.createdBy?.name || '-' },
    { key: 'createdAt', label: t('reportsCreatedOn', 'Created On'), sortKey: 'createdAt', width: 140, render: (r) => formatDate(r.createdAt, '-') },
  ];

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const filtered = search.trim() || ownership !== 'all' || type !== 'all' || folderId !== 'all';

  return (
    <div>
      <AppTableToolbar
        className="mb-4"
        search={(
          <AppSearchInput value={search} placeholder={t('reportsSearchPlaceholder', 'Search reports...')} onChange={resetPage(setSearch)} />
        )}
        filters={(
          <>
            <AppDropdown
              labelPosition="inline"
              label={t('reportsOwnership', 'Ownership')}
              options={[
                { value: 'all', label: t('all', 'All') },
                { value: 'mine', label: t('reportsMyReports', 'My Reports') },
                { value: 'public', label: t('reportsPublic', 'Public') },
              ]}
              value={ownership}
              onChange={resetPage(setOwnership)}
            />
            {folders.length > 0 && (
              <AppDropdown
                labelPosition="inline"
                label={t('reportsFolder', 'Folder')}
                options={[{ value: 'all', label: t('all', 'All') }, ...folders.map((f) => ({ value: f.id, label: `${f.name} (${f.reportCount})` }))]}
                value={folderId}
                onChange={resetPage(setFolderId)}
              />
            )}
            <AppDropdown
              labelPosition="inline"
              label={t('reportsType', 'Type')}
              options={[
                { value: 'all', label: t('all', 'All') },
                { value: 'recently-viewed', label: t('reportsRecentlyViewed', 'Recently Viewed') },
                { value: 'recently-created', label: t('reportsRecentlyCreated', 'Recently Created') },
                { value: 'subscribed', label: t('reportsSubscribed', 'Subscribed') },
              ]}
              value={type}
              onChange={resetPage(setType)}
            />
          </>
        )}
        actions={(
          <AppButton size="xs" startIcon={<img src={plusIcon} alt="" />} onClick={() => navigate(`/app/${appId}/reports/new`)}>
            {t('reportsNew', 'New Report')}
          </AppButton>
        )}
      />

      <AppTable
        columns={columns}
        rows={sortedReports}
        rowKey="id"
        sortKey={sortKey}
        sortDirection={sortDirection}
        onSort={handleSort}
        loading={loading}
        error={loadError !== null ? (loadError || t('reportsLoadFailed', 'Failed to load the reports.')) : undefined}
        emptyMessage={filtered ? t('reportsNoMatches', 'No reports match the current filters.') : t('reportsNone', 'No reports yet. Create one with "New Report".')}
        footer={(
          <AppPager
            page={page}
            limit={limit}
            totalItems={totalItems}
            totalPages={totalPages}
            loading={loading}
            sizes={[10, 25, 50, 100]}
            onPageChange={setPage}
            onLimitChange={resetPage(setLimit)}
          />
        )}
      />
    </div>
  );
};

export default Reports;
