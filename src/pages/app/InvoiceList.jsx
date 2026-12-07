import React, { useState, useEffect, useMemo, useContext } from 'react';
import { useParams, useNavigate, useLocation, useOutletContext } from 'react-router-dom';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import {
  Eye, Search, Filter, ChevronUp, ChevronDown, ArrowUpDown,
  ChevronLeft, ChevronRight, Plus, X, Upload, FileSpreadsheet,
  Download, Trash2, AlertCircle, FileUp
} from 'lucide-react';
import { getAppName, usesNewDesign } from '../../utils/appHelper';
import { useStatuses } from '../../services/statuses';
import {
  isSjoApp, useSjoOptions, emptySjoForm, missingSjoFields, SjoFieldInputs, SjoFlagInputs, SjoFlagBadges, SJO_FLAGS
} from '../../components/SjoInvoiceFields';
import { AppField } from '../../components/AppFormField';
import { formatDate, formatDateTime, todayLocal, toUtcIso } from '../../utils/dateTime';
import { useToast } from '../../context/ToastContext';
import AppButton from '../../components/AppButton';
import AppTable, { AppTableLink } from '../../components/AppTable';
import AppTableToolbar from '../../components/AppTableToolbar';
import AppSearchInput from '../../components/AppSearchInput';
import AppDropdown from '../../components/AppDropdown';
import AppStatusBadge from '../../components/AppStatusBadge';
import AppPager from '../../components/AppPager';
import BulkUploadModal from '../../components/BulkUploadModal';
import CreateInvoiceModal from '../../components/CreateInvoiceModal';
import uploadIcon from '../../assets/icons/table/table-upload.svg';
import plusIcon from '../../assets/icons/table/table-plus.svg';

const VENDORS_LIST = [
  { name: 'Molinos Agro S.A.', cuit: '30-50001234-9' },
  { name: 'Vicentin S.A.I.C.', cuit: '30-61234567-2' },
  { name: 'Terminal Quequén S.A.', cuit: '30-71122334-5' },
  { name: 'Cargill Logistics S.R.L.', cuit: '30-50009876-1' },
  { name: 'Aceitera General Deheza', cuit: '30-50003456-8' }
];

const STATIONS_LIST = [
  'ARG - Rosario Port',
  'ARG - Bahía Blanca',
  'BRA - Santos Terminal',
  'URU - Nueva Palmira',
  'PAR - Villeta Dock'
];

/** "a.b.c" path lookup, for sorting on nested columns (sjoFields.country.name). */
const valueAt = (obj, path) => path.split('.').reduce((cur, key) => (cur == null ? cur : cur[key]), obj);

/** API error as one line: message plus field errors (zod flattenError details). */
const apiErrorText = (err, fallback) => {
  const data = err.response?.data;
  if (!data) return fallback;
  const fields = Object.entries(data.details?.fieldErrors || {}).map(([k, v]) => `${k}: ${[].concat(v).join(', ')}`);
  return [data.message || fallback, ...(data.details?.formErrors || []), ...fields].join(' - ');
};

const SJO_CSV_HEADER = 'Invoice ID,Country,BU,ERP,ID Fiscal,A.B. Number,A.B. Name,Flow Turn Down,Critical Vendor,Urgent Invoice,Status,Reception Date';
const CSV_TRUE = new Set(['true', 'yes', 'y', 'si', 'sí', 'x', '1']);

