import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';
import {
  Eye, Search, ChevronUp, ChevronDown, ArrowUpDown,
  ChevronLeft, ChevronRight, Plus, X, Upload, FileSpreadsheet,
  Download, Trash2, AlertCircle, FileUp
} from 'lucide-react';
import { getAppName, usesNewDesign, usesNewInvoiceScreens } from '../../utils/appHelper';
import { useStatuses } from '../../services/statuses';
import {
  isSjoApp, useSjoOptions, emptySjoForm, missingSjoFields, SjoFieldInputs, SjoFlagInputs, SJO_FLAGS
} from '../../components/SjoInvoiceFields';
import { AppField } from '../../components/AppFormField';
import { formatDate, todayLocal, toUtcIso } from '../../utils/dateTime';
import { useToast } from '../../context/ToastContext';
import AppButton from '../../components/AppButton';
import ReportEntryModal from '../../components/ReportEntryModal';
import AppTable, { AppTableActionButton, AppTableLink } from '../../components/AppTable';
import AppTableToolbar from '../../components/AppTableToolbar';
import AppSearchInput from '../../components/AppSearchInput';
import AppDropdown from '../../components/AppDropdown';
import AppStatusBadge from '../../components/AppStatusBadge';
import AppPager from '../../components/AppPager';
import BulkUploadModal from '../../components/BulkUploadModal';
import CreateInvoiceModal from '../../components/CreateInvoiceModal';
import InvoiceViewModal from '../../components/InvoiceViewModal';
import AppConfirmDialog from '../../components/AppConfirmDialog';
import { defaultViewOf, loadPreferences, savePreferences } from '../../services/preferences';
import { fieldLabel, formatCell } from './reportsUi';
import uploadIcon from '../../assets/icons/table/table-upload.svg';
import plusIcon from '../../assets/icons/table/table-plus.svg';
import { fieldErrorsOf } from '../../utils/apiErrors';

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

