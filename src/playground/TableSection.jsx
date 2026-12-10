import React, { useMemo, useState } from 'react';
import AppTable, { AppTableLink, AppTableActionButton } from '../components/AppTable';
import AppTableToolbar from '../components/AppTableToolbar';
import AppSearchInput from '../components/AppSearchInput';
import AppDropdown from '../components/AppDropdown';
import AppStatusBadge from '../components/AppStatusBadge';
import AppPager from '../components/AppPager';
import AppButton from '../components/AppButton';
import uploadIcon from '../assets/icons/table/table-upload.svg';
import plusIcon from '../assets/icons/table/table-plus.svg';
import { Demo, Row } from './playgroundUi';

const INVOICES = [
  ['INV_GP_110', '12/12/2025', '12/12/2025; 10:10 AM', '0001-0001234', '0001-0001567', '2', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'info', 'Processed'],
  ['INV_GP_109', '11/12/2025', '11/12/2025; 10:10 AM', '0001-0001233', '0001-0001876', '4', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'info', 'Processed'],
  ['INV_GP_108', '10/12/2025', '10/12/2025; 10:10 AM', '0001-0001244', '0001-0001234', '5', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'warning', 'Pending'],
  ['INV_GP_107', '09/12/2025', '09/12/2025; 10:10 AM', '0001-0001256', '0001-0001879', '3', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'warning', 'Pending'],
  ['INV_GP_106', '08/12/2025', '08/12/2025; 10:10 AM', '0001-0001334', '0001-0001246', '3', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'info', 'Processed'],
  ['INV_GP_105', '07/12/2025', '07/12/2025; 10:10 AM', '0001-0001436', '0001-0001555', '4', 'ARG-Rosario Port', 'Vendor A', '30-50001234-9', 'info', 'Processed'],
  ['INV_GP_104', '06/12/2025', '06/12/2025; 10:10 AM', '0001-0001389', '0001-0001980', '2', 'ARG-Santos Port', 'Vendor A', '30-50001234-9', 'warning', 'Pending'],
].map(([id, receptionDate, emailDate, invoice1a, invoice2a, count, station, vendor, cuit, tone, statusLabel]) => (
  { id, receptionDate, emailDate, invoice1a, invoice2a, count, station, vendor, cuit, tone, statusLabel }
));

const STATUS_OPTIONS = [{ value: 'ALL', label: 'All' }, { value: 'warning', label: 'Pending' }, { value: 'info', label: 'Processed' }];

const CCPP_ROWS = Array.from({ length: 6 }, (_, i) => ({
  id: i, name: 'CCPP Argentina', cuit: '30-71234567-8', currency: 'USD', total: '25,000.00', pending: '8,500.00', order: `PO-1000${i + 1}`,
}));

const InvoiceTable = () => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [sortKey, setSortKey] = useState();
  const [direction, setDirection] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);

  const rows = useMemo(() => {
    const list = INVOICES.filter((row) => (status === 'ALL' || row.tone === status) && row.id.toLowerCase().includes(query.toLowerCase()));
    if (!sortKey) return list;
    return [...list].sort((a, b) => (a[sortKey] < b[sortKey] ? -1 : 1) * (direction === 'asc' ? 1 : -1));
  }, [query, status, sortKey, direction]);

  const handleSort = (key) => {
    if (key === sortKey) setDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setDirection('asc'); }
  };

  const columns = [
    { key: 'id', label: 'INVOICE ID', sortKey: 'id', width: 119, render: (row) => <AppTableLink strong>{row.id}</AppTableLink> },
    { key: 'receptionDate', label: 'RECEPTION DATE', sortKey: 'receptionDate', width: 151 },
    { key: 'emailDate', label: 'EMAIL RECEPTION DATE', sortKey: 'emailDate', width: 188 },
    { key: 'invoice1a', label: '1A Invoice', sortKey: 'invoice1a', width: 155 },
    { key: 'invoice2a', label: '2A Invoice', sortKey: 'invoice2a', width: 155 },
    { key: 'count', label: 'Count', sortKey: 'count', width: 130 },
    { key: 'station', label: 'Country Station', width: 147 },
    { key: 'vendor', label: 'Vendor', width: 109 },
    { key: 'cuit', label: 'CUIT', width: 150 },
    { key: 'status', label: 'Status', width: 150, render: (row) => <AppStatusBadge tone={row.tone}>{row.statusLabel}</AppStatusBadge> },
    // the first column is fixed on the left by default; `pin: 'right'` fixes the Action column on the right, the columns between scroll
    { key: 'action', label: 'ACTION', width: 90, align: 'center', pin: 'right', render: () => <AppTableActionButton icon="delete" label="Delete" /> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <AppTableToolbar
        search={<AppSearchInput value={query} onChange={setQuery} />}
        filters={<AppDropdown labelPosition="inline" label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />}
        actions={(
          <>
            <AppButton variant="secondary" size="xs" startIcon={<img src={uploadIcon} alt="" />}>Bulk Upload</AppButton>
            <AppButton size="xs" startIcon={<img src={plusIcon} alt="" />}>Create Invoice</AppButton>
          </>
        )}
      />
      <AppTable
        columns={columns}
        rows={rows}
        sortKey={sortKey}
        sortDirection={direction}
        onSort={handleSort}
        footer={(
          <AppPager
            page={page}
            limit={limit}
            totalItems={40}
            totalPages={Math.ceil(40 / limit)}
            onPageChange={setPage}
            onLimitChange={(size) => { setLimit(size); setPage(1); }}
          />
        )}
      />
    </div>
  );
};