/** One SJO bulk row; country / BU / ERP hold the Configuration code (the API also accepts names). */
const sjoBulkRow = (appId, values = {}) => {
  const today = todayLocal();
  return {
    id: values.id || `INV-${appId.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
    country: values.country ?? '',
    businessUnit: values.businessUnit ?? '',
    erp: values.erp ?? '',
    idFiscal: values.idFiscal ?? '',
    abNumber: values.abNumber ?? '',
    abName: values.abName ?? '',
    flowTurnDown: !!values.flowTurnDown,
    criticalVendor: !!values.criticalVendor,
    urgentInvoice: !!values.urgentInvoice,
    status: values.status || 'Pending',
    receptionDate: values.receptionDate || today
  };
};

const InvoiceList = () => {
  const params = useParams();
  const outletContext = useOutletContext() || {};
  const appId = params.appId || outletContext.appId || 'freight-processing';
  const appName = outletContext.appName || getAppName(appId);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useContext(LanguageContext);
  const statuses = useStatuses();
  const sjo = isSjoApp(appId);
  // New Figma list (toolbar, AppTable, AppPager) for the apps that moved over; the others keep the old list below
  const modern = usesNewDesign(appId);
  const sjoOptions = useSjoOptions(sjo);
  const [assignees, setAssignees] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    if (!sjo) return;
    apiClient.get(`/apps/${appId}/users`).then((r) => setAssignees(r.data)).catch(() => setAssignees([]));
  }, [appId, sjo]);

  /** Configuration option for a code or name typed in a CSV / JSON file (case-insensitive). */
  const findOption = (list, value) => {
    const v = String(value ?? '').trim().toLowerCase();
    return v ? list.find((o) => o.code?.toLowerCase() === v || o.name?.toLowerCase() === v) : undefined;
  };
  const optionCode = (list, value) => findOption(list, value)?.code ?? String(value ?? '').trim();
  const codeOfId = (list, id) => list.find((o) => String(o.id) === String(id))?.code ?? '';
  const firstCode = (list, preferred) => findOption(list, preferred)?.code ?? list[0]?.code ?? preferred;

  // 1. Search (Online) & 2. Filter (Online) & 3. Pagination (Online) States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  // Response Data
  const [invoices, setInvoices] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // 4. Column Sorting (Local) State
  const [sortColumn, setSortColumn] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');

  // Single Create Invoice Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newInvoiceData, setNewInvoiceData] = useState({
    id: '',
    invoice1a: '',
    invoice2a: '',
    countryStation: 'ARG - Rosario Port',
    vendorName: 'Molinos Agro S.A.',
    cuit: '30-50001234-9',
    amount: '15000.00',
    status: 'Pending',
    receptionDate: todayLocal(),
    emailReceptionDate: `${todayLocal()} 10:00 AM`
  });

  // Bulk Invoice Upload Modal State
  const [showBulkModal, setShowBulkModal] = useState(false);
  // New Figma Bulk Upload (BulkUploadModal) for the apps on the new design; the state above belongs to the old modal of SJO / ROSPBU
  const [showNewBulkModal, setShowNewBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState(null);

  // Success messages use the global toast (top centre), not an inline banner
  const toast = useToast();
  const showToast = (msg) => toast.success(msg);

  // --- Single Invoice Handlers ---
  const handleOpenCreateModal = () => {
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const generatedId = `INV-${appId.toUpperCase()}-${randomId}`;
    setNewInvoiceData({
      id: generatedId,
      invoice1a: `0001-000${randomId}`,
      invoice2a: `0001-000${randomId + 1}`,
      countryStation: 'ARG - Rosario Port',
      vendorName: VENDORS_LIST[0].name,
      cuit: VENDORS_LIST[0].cuit,
      amount: '15000.00',
      status: 'Pending',
      receptionDate: todayLocal(),
      emailReceptionDate: `${todayLocal()} 10:00 AM`,
      assignedUserId: '',
      ...emptySjoForm()
    });
    setCreateError('');
    setShowCreateModal(true);
  };

  const handleVendorChange = (vendorName) => {
    const foundVendor = VENDORS_LIST.find((v) => v.name === vendorName);
    setNewInvoiceData((prev) => ({
      ...prev,
      vendorName,
      cuit: foundVendor ? foundVendor.cuit : prev.cuit
    }));
  };

  const handleCreateInvoiceSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    let payload;
    if (sjo) {
      const missing = missingSjoFields(newInvoiceData, t);
      if (missing.length > 0) {
        setCreateError(`${t('requiredFieldsMissing', 'Fill in the required fields')}: ${missing.join(', ')}`);
        return;
      }
      const d = newInvoiceData;
      payload = {
        id: d.id,
        assignedUserId: d.assignedUserId || null,
        flowTurnDown: d.flowTurnDown,
        criticalVendor: d.criticalVendor,
        urgentInvoice: d.urgentInvoice,
        country: codeOfId(sjoOptions.countries, d.countryId),
        businessUnit: codeOfId(sjoOptions.businessUnits, d.businessUnitId),
        erp: codeOfId(sjoOptions.erpSystems, d.erpSystemId),
        idFiscal: d.idFiscal,
        abNumber: d.abNumber,
        abName: d.abName,
        receptionDate: d.receptionDate
      };
    } else {
      if (!newInvoiceData.vendorName || !newInvoiceData.amount) return;
      const { id, vendorName, cuit, countryStation, invoice1a, invoice2a, amount, status, receptionDate, emailReceptionDate } = newInvoiceData;
      // Email reception date/time is entered in the user's time zone; the API stores it in UTC
      payload = { id, vendorName, cuit, countryStation, invoice1a, invoice2a, amount, status, receptionDate, emailReceptionDate: toUtcIso(emailReceptionDate) };
    }

    try {
      const response = await apiClient.post(`/apps/${appId}/invoices`, payload);
      setShowCreateModal(false);
      setReloadKey((k) => k + 1);
      showToast(`${t('invoiceCreatedSuccess', 'Invoice created successfully!')} (${response.data?.data?.id || payload.id})`);
    } catch (err) {
      console.error('Failed to create invoice', err);
      setCreateError(apiErrorText(err, t('createInvoiceFailed', 'Failed to create the invoice')));
    }
  };

  // --- Bulk Upload Handlers ---
  const handleOpenBulkModal = () => {
    const random1 = Math.floor(1000 + Math.random() * 9000);
    const random2 = random1 + 1;
    const today = todayLocal();

    if (sjo) {
      const base = {
        country: firstCode(sjoOptions.countries, 'NIC'),
        businessUnit: firstCode(sjoOptions.businessUnits, 'CFN'),
        erp: firstCode(sjoOptions.erpSystems, 'JDE')
      };
      setBulkData([
        sjoBulkRow(appId, { ...base, id: `INV-${appId.toUpperCase()}-${random1}`, idFiscal: '135266470', abNumber: '39102783', abName: 'CITIBANK NA' }),
        sjoBulkRow(appId, { ...base, id: `INV-${appId.toUpperCase()}-${random2}`, idFiscal: '', urgentInvoice: true })
      ]);
      setBulkFileName('');
      setBulkError(null);
      setShowBulkModal(true);
      return;
    }

    setBulkData([
      {
        id: `INV-${appId.toUpperCase()}-${random1}`,
        vendorName: VENDORS_LIST[0].name,
        cuit: VENDORS_LIST[0].cuit,
        countryStation: STATIONS_LIST[0],
        invoice1a: `0001-000${random1}`,
        invoice2a: `0001-000${random1 + 1}`,
        amount: '12500.00',
        status: 'Pending',
        receptionDate: today,
        emailReceptionDate: `${today} 10:00 AM`
      },
      {
        id: `INV-${appId.toUpperCase()}-${random2}`,
        vendorName: VENDORS_LIST[1].name,
        cuit: VENDORS_LIST[1].cuit,
        countryStation: STATIONS_LIST[1],
        invoice1a: `0001-000${random2}`,
        invoice2a: `0001-000${random2 + 1}`,
        amount: '19800.50',
        status: 'Pending',
        receptionDate: today,
        emailReceptionDate: `${today} 10:30 AM`
      }
    ]);
    setBulkFileName('');
    setBulkError(null);
    setShowBulkModal(true);
  };

  const handleDownloadTemplate = () => {
    const csvContent = sjo ? [
      SJO_CSV_HEADER,
      `IN-0001279524,NIC,CFN,JDE,135266470,39102783,CITIBANK NA,true,false,false,Pending,${todayLocal()}`,
      `IN-0001279525,Costa Rica,CFN,SAP,3101123456,,,false,false,true,Pending,${todayLocal()}`
    ].join('\n') : [
      'Invoice ID,Vendor Name,CUIT,Country Station,1a Invoice,2a Invoice,Amount,Status,Reception Date',
      `INV-${appId.toUpperCase()}-8801,Molinos Agro S.A.,30-50001234-9,ARG - Rosario Port,0001-000501,0001-000502,18500.00,Pending,2026-07-22`,
      `INV-${appId.toUpperCase()}-8802,Vicentin S.A.I.C.,30-61234567-2,ARG - Bahía Blanca,0001-000503,0001-000504,22400.50,Approved,2026-07-23`,
      `INV-${appId.toUpperCase()}-8803,Terminal Quequén S.A.,30-71122334-5,BRA - Santos Terminal,0001-000505,0001-000506,12800.00,Pending,2026-07-24`
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${appId}_bulk_invoices_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(t('sampleTemplateDownloaded', 'Sample CSV template downloaded!'));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setBulkFileName(file.name);
    setBulkError(null);

    const reader = new FileReader();

    if (file.name.endsWith('.json')) {
      reader.onload = (evt) => {
        try {
          const parsed = JSON.parse(evt.target.result);
          const rawList = Array.isArray(parsed) ? parsed : (parsed.invoices || [parsed]);
          const today = todayLocal();
          if (sjo) {
            setBulkData(rawList.map((item) => sjoBulkRow(appId, {
              ...item,
              country: optionCode(sjoOptions.countries, item.country),
              businessUnit: optionCode(sjoOptions.businessUnits, item.businessUnit),
              erp: optionCode(sjoOptions.erpSystems, item.erp),
              idFiscal: item.idFiscal != null ? String(item.idFiscal) : '',
              abNumber: item.abNumber != null ? String(item.abNumber) : ''
            })));
            return;
          }
          const formatted = rawList.map((item, idx) => ({
            id: item.id || `INV-${appId.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
            vendorName: item.vendorName || VENDORS_LIST[idx % VENDORS_LIST.length].name,
            cuit: item.cuit || VENDORS_LIST[idx % VENDORS_LIST.length].cuit,
            countryStation: item.countryStation || STATIONS_LIST[idx % STATIONS_LIST.length],
            invoice1a: item.invoice1a || `0001-000${1000 + idx}`,
            invoice2a: item.invoice2a || `0001-000${1001 + idx}`,
            amount: item.amount ? String(item.amount) : '15000.00',
            status: item.status || 'Pending',
            receptionDate: item.receptionDate || today,
            emailReceptionDate: item.emailReceptionDate || `${today} 10:00 AM`
          }));
          setBulkData(formatted);
        } catch {
          setBulkError(t('invalidFileFormat', 'Invalid JSON file format.'));
        }
      };
      reader.readAsText(file);
    } else {
      // CSV / TXT / PDF parsing fallback
      reader.onload = (evt) => {
        try {
          const text = evt.target.result;
          const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
          if (lines.length === 0) return;

          const today = todayLocal();
          const isHeader = lines[0].toLowerCase().includes('invoice') || lines[0].toLowerCase().includes('vendor');
          const dataLines = isHeader ? lines.slice(1) : lines;

          if (sjo) {
            // Columns as in SJO_CSV_HEADER
            setBulkData(dataLines.map((line) => {
              const cols = line.split(/[,;\t]/).map((c) => c.trim().replace(/^["']|["']$/g, ''));
              const isTrue = (v) => CSV_TRUE.has(String(v ?? '').trim().toLowerCase());
              return sjoBulkRow(appId, {
                id: cols[0],
                country: optionCode(sjoOptions.countries, cols[1]),
                businessUnit: optionCode(sjoOptions.businessUnits, cols[2]),
                erp: optionCode(sjoOptions.erpSystems, cols[3]),
                idFiscal: cols[4],
                abNumber: cols[5],
                abName: cols[6],
                flowTurnDown: isTrue(cols[7]),
                criticalVendor: isTrue(cols[8]),
                urgentInvoice: isTrue(cols[9]),
                status: cols[10],
                receptionDate: cols[11]
              });
            }));
            return;
          }

          const formatted = dataLines.map((line, idx) => {
            const cols = line.split(/[,;\t]/).map((c) => c.trim().replace(/^["']|["']$/g, ''));
            const randomNum = Math.floor(1000 + Math.random() * 9000);
            return {
              id: cols[0] || `INV-${appId.toUpperCase()}-${randomNum}`,
              vendorName: cols[1] || VENDORS_LIST[idx % VENDORS_LIST.length].name,
              cuit: cols[2] || VENDORS_LIST[idx % VENDORS_LIST.length].cuit,
              countryStation: cols[3] || STATIONS_LIST[idx % STATIONS_LIST.length],
              invoice1a: cols[4] || `0001-000${randomNum}`,
              invoice2a: cols[5] || `0001-000${randomNum + 1}`,
              amount: cols[6] || '14500.00',
              status: cols[7] || 'Pending',
              receptionDate: cols[8] || today,
              emailReceptionDate: `${cols[8] || today} 10:00 AM`
            };
          });
          setBulkData(formatted);
        } catch {
          setBulkError(t('invalidFileFormat', 'Invalid file format. Please upload CSV or JSON.'));
        }
      };
      reader.readAsText(file);
    }
  };

  const handleAddBulkRow = () => {
    if (sjo) {
      setBulkData((prev) => [...prev, sjoBulkRow(appId, {
        country: firstCode(sjoOptions.countries, 'NIC'),
        businessUnit: firstCode(sjoOptions.businessUnits, 'CFN'),
        erp: firstCode(sjoOptions.erpSystems, 'JDE')
      })]);
      return;
    }
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const today = todayLocal();
    const newRow = {
      id: `INV-${appId.toUpperCase()}-${randomId}`,
      vendorName: VENDORS_LIST[0].name,
      cuit: VENDORS_LIST[0].cuit,
      countryStation: STATIONS_LIST[0],
      invoice1a: `0001-000${randomId}`,
      invoice2a: `0001-000${randomId + 1}`,
      amount: '15000.00',
      status: 'Pending',
      receptionDate: today,
      emailReceptionDate: `${today} 10:00 AM`
    };
    setBulkData((prev) => [...prev, newRow]);
  };

  const handleRemoveBulkRow = (index) => {
    setBulkData((prev) => prev.filter((_, i) => i !== index));
  };

  const handleBulkRowChange = (index, field, value) => {
    setBulkData((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      if (field === 'vendorName') {
        const v = VENDORS_LIST.find((item) => item.name === value);
        if (v) updated[index].cuit = v.cuit;
      }
      return updated;
    });
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (bulkData.length === 0) return;

    if (sjo) {
      const incomplete = bulkData
        .map((row, idx) => (['country', 'businessUnit', 'erp', 'idFiscal'].some((k) => !String(row[k] ?? '').trim()) ? idx + 1 : null))
        .filter(Boolean);
      if (incomplete.length > 0) {
        setBulkError(`${t('requiredFieldsMissing', 'Fill in the required fields')} (Country, BU, ERP, ID Fiscal): ${t('rows', 'rows')} ${incomplete.join(', ')}`);
        return;
      }
    }

    setBulkUploading(true);
    setBulkError(null);
    try {
      // Local email reception date/time -> UTC (rows without one are left out of the field)
      const payload = bulkData.map((item) => (item.emailReceptionDate ? { ...item, emailReceptionDate: toUtcIso(item.emailReceptionDate) } : { ...item }));
      await apiClient.post(`/apps/${appId}/invoices/bulk`, { invoices: payload });

      setShowBulkModal(false);
      setReloadKey((k) => k + 1);
      showToast(t('uploadSuccess', { count: payload.length }));
    } catch (err) {
      console.error('Failed bulk invoice upload', err);
      setBulkError(apiErrorText(err, 'Failed to process bulk upload. Please try again.'));
    } finally {
      setBulkUploading(false);
    }
  };

  // Fetch online data when appId, searchQuery, statusFilter, page, or limit changes
  useEffect(() => {
    const fetchInvoices = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await apiClient.get(`/apps/${appId}/invoices`, {
          params: {
            search: searchQuery,
            status: statusFilter,
            page,
            limit
          }
        });
        const result = response.data;
        if (result.data) {
          setInvoices(result.data);
          setTotalItems(result.totalItems || result.data.length);
          setTotalPages(result.totalPages || 1);
        } else {
          setInvoices(Array.isArray(result) ? result : []);
          setTotalItems(Array.isArray(result) ? result.length : 0);
          setTotalPages(1);
        }
      } catch (error) {
        console.error('Failed to fetch invoices', error);
        // the text is chosen when drawn (the translation is not a dependency of this effect)
        setLoadError({ detail: apiErrorText(error, '') });
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchInvoices();
    }, 250);

    return () => clearTimeout(timer);
  }, [appId, searchQuery, statusFilter, page, limit, reloadKey]);

  // Handle Local Column Sorting
  const handleSort = (columnKey) => {
    if (sortColumn === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  const sortedInvoices = useMemo(() => {
    if (!sortColumn) return invoices;
    return [...invoices].sort((a, b) => {
      let valA = valueAt(a, sortColumn) ?? '';
      let valB = valueAt(b, sortColumn) ?? '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [invoices, sortColumn, sortDirection]);

  const renderSortIcon = (columnKey) => {
    if (sortColumn !== columnKey) return <ArrowUpDown size={14} className="sort-icon opacity-40" />;
    return sortDirection === 'asc' ? <ChevronUp size={14} className="sort-icon" /> : <ChevronDown size={14} className="sort-icon" />;
  };

  // Pill color and label come from Settings > Configuration > Statuses
  const getStatusBadge = (status) => `badge-${statuses.find((s) => s.code === status)?.color || 'neutral'}`;

  const getStatusLabel = (status) => {
    const config = statuses.find((s) => s.code === status);
    // Core statuses keep their translations; added ones show their configured name
    return t(`status${status}`, config?.name || status);
  };

  const statusOptions = statuses.map((s) => (
    <option key={s.code} value={s.code}>{getStatusLabel(s.code)}</option>
  ));

  // Grid columns between Invoice ID and Status; key = value path, sortKey = sortable
  const lookupCell = (ref) => (ref ? <span title={ref.name}>{ref.code || ref.name}</span> : '-');
  const columns = sjo ? [
    { key: 'receptionDate', label: t('receptionDate'), sortKey: 'receptionDate', render: (inv) => formatDate(inv.receptionDate, '-') },
    { key: 'country', label: t('country', 'Country'), sortKey: 'sjoFields.country.code', render: (inv) => lookupCell(inv.sjoFields?.country) },
    { key: 'businessUnit', label: t('businessUnit', 'BU'), sortKey: 'sjoFields.businessUnit.code', render: (inv) => lookupCell(inv.sjoFields?.businessUnit) },
    { key: 'erp', label: t('erp', 'ERP'), sortKey: 'sjoFields.erpSystem.code', render: (inv) => lookupCell(inv.sjoFields?.erpSystem) },
    { key: 'sjoFields.idFiscal', label: t('idFiscal', 'ID Fiscal'), sortKey: 'sjoFields.idFiscal' },
    { key: 'sjoFields.abNumber', label: t('abNumber', 'A.B. Number'), sortKey: 'sjoFields.abNumber' },
    { key: 'sjoFields.abName', label: t('abName', 'A.B. Name'), sortKey: 'sjoFields.abName' },
    { key: 'assignedUser.name', label: t('assignTo', 'Assign To'), sortKey: 'assignedUser.name' },
    { key: 'flags', label: t('flags', 'Flags'), render: (inv) => <SjoFlagBadges sjo={inv.sjoFields} /> }
  ] : [
    { key: 'receptionDate', label: t('receptionDate'), sortKey: 'receptionDate', render: (inv) => formatDate(inv.receptionDate || inv.date, '-') },
    { key: 'emailReceptionDate', label: t('emailReceptionDate'), render: (inv) => formatDateTime(inv.emailReceptionDate, '-') },
    { key: 'invoice1a', label: t('firstInvoice') },
    { key: 'invoice2a', label: t('secondInvoice') },
    { key: 'countryStation', label: t('countryStation'), sortKey: 'countryStation' },
    { key: 'vendorName', label: t('vendorName'), sortKey: 'vendorName', render: (inv) => inv.vendorName || inv.customer || '-' },
    { key: 'cuit', label: t('cuit'), sortKey: 'cuit' }
  ];

  // Columns of the new list (Figma node 49:11050; `width` = its column width, a minimum). The id opens the invoice, so there is no View column.
  const openInvoice = (inv) => navigate(`/app/${appId}/invoices/${inv.id}`, { state: { appName } });
  const gpColumns = [
    { key: 'id', label: t('invoiceId'), sortKey: 'id', width: 119, render: (inv) => <AppTableLink strong onClick={() => openInvoice(inv)}>{inv.id}</AppTableLink> },
    { key: 'receptionDate', label: t('receptionDate'), sortKey: 'receptionDate', width: 151, render: (inv) => formatDate(inv.receptionDate || inv.date, '-') },
    { key: 'emailReceptionDate', label: t('emailReceptionDate'), sortKey: 'emailReceptionDate', width: 188, render: (inv) => formatDateTime(inv.emailReceptionDate, '-') },
    { key: 'invoice1a', label: t('firstInvoice'), sortKey: 'invoice1a', width: 155 },
    { key: 'invoice2a', label: t('secondInvoice'), sortKey: 'invoice2a', width: 155 },
    { key: 'countryStation', label: t('countryStation'), sortKey: 'countryStation', width: 147 },
    { key: 'vendorName', label: t('vendorName'), sortKey: 'vendorName', width: 109, render: (inv) => inv.vendorName || inv.customer || '-' },
    { key: 'cuit', label: t('cuit'), sortKey: 'cuit', width: 150 },
    {
      key: 'status',
      label: t('status'),
      sortKey: 'status',
      width: 150,
      render: (inv) => <AppStatusBadge tone={statuses.find((s) => s.code === inv.status)?.color || 'neutral'}>{getStatusLabel(inv.status)}</AppStatusBadge>
    }
  ];

  const cellInput = 'p-[0.3rem_0.5rem] text-[0.82rem]';

  /** Bulk upload row for SJO; list cells keep a value from a file that is not a known option, marked "?". */
  const renderSjoBulkRow = (row, idx) => {
    const listCell = (key, list) => (
      <td>
        <select className={`input-field ${cellInput} min-w-[88px]`} value={row[key]} onChange={(e) => handleBulkRowChange(idx, key, e.target.value)}>
          <option value="">--</option>
          {row[key] && !list.some((o) => o.code === row[key]) && <option value={row[key]}>{row[key]} (?)</option>}
          {list.map((o) => <option key={o.id} value={o.code}>{o.code}</option>)}
        </select>
      </td>
    );
    const textCell = (key, max, width) => (
      <td>
        <input type="text" className={`input-field ${cellInput} ${width}`} maxLength={max} value={row[key]} onChange={(e) => handleBulkRowChange(idx, key, e.target.value)} />
      </td>
    );
    return (
      <tr key={idx}>
        {textCell('id', 60, 'w-[130px]')}
        {listCell('country', sjoOptions.countries)}
        {listCell('businessUnit', sjoOptions.businessUnits)}
        {listCell('erp', sjoOptions.erpSystems)}
        {textCell('idFiscal', 30, 'w-[110px]')}
        {textCell('abNumber', 30, 'w-[95px]')}
        {textCell('abName', 255, 'w-[130px]')}
        <td>
          <div className="flex flex-col gap-[0.15rem] text-[0.75rem] whitespace-nowrap">
            {SJO_FLAGS.map(([key, label]) => (
              <label key={key} className="flex items-center gap-[0.3rem] cursor-pointer">
                <input type="checkbox" className="accent-(--primary-color)" checked={!!row[key]} onChange={(e) => handleBulkRowChange(idx, key, e.target.checked)} />
                {t(key, label)}
              </label>
            ))}
          </div>
        </td>
        <td>
          <select className={`input-field ${cellInput}`} value={row.status} onChange={(e) => handleBulkRowChange(idx, 'status', e.target.value)}>
            {statusOptions}
          </select>
        </td>
        <td className="text-center">
          <button type="button" className="btn btn-outline p-[0.3rem] text-[#ef4444] border-transparent" onClick={() => handleRemoveBulkRow(idx)} title="Remove Row">
            <Trash2 size={16} />
          </button>
        </td>
      </tr>
    );
  };

  return (
    <div>
      {modern ? (
        <>
          {/* Figma General Payments (node 49:11050): search, Status filter and the two actions, then the table with its footer */}
          <AppTableToolbar
            className="mb-4"
            search={(
              <AppSearchInput
                value={searchQuery}
                placeholder={t('searchInvoicesPlaceholder')}
                onChange={(text) => {
                  setSearchQuery(text);
                  setPage(1);
                }}
              />
            )}
            filters={(
              <AppDropdown
                labelPosition="inline"
                label={t('status', 'Status')}
                options={[{ value: 'ALL', label: t('all', 'All') }, ...statuses.map((s) => ({ value: s.code, label: getStatusLabel(s.code) }))]}
                value={statusFilter}
                onChange={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
              />
            )}
            actions={(
              <>
                <AppButton variant="secondary" size="xs" startIcon={<img src={uploadIcon} alt="" />} onClick={() => setShowNewBulkModal(true)}>
                  {t('bulkUpload', 'Bulk Upload')}
                </AppButton>
                <AppButton size="xs" startIcon={<img src={plusIcon} alt="" />} onClick={handleOpenCreateModal}>
                  {t('createInvoice', 'Create Invoice')}
                </AppButton>
              </>
            )}
          />
          <AppTable
            columns={gpColumns}
            rows={sortedInvoices}
            rowKey="id"
            sortKey={sortColumn}
            sortDirection={sortDirection}
            onSort={handleSort}
            loading={loading}
            error={loadError ? (loadError.detail || t('loadInvoicesFailed', 'Failed to load the invoices.')) : undefined}
            emptyMessage={t('noInvoicesFound')}
            footer={(
              <AppPager
                page={page}
                limit={limit}
                totalItems={totalItems}
                totalPages={totalPages}
                loading={loading}
                onPageChange={setPage}
                onLimitChange={(value) => {
                  setLimit(value);
                  setPage(1);
                }}
              />
            )}
          />
        </>
      ) : (
      <>
      {/* Toolbar: Search Box, Filter & Actions (Single Create & Bulk Upload) */}
      <div className="flex-between mb-5 gap-4 flex-wrap">
        {/* Search Box */}
        <div className="relative flex-1 min-w-[260px]">
          <input
            type="text"
            className="input-field pl-[2.4rem]"
            placeholder={t('searchInvoicesPlaceholder')}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
          />
          <Search size={18} color="var(--text-secondary)" className="absolute left-[0.8rem] top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Filter Dropdown */}
          <div className="flex items-center gap-2">
            <Filter size={18} color="var(--text-secondary)" />
            <select
              className="input-field w-[160px]"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">{t('allStatuses')}</option>
              {statusOptions}
            </select>
          </div>

          {/* Bulk Invoice Upload Button */}
          <button
            className="btn btn-outline inline-flex items-center gap-[0.4rem] border-(--primary-color) text-(--primary-color)"
            onClick={handleOpenBulkModal}
          >
            <Upload size={18} /> {t('bulkUpload', 'Bulk Upload')}
          </button>

          {/* Single Create Invoice Button (ROSPBU: its own page with the ROSPBU fields) */}
          <button
            className="btn btn-primary inline-flex items-center gap-[0.4rem]"
            onClick={appId === 'rospbu' ? () => navigate(`/app/${appId}/invoices/new`) : handleOpenCreateModal}>
            <Plus size={18} /> {t('createInvoice', 'Create Invoice')}
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th className="sortable-header" onClick={() => handleSort('id')}>
                {t('invoiceId')} {renderSortIcon('id')}
              </th>
              {columns.map((col) => (col.sortKey ? (
                <th key={col.key} className="sortable-header" onClick={() => handleSort(col.sortKey)}>
                  {col.label} {renderSortIcon(col.sortKey)}
                </th>
              ) : (
                <th key={col.key}>{col.label}</th>
              )))}
              <th className="sortable-header" onClick={() => handleSort('status')}>
                {t('status')} {renderSortIcon('status')}
              </th>
              <th className="text-right">{t('action')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + 3} className="text-center p-10 text-(--text-secondary)">
                  {t('loadingInvoices')}
                </td>
              </tr>
            ) : sortedInvoices.map((inv) => (
              <tr key={inv.id}>
                <td>
                  <span
                    className="cell-link"
                    onClick={() => navigate(`/app/${appId}/invoices/${inv.id}`, { state: { appName } })}
                  >
                    {inv.id}
                  </span>
                </td>
                {columns.map((col) => (
                  <td key={col.key}>{col.render ? col.render(inv) : (valueAt(inv, col.key) || '-')}</td>
                ))}
                <td>
                  <span className={`badge ${getStatusBadge(inv.status)}`}>
                    {getStatusLabel(inv.status)}
                  </span>
                </td>
                <td className="text-right">
                  <button
                    className="btn btn-outline p-[0.2rem_0.6rem] text-[0.75rem]"
                    onClick={() => {
                      const cleanPath = location.pathname.replace(/\/$/, '');
                      const targetUrl = cleanPath.includes('/invoices')
                        ? `${cleanPath}/${inv.id}`
                        : `/app/${appId}/invoices/${inv.id}`;
                      navigate(targetUrl, { state: { appName } });
                    }}
                  >
                    <Eye size={14} /> {t('view')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && sortedInvoices.length === 0 && (
          <div className="p-10 text-center text-(--text-secondary)">
            {t('noInvoicesFound')}
          </div>
        )}
      </div>

      {/* Online Pagination Controls */}
      <div className="pagination-container">
        <div className="pagination-info">
          {t('showingRecords', { start: totalItems === 0 ? 0 : (page - 1) * limit + 1, end: Math.min(page * limit, totalItems), total: totalItems })}
        </div>

        <div className="pagination-controls">
          <label className="text-[0.85rem] text-(--text-secondary) mr-2">{t('rowsPerPage')}</label>
          <select
            className="input-field w-[70px] p-[0.25rem_0.5rem] mr-4"
            value={limit}
            onChange={(e) => {
              setLimit(parseInt(e.target.value));
              setPage(1);
            }}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
          </select>

          <button
            className="pagination-btn"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
          >
            <ChevronLeft size={16} /> {t('previous')}
          </button>

          <span className="pagination-page">{page}</span>
            <span className="pagination-of">{t('pageOfTotal', { totalPages })}</span>

          <button
            className="pagination-btn"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
          >
            {t('next')} <ChevronRight size={16} />
          </button>
        </div>
      </div>

      </>
      )}

      {/* New Create Invoice (Figma node 82:12936), General Payments */}
      {modern && showCreateModal && (
        <CreateInvoiceModal
          appId={appId}
          onClose={() => setShowCreateModal(false)}
          onCreated={(id) => {
            setShowCreateModal(false);
            setReloadKey((k) => k + 1);
            showToast(`${t('invoiceCreatedSuccess', 'Invoice created successfully!')} (${id})`);
          }}
        />
      )}

      {/* Single Create Invoice Modal (old look: SJO / ROSPBU) */}
      {!modern && showCreateModal && (
        <div className="fixed inset-0 bg-[rgba(0,0,0,0.75)] backdrop-blur-[8px] z-1000 flex items-center justify-center p-4">
          <div className={`glass-panel w-full ${sjo ? 'max-w-[660px]' : 'max-w-[580px]'} max-h-[92vh] overflow-y-auto p-8 bg-(--bg-color) border border-(--border-color) shadow-[0_25px_50px_rgba(0,0,0,0.5)]`}>
            <div className="flex-between mb-5">
              <h3 className="text-[1.25rem] text-(--text-primary) flex items-center gap-2">
                <Plus size={20} color="var(--primary-color)" />
                {t('createNewInvoice', 'Create New Invoice')} ({appName})
              </h3>
              <button type="button" className="btn btn-outline p-[4px_8px]" onClick={() => setShowCreateModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit}>
              {sjo && (
                <>
                  <div className="sjo-form-grid">
                    <AppField label={t('invoiceId')}>
                      <input
                        type="text"
                        className="input-field"
                        value={newInvoiceData.id}
                        onChange={(e) => setNewInvoiceData({ ...newInvoiceData, id: e.target.value })}
                        maxLength={60}
                        required
                      />
                    </AppField>
                    <AppField label={t('assignTo', 'Assign To')}>
                      <select
                        className="input-field"
                        value={newInvoiceData.assignedUserId}
                        onChange={(e) => setNewInvoiceData({ ...newInvoiceData, assignedUserId: e.target.value })}
                      >
                        <option value="">--{t('none', 'None')}--</option>
                        {assignees.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                    </AppField>
                  </div>
                  <SjoFlagInputs form={newInvoiceData} onChange={setNewInvoiceData} />
                  <div className="sjo-form-grid">
                    <SjoFieldInputs form={newInvoiceData} onChange={setNewInvoiceData} options={sjoOptions} />
                  </div>
                </>
              )}

              {!sjo && (
              <>
              <div className="grid grid-cols-[1fr_1fr] gap-4">
                <div className="input-group">
                  <label>{t('invoiceId')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={newInvoiceData.id}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, id: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label>{t('vendorName')}</label>
                  <select
                    className="input-field"
                    value={newInvoiceData.vendorName}
                    onChange={(e) => handleVendorChange(e.target.value)}
                  >
                    {VENDORS_LIST.map((v) => (
                      <option key={v.name} value={v.name}>{v.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_1fr] gap-4">
                <div className="input-group">
                  <label>{t('cuit')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={newInvoiceData.cuit}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, cuit: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label>{t('countryStation')}</label>
                  <select
                    className="input-field"
                    value={newInvoiceData.countryStation}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, countryStation: e.target.value })}
                  >
                    {STATIONS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_1fr] gap-4">
                <div className="input-group">
                  <label>{t('firstInvoice')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={newInvoiceData.invoice1a}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, invoice1a: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>{t('secondInvoice')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={newInvoiceData.invoice2a}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, invoice2a: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_1fr] gap-4">
                <div className="input-group">
                  <label>{t('amount', 'Amount ($)')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={newInvoiceData.amount}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="input-group">
                  <label>{t('status')}</label>
                  <select
                    className="input-field"
                    value={newInvoiceData.status}
                    onChange={(e) => setNewInvoiceData({ ...newInvoiceData, status: e.target.value })}
                  >
                    {statusOptions}
                  </select>
                </div>
              </div>
              </>
              )}

              {createError && (
                <div className="form-error mt-4">
                  <AlertCircle size={15} /> {createError}
                </div>
              )}

              <div className="flex justify-end gap-3 mt-6">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  {t('cancel')}
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> {t('createInvoice', 'Create Invoice')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Bulk Upload (Figma node 49:8660), General Payments */}
      {modern && showNewBulkModal && (
        <BulkUploadModal
          appId={appId}
          onClose={() => setShowNewBulkModal(false)}
          onUploaded={(count) => {
            setShowNewBulkModal(false);
            setReloadKey((k) => k + 1);
            showToast(t('uploadSuccess', { count }));
          }}
        />
      )}

      {/* Bulk Invoice Upload Modal (old look: SJO / ROSPBU) */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-[rgba(0,0,0,0.8)] backdrop-blur-[8px] z-1000 flex items-center justify-center p-6">
          <div className="glass-panel w-full max-w-[880px] max-h-[90vh] overflow-y-auto p-8 bg-(--bg-color) border border-(--border-color) shadow-[0_25px_50px_rgba(0,0,0,0.6)] rounded-[12px]">

            {/* Modal Header */}
            <div className="flex-between mb-4 border-b border-(--border-color) pb-4">
              <div>
                <h3 className="text-[1.3rem] text-(--text-primary) flex items-center gap-[0.6rem] font-semibold">
                  <Upload size={22} color="var(--primary-color)" />
                  {t('bulkUploadTitle', 'Bulk Invoice Upload')} ({appName})
                </h3>
                <p className="text-[0.85rem] text-(--text-secondary) mt-1">
                  {t('bulkUploadSubtitle', 'Upload CSV, JSON, TXT, or PDF files to import multiple invoices at once.')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="btn btn-outline text-[0.82rem] p-[0.4rem_0.8rem] flex items-center gap-[0.4rem]"
                  onClick={handleDownloadTemplate}
                >
                  <Download size={14} /> {t('downloadTemplate', 'Download CSV Template')}
                </button>
                <button type="button" className="btn btn-outline p-[6px_10px]" onClick={() => setShowBulkModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* File Dropzone Box */}
            <div className="border-2 border-dashed border-(--border-color) rounded-[8px] p-6 text-center bg-[rgba(255,255,255,0.02)] mb-6 relative cursor-pointer">
              <input
                type="file"
                accept=".csv,.json,.txt,.pdf"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <FileUp size={36} color="var(--primary-color)" className="mb-2" />
              <div className="font-semibold text-(--text-primary) text-[0.95rem]">
                {bulkFileName ? `Selected: ${bulkFileName}` : t('dragDropFile', 'Drag and drop file here, or click to browse')}
              </div>
              <div className="text-[0.8rem] text-(--text-secondary) mt-1">
                {t('supportedFormats', 'Supports CSV, JSON, TXT, or PDF files')}
              </div>
            </div>

            {/* Error Banner if any */}
            {bulkError && (
              <div className="bg-[rgba(239,68,68,0.15)] border border-[#ef4444] text-[#ef4444] p-[0.6rem_1rem] rounded-[8px] text-[0.85rem] flex items-center gap-2 mb-4">
                <AlertCircle size={18} /> {bulkError}
              </div>
            )}

            {/* Bulk Batch Preview Table */}
            <div className="flex-between mb-3">
              <span className="text-[0.9rem] font-semibold text-(--text-primary) flex items-center gap-2">
                <FileSpreadsheet size={18} color="var(--primary-color)" />
                {t('readyToUpload', { count: bulkData.length })}
              </span>
              <button
                type="button"
                className="btn btn-outline text-[0.8rem] p-[0.35rem_0.75rem] flex items-center gap-[0.3rem]"
                onClick={handleAddBulkRow}
              >
                <Plus size={14} /> {t('addRow', 'Add Row')}
              </button>
            </div>

            <div className="table-container max-h-[280px] overflow-y-auto mb-6 border border-(--border-color) rounded-[8px]">
              <table className="text-[0.85rem]">
                <thead>
                  {sjo ? (
                    <tr>
                      <th>{t('invoiceId')}</th>
                      <th>{t('country', 'Country')} *</th>
                      <th>{t('businessUnit', 'BU')} *</th>
                      <th>{t('erp', 'ERP')} *</th>
                      <th>{t('idFiscal', 'ID Fiscal')} *</th>
                      <th>{t('abNumber', 'A.B. Number')}</th>
                      <th>{t('abName', 'A.B. Name')}</th>
                      <th>{t('flags', 'Flags')}</th>
                      <th>{t('status')}</th>
                      <th className="text-center w-[50px]">{t('action')}</th>
                    </tr>
                  ) : (
                  <tr>
                    <th>{t('invoiceId')}</th>
                    <th>{t('vendorName')}</th>
                    <th>{t('cuit')}</th>
                    <th>{t('countryStation')}</th>
                    <th>{t('amount')}</th>
                    <th>{t('status')}</th>
                    <th className="text-center w-[50px]">{t('action')}</th>
                  </tr>
                  )}
                </thead>
                <tbody>
                  {bulkData.length === 0 ? (
                    <tr>
                      <td colSpan={sjo ? 10 : 7} className="text-center p-8 text-(--text-secondary)">
                        {t('noInvoicesToUpload', 'No invoices ready for upload.')}
                      </td>
                    </tr>
                  ) : (
                    bulkData.map((row, idx) => sjo ? renderSjoBulkRow(row, idx) : (
                      <tr key={idx}>
                        <td>
                          <input
                            type="text"
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem]"
                            value={row.id}
                            onChange={(e) => handleBulkRowChange(idx, 'id', e.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem]"
                            value={row.vendorName}
                            onChange={(e) => handleBulkRowChange(idx, 'vendorName', e.target.value)}
                          >
                            {VENDORS_LIST.map((v) => (
                              <option key={v.name} value={v.name}>{v.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem]"
                            value={row.cuit}
                            onChange={(e) => handleBulkRowChange(idx, 'cuit', e.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem]"
                            value={row.countryStation}
                            onChange={(e) => handleBulkRowChange(idx, 'countryStation', e.target.value)}
                          >
                            {STATIONS_LIST.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem] w-[90px]"
                            value={row.amount}
                            onChange={(e) => handleBulkRowChange(idx, 'amount', e.target.value)}
                          />
                        </td>
                        <td>
                          <select
                            className="input-field p-[0.3rem_0.5rem] text-[0.82rem]"
                            value={row.status}
                            onChange={(e) => handleBulkRowChange(idx, 'status', e.target.value)}
                          >
                            {statusOptions}
                          </select>
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-outline p-[0.3rem] text-[#ef4444] border-transparent"
                            onClick={() => handleRemoveBulkRow(idx)}
                            title="Remove Row"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex-between border-t border-(--border-color) pt-4">
              <div className="text-[0.82rem] text-(--text-secondary)">
                {!sjo && bulkData.length > 0 && `Batch total: $${bulkData.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              </div>
              <div className="flex gap-3">
                <button type="button" className="btn btn-outline" onClick={() => setShowBulkModal(false)} disabled={bulkUploading}>
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary flex items-center gap-2"
                  onClick={handleBulkSubmit}
                  disabled={bulkUploading || bulkData.length === 0}
                >
                  <Upload size={16} />
                  {bulkUploading ? t('uploading', 'Uploading...') : `${t('uploadInvoices', 'Upload Invoices')} (${bulkData.length})`}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceList;