/** API error as one line: message plus field errors (zod flattenError details). */
const apiErrorText = (err, fallback, t) => {
  const data = err.response?.data;
  if (!data) return fallback;
  const fields = Object.entries(fieldErrorsOf(err, t)).map(([k, v]) => `${k}: ${v}`);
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
  const { t } = useContext(LanguageContext);
  const statuses = useStatuses();
  const sjo = isSjoApp(appId);
  // New Figma list (toolbar, AppTable, AppPager) for the apps that moved over; the others keep the old list below
  const modern = usesNewDesign(appId);
  // New Figma Create Invoice / Bulk Upload modals exist for General Payments only; SJO has the new list but keeps its old modals
  const newForms = usesNewInvoiceScreens(appId);
  const sjoOptions = useSjoOptions(sjo);
  const [reloadKey, setReloadKey] = useState(0);
  const [createError, setCreateError] = useState('');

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
  // View filter: saved columns + filters of the app (null = built-in "All Invoices"); undefined until the user's last view is known
  const [views, setViews] = useState([]);
  const [viewId, setViewId] = useState(undefined);
  const [viewsReloadKey, setViewsReloadKey] = useState(0);
  const [viewModal, setViewModal] = useState(null);
  const [viewToDelete, setViewToDelete] = useState(null);
  const [runColumns, setRunColumns] = useState([]);
  // GP list (new design): Process + Status dropdowns and the search box instead of views (GET /apps/:appId/invoices)
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [processFilter, setProcessFilter] = useState('');
  const [processes, setProcesses] = useState([]);
  // false once the API answers 501 processFilter: the database cannot filter by process yet, the dropdown is hidden
  const [processFilterAvailable, setProcessFilterAvailable] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(sjo ? 10 : 5); // the SJO Figma frame (112:40711) shows 10 rows per page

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
  const [showReportModal, setShowReportModal] = useState(false);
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
      const { id, vendorName, cuit, countryStation, invoice1a, invoice2a, amount, receptionDate, emailReceptionDate } = newInvoiceData;
      // Email reception date/time is entered in the user's time zone; the API stores it in UTC
      payload = { id, vendorName, cuit, countryStation, invoice1a, invoice2a, amount, receptionDate, emailReceptionDate: toUtcIso(emailReceptionDate) };
    }

    try {
      const response = await apiClient.post(`/apps/${appId}/invoices`, payload);
      setShowCreateModal(false);
      setReloadKey((k) => k + 1);
      showToast(`${t('invoiceCreatedSuccess', 'Invoice created successfully!')} (${response.data?.data?.id || payload.id})`);
    } catch (err) {
      console.error('Failed to create invoice', err);
      setCreateError(apiErrorText(err, t('createInvoiceFailed', 'Failed to create the invoice'), t));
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
      // the server sets the initial status: never send one
      const payload = bulkData.map(({ status: _ignored, ...item }) => (item.emailReceptionDate ? { ...item, emailReceptionDate: toUtcIso(item.emailReceptionDate) } : { ...item }));
      await apiClient.post(`/apps/${appId}/invoices/bulk`, { invoices: payload });

      setShowBulkModal(false);
      setReloadKey((k) => k + 1);
      showToast(t('uploadSuccess', { count: payload.length }));
    } catch (err) {
      console.error('Failed bulk invoice upload', err);
      setBulkError(apiErrorText(err, 'Failed to process bulk upload. Please try again.', t));
    } finally {
      setBulkUploading(false);
    }
  };

  // Another app: start again from that app's last view (GP: from no filter)
  useEffect(() => {
    setViewId(undefined);
    setStatusFilter('ALL');
    setProcessFilter('');
    setSortColumn('');
    setPage(1);
  }, [appId]);

  // GP: the Process dropdown's options (the active processes linked to this app); SJO's Figma list has no Process filter
  useEffect(() => {
    if (!modern || sjo) return undefined;
    let active = true;
    apiClient.get(`/apps/${appId}/processes/options`)
      .then((r) => { if (active) setProcesses(Array.isArray(r.data) ? r.data : []); })
      .catch(() => { if (active) setProcesses([]); });
    return () => {
      active = false;
    };
  }, [modern, sjo, appId]);

  // GP, SJO: one page of the invoice list (search, status and process on the server; header sort on the shown page)
  useEffect(() => {
    if (!modern) return undefined;
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await apiClient.get(`/apps/${appId}/invoices`, {
          params: {
            search: searchQuery.trim().slice(0, 200) || undefined,
            status: statusFilter,
            processId: processFilter || undefined,
            page,
            limit
          }
        });
        const result = response.data || {};
        setInvoices(result.data || []);
        setTotalItems(result.totalItems || 0);
        setTotalPages(result.totalPages || 1);
      } catch (error) {
        if (error?.response?.status === 501 && error.response.data?.details?.feature === 'processFilter') {
          // the database cannot filter by process yet: hide the dropdown and list without it
          setProcessFilterAvailable(false);
          setProcessFilter('');
          return;
        }
        console.error('Failed to fetch invoices', error);
        setInvoices([]);
        setLoadError({ detail: apiErrorText(error, '') });
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [modern, appId, searchQuery, statusFilter, processFilter, page, limit, reloadKey]);

  // Views of the View filter, and the view the user chose last time in this app (preferences.defaultViews[appId])
  useEffect(() => {
    if (modern) return undefined;
    let active = true;
    Promise.all([
      apiClient.get(`/apps/${appId}/invoice-views`).then((r) => r.data?.data || []),
      loadPreferences().catch(() => ({})),
    ])
      .then(([list, prefs]) => {
        if (!active) return;
        setViews(list);
        setViewId((cur) => {
          const wanted = cur !== undefined ? cur : defaultViewOf(prefs, appId);
          return list.some((v) => v.id === wanted) ? wanted : null;
        });
      })
      .catch(() => {
        if (!active) return;
        setViews([]);
        setViewId((cur) => cur ?? null);
      });
    return () => {
      active = false;
    };
  }, [modern, appId, viewsReloadKey]);

  /** Shows a view (null = All Invoices) and remembers it for the next visit. */
  const chooseView = (id) => {
    setViewId(id);
    setSortColumn('');
    setPage(1);
    savePreferences({ defaultViews: { [appId]: id } }).catch(() => {});
  };

  // One page of the invoice list through the chosen view (search, header sort and paging on the server)
  useEffect(() => {
    if (modern || viewId === undefined) return undefined;
    const fetchInvoices = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await apiClient.post(`/apps/${appId}/invoice-views/run`, {
          viewId,
          search: searchQuery.trim().slice(0, 200),
          sortBy: sortColumn || null,
          sortDir: sortDirection,
          page,
          limit
        });
        const result = response.data || {};
        setRunColumns(result.columns || []);
        setInvoices(result.data || []);
        setTotalItems(result.totalItems || 0);
        setTotalPages(result.totalPages || 1);
      } catch (error) {
        console.error('Failed to fetch invoices', error);
        setInvoices([]);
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
  }, [modern, appId, viewId, searchQuery, sortColumn, sortDirection, page, limit, reloadKey]);

  // Column header sort (views: on the server, over every page of the view; GP: the shown page only)
  const handleSort = (columnKey) => {
    if (sortColumn === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
    if (!modern) setPage(1);
  };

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

  // Columns of the chosen view (from the run): invoice_code opens the invoice, status is a pill, other values by their type
  const openInvoice = (row) => navigate(`/app/${appId}/invoices/${row.invoice_code}`, { state: { appName } });
  const renderCell = (row, col) => {
    const value = row[col.key];
    if (col.key === 'invoice_code') {
      return modern
        ? <AppTableLink strong onClick={() => openInvoice(row)}>{value}</AppTableLink>
        : <span className="cell-link" onClick={() => openInvoice(row)}>{value}</span>;
    }
    if (col.key === 'status' && value) {
      return modern
        ? <AppStatusBadge tone={statuses.find((s) => s.code === value)?.color || 'neutral'}>{getStatusLabel(value)}</AppStatusBadge>
        : <span className={`badge ${getStatusBadge(value)}`}>{getStatusLabel(value)}</span>;
    }
    return formatCell(value, col.type, t) || '-';
  };
  const viewColumns = runColumns.map((col) => ({
    key: col.key,
    label: fieldLabel(col, t),
    sortKey: col.key,
    render: (row) => renderCell(row, col)
  }));

  // New-design list (GP, SJO): fixed columns of GET /apps/:appId/invoices (InvoiceListItem); a dotted key reads into the row (sjoFields.country.name)
  const sortValue = (row, key) => {
    const value = key === 'process' ? row.process?.name : key === 'assignedUser' ? row.assignedUser?.name : key.split('.').reduce((o, k) => o?.[k], row);
    return value === null || value === undefined ? '' : value;
  };
  const gpRows = !sortColumn ? invoices : [...invoices].sort((a, b) => {
    const x = sortValue(a, sortColumn);
    const y = sortValue(b, sortColumn);
    const cmp = typeof x === 'number' && typeof y === 'number'
      ? x - y
      : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
    return sortDirection === 'asc' ? cmp : -cmp;
  });
  const gpColumns = [
    { key: 'id', label: t('invoiceId', 'Invoice ID'), sortKey: 'id',
      render: (row) => <AppTableLink strong onClick={() => openInvoice({ invoice_code: row.id })}>{row.id}</AppTableLink> },
    { key: 'receptionDate', label: t('receptionDate', 'Reception Date'), sortKey: 'receptionDate', render: (row) => formatDate(row.receptionDate, '-') },
    { key: 'vendorName', label: t('vendorName', 'Vendor Name'), sortKey: 'vendorName', render: (row) => row.vendorName || '-' },
    { key: 'cuit', label: t('cuit', 'CUIT'), sortKey: 'cuit', render: (row) => row.cuit || '-' },
    { key: 'process', label: t('processLabel', 'Process'), sortKey: 'process', render: (row) => row.process?.name || '-' },
    { key: 'amount', label: t('amount', 'Amount ($)'), sortKey: 'amount', render: (row) => formatCell(row.amount, 'number', t) || '-' },
    { key: 'assignedUser', label: t('assignedUser', 'Assigned User'), sortKey: 'assignedUser', render: (row) => row.assignedUser?.name || '-' },
    { key: 'status', label: t('status', 'Status'), sortKey: 'status',
      render: (row) => (row.status
        ? <AppStatusBadge tone={statuses.find((s) => s.code === row.status)?.color || 'neutral'}>{getStatusLabel(row.status)}</AppStatusBadge>
        : '-') }
  ];
  // SJO (Figma 112:40711): the SJO fields of the list item (sjoFields); only the first six headers sort, Flags are the flags that are set.
  // The Action column is fixed on the right with a trash icon per row: the API has no invoice delete yet, so the icon is disabled
  // (H-FE-BE-nnn: DELETE /apps/{appId}/invoices/{id}).
  const lookupName = (ref) => ref?.name || ref?.code || '-';
  const sjoFlagsText = (row) => [['flowTurnDown', 'Flow Turn Down'], ['criticalVendor', 'Critical Vendor'], ['urgentInvoice', 'Urgent Invoice']]
    .filter(([key]) => row.sjoFields?.[key])
    .map(([key, label]) => t(key, label))
    .join(', ') || '-';
  const sjoColumns = [
    gpColumns[0],
    gpColumns[1],
    { key: 'sjoFields.country', label: t('country', 'Country'), sortKey: 'sjoFields.country.name', render: (row) => lookupName(row.sjoFields?.country) },
    { key: 'sjoFields.businessUnit', label: t('businessUnit', 'BU'), sortKey: 'sjoFields.businessUnit.name', render: (row) => lookupName(row.sjoFields?.businessUnit) },
    { key: 'sjoFields.erpSystem', label: t('erp', 'ERP'), sortKey: 'sjoFields.erpSystem.name', render: (row) => lookupName(row.sjoFields?.erpSystem) },
    { key: 'sjoFields.idFiscal', label: t('idFiscal', 'ID Fiscal'), sortKey: 'sjoFields.idFiscal', render: (row) => row.sjoFields?.idFiscal || '-' },
    { key: 'sjoFields.abNumber', label: t('abNumber', 'A.B. Number'), render: (row) => row.sjoFields?.abNumber || '-' },
    { key: 'sjoFields.abName', label: t('abName', 'A.B. Name'), render: (row) => row.sjoFields?.abName || '-' },
    { key: 'assignedUser', label: t('assignedTo', 'Assigned to'), render: (row) => row.assignedUser?.name || '-' },
    { key: 'sjoFields.flags', label: t('flags', 'Flags'), render: sjoFlagsText },
    gpColumns[7],
    {
      key: '_action',
      label: t('action', 'Action'),
      width: 84,
      align: 'center',
      pin: 'right',
      render: () => (
        <AppTableActionButton disabled icon="delete" label={t('invoiceDeleteUnavailable', 'Deleting invoices is not available yet')} />
      )
    }
  ].map((column) => (column.key === 'status' || column.key === 'assignedUser' ? { ...column, sortKey: undefined } : column));
  const listColumns = sjo ? sjoColumns : gpColumns;
  const gpFilters = (
    <div className="flex flex-wrap items-center gap-2">
      {processFilterAvailable && !sjo && (
        <AppDropdown
          labelPosition="inline"
          label={t('processLabel', 'Process')}
          searchable={processes.length > 8}
          options={[{ value: '', label: t('allProcesses', 'All Processes') }, ...processes.map((p) => ({ value: p.id, label: p.name }))]}
          value={processFilter}
          onChange={(value) => {
            setProcessFilter(value || '');
            setPage(1);
          }}
        />
      )}
      <AppDropdown
        labelPosition="inline"
        label={t('status', 'Status')}
        options={[{ value: 'ALL', label: t('allStatuses', 'All Statuses') }, ...statuses.map((s) => ({ value: s.code, label: getStatusLabel(s.code) }))]}
        value={statusFilter}
        onChange={(value) => {
          setStatusFilter(value || 'ALL');
          setPage(1);
        }}
      />
    </div>
  );

  // View filter: dropdown of the views, New View (starts from the shown one), Edit / Delete for the creator's own views
  const viewName = (v) => {
    if (v.isBuiltIn) return t('invoiceViewAll', 'All Invoices');
    return v.isOwner ? v.name : `${v.name} (${v.createdBy?.name || t('invoiceViewPublicTag', 'Public')})`;
  };
  const viewList = views.length ? views : [{ id: null, name: 'All Invoices', isBuiltIn: true }];
  const currentView = viewList.find((v) => v.id === (viewId ?? null)) || null;
  const viewControls = (
    <div className="flex flex-wrap items-center gap-2">
      <AppDropdown
        labelPosition="inline"
        label={t('invoiceView', 'View')}
        searchable={viewList.length > 8}
        options={viewList.map((v) => ({ value: v.id ?? '', label: viewName(v) }))}
        value={viewId ?? ''}
        onChange={(value) => chooseView(value || null)}
      />
      <AppButton variant="secondary" size="xs" startIcon={<Plus size={14} />} onClick={() => setViewModal({ view: currentView ? { ...currentView, id: null } : null })}>
        {t('invoiceViewNew', 'New View')}
      </AppButton>
      {currentView?.isOwner && (
        <>
          <AppTableActionButton icon="edit" label={t('invoiceViewEdit', 'Edit View')} onClick={() => setViewModal({ view: currentView })} />
          <AppTableActionButton icon="delete" label={t('invoiceViewDelete', 'Delete View')} onClick={() => setViewToDelete(currentView)} />
        </>
      )}
    </div>
  );

  const handleViewSaved = (saved) => {
    setViewModal(null);
    toast.success(t('invoiceViewSaved', 'View saved'));
    chooseView(saved.id);
    setViewsReloadKey((k) => k + 1);
    setReloadKey((k) => k + 1);
  };

  const removeView = async () => {
    await apiClient.delete(`/apps/${appId}/invoice-views/${viewToDelete.id}`);
    toast.success(t('invoiceViewDeleted', 'View deleted'));
    if (viewId === viewToDelete.id) {
      setViewId(null);
      setPage(1);
    }
    setViewsReloadKey((k) => k + 1);
  };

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
          {/* Figma General Payments (node 49:11050): search, Process and Status filters and the actions, then the table with its footer */}
          <AppTableToolbar
            className="mb-3"
            search={(
              <AppSearchInput
                value={searchQuery}
                placeholder={sjo ? t('searchByInvoiceId', 'Search by Invoice ID') : t('searchInvoicesPlaceholder')}
                onChange={(text) => {
                  setSearchQuery(text);
                  setPage(1);
                }}
              />
            )}
            filters={gpFilters}
            actions={(
              <>
                <AppButton variant="secondary" size="xs" color="neutral" onClick={() => setShowReportModal(true)}>
                  {t('reportButton', 'Report')}
                </AppButton>
                <AppButton variant="secondary" size="xs" startIcon={<img src={uploadIcon} alt="" />} onClick={newForms ? () => setShowNewBulkModal(true) : handleOpenBulkModal}>
                  {t('bulkUpload', 'Bulk Upload')}
                </AppButton>
                <AppButton size="xs" startIcon={<img src={plusIcon} alt="" />} onClick={handleOpenCreateModal}>
                  {t('createInvoice', 'Create Invoice')}
                </AppButton>
              </>
            )}
          />
          <AppTable
            columns={listColumns}
            rows={gpRows}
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
          {/* View filter */}
          {viewControls}

          {/* ROSPBU / SJO: Report pop-up listing the reports of the app's report folder */}
          {(appId === 'rospbu' || appId === 'sjo') && (
            <button className="btn btn-outline inline-flex items-center gap-[0.4rem]" onClick={() => setShowReportModal(true)}>
              {t('reportButton', 'Report')}
            </button>
          )}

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
              {viewColumns.map((col) => (
                <th key={col.key} className="sortable-header" onClick={() => handleSort(col.sortKey)}>
                  {col.label} {renderSortIcon(col.sortKey)}
                </th>
              ))}
              <th className="text-right col-pin-right">{t('action')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={viewColumns.length + 1} className="text-center p-10 text-(--text-secondary)">
                  {t('loadingInvoices')}
                </td>
              </tr>
            ) : invoices.map((inv) => (
              <tr key={inv.invoice_code}>
                {viewColumns.map((col) => (
                  <td key={col.key}>{col.render(inv)}</td>
                ))}
                <td className="text-right col-pin-right">
                  <button
                    className="btn btn-outline p-[0.2rem_0.6rem] text-[0.75rem]"
                    onClick={() => openInvoice(inv)}
                  >
                    <Eye size={14} /> {t('view')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && invoices.length === 0 && (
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
      {newForms && showCreateModal && (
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
      {!newForms && showCreateModal && (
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
      {showReportModal && (modern || appId === 'rospbu' || appId === 'sjo') && <ReportEntryModal appId={appId} onClose={() => setShowReportModal(false)} />}
      {newForms && showNewBulkModal && (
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

      {viewModal && (
        <InvoiceViewModal appId={appId} appName={appName} view={viewModal.view} onClose={() => setViewModal(null)} onSaved={handleViewSaved} />
      )}
      {viewToDelete && (
        <AppConfirmDialog
          title={t('invoiceViewDelete', 'Delete View')}
          message={t('invoiceViewDeleteConfirm', 'Delete the view "{name}"? Users who chose it will see All Invoices.').replace('{name}', viewToDelete.name)}
          onConfirm={removeView}
          onClose={() => setViewToDelete(null)}
        />
      )}
    </div>
  );
};

export default InvoiceList;