const CcppTable = () => {
  const columns = [
    { key: 'name', label: 'GP CCPP Name', sortKey: 'name', width: 193, render: (row) => <AppTableLink>{row.name}</AppTableLink> },
    { key: 'cuit', label: 'CUIT', sortKey: 'cuit', width: 162 },
    { key: 'currency', label: 'Currency', sortKey: 'currency', width: 117 },
    { key: 'total', label: 'Order total amount', width: 184, align: 'right' },
    { key: 'pending', label: 'Pending amount', width: 155, align: 'right' },
    { key: 'order', label: 'Order Number', width: 156, align: 'right' },
    {
      key: 'actions',
      label: 'Actions',
      width: 135,
      align: 'center',
      pin: 'right',
      render: () => (
        <div className="flex items-center justify-center gap-3">
          <AppTableActionButton icon="edit" label="Edit" />
          <AppTableActionButton icon="delete" label="Delete" />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <AppTableToolbar
        search={<AppSearchInput value="" onChange={() => {}} />}
        actions={<AppButton size="xs" startIcon={<img src={plusIcon} alt="" />}>Add New Entry</AppButton>}
      />
      <AppTable columns={columns} rows={CCPP_ROWS} footer={<AppPager page={1} limit={8} totalItems={40} totalPages={5} onPageChange={() => {}} onLimitChange={() => {}} />} />
    </div>
  );
};

const STATE_COLUMNS = [{ key: 'a', label: 'Column A' }, { key: 'b', label: 'Column B' }];

// rows ordered by status: a group row before the first row of each status (report results "Summarize information by")
const GROUP_ROWS = [
  { id: 1, a: 'INV-GP-1001', b: 'Pending' }, { id: 2, a: 'INV-GP-1002', b: 'Pending' }, { id: 3, a: 'INV-GP-1003', b: 'Approved' },
];
const groupHeaderOf = (row, index) => (index === 0 || GROUP_ROWS[index - 1].b !== row.b
  ? `Status: ${row.b} (${GROUP_ROWS.filter((r) => r.b === row.b).length})` : null);

const TableSection = () => (
  <>
    <Demo title="Invoice list: toolbar (search, Status filter, buttons), sortable headers, pills, Pager (sideways scroll: Invoice ID fixed left, Action fixed right)">
      <InvoiceTable />
    </Demo>
    <Demo title="CCPP list: right-aligned amounts, centred actions with edit / delete icons">
      <CcppTable />
    </Demo>
    <Demo title="States: loading, error, empty, empty value">
      <div className="grid gap-4">
        <AppTable columns={STATE_COLUMNS} rows={[]} loading />
        <AppTable columns={STATE_COLUMNS} rows={[]} error="Could not load the data." />
        <AppTable columns={STATE_COLUMNS} rows={[]} />
        <AppTable columns={STATE_COLUMNS} rows={[{ id: 1, a: 'value', b: '' }]} />
      </div>
    </Demo>
    <Demo title="Group rows (groupHeader): a full-width row before the first row of each group (derived: not in Figma)">
      <AppTable columns={STATE_COLUMNS} rows={GROUP_ROWS} groupHeader={groupHeaderOf} />
    </Demo>
    <Demo title="Disabled helpers: TableLink and TableActionButton (faded, not-allowed cursor, no clicks)">
      <Row>
        <AppTableLink disabled>Disabled link</AppTableLink>
        <AppTableLink component="a" href="#table-disabled-link-must-not-navigate" disabled>Disabled anchor</AppTableLink>
        <AppTableActionButton icon="edit" label="Edit" disabled />
        <AppTableActionButton icon="delete" label="Delete" disabled />
      </Row>
    </Demo>
    <Demo title="StatusBadge tones (warning and info are the Figma ones; the rest are derived)">
      <Row>
        {['warning', 'info', 'success', 'danger', 'neutral'].map((tone) => <AppStatusBadge key={tone} tone={tone}>{tone}</AppStatusBadge>)}
      </Row>
    </Demo>
  </>
);

export default TableSection;
