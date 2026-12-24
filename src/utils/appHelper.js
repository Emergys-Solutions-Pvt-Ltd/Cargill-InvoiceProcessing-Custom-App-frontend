/**
 * The three invoice apps of the "Invoice Processing" menu, in menu order.
 * `id` is the route slug (/app/:id) and the permission code assigned to users.
 */
export const APPS = [
  { id: 'GP', name: 'General Payments', nameKey: 'GPFull' },
  { id: 'sjo', name: 'SJO Invoice Processing', nameKey: 'sjoFull' },
  { id: 'rospbu', name: 'ROSPBU Invoice Processing', nameKey: 'rospbuFull' }
];

/**
 * Apps whose shell and invoice list already follow the new Figma design (AppPageHeader + AppTabbedCard shell, AppTable list).
 * The others keep the old screens until their Figma frames arrive: add an id here to move an app over.
 */
const NEW_DESIGN_APPS = ['GP', 'sjo'];
export const usesNewDesign = (appId) => NEW_DESIGN_APPS.includes(appId);

/**
 * Apps whose Invoice Details page and Create Invoice / Bulk Upload modals are the GP Figma screens (GpInvoiceDetails ...).
 * SJO has its own Figma screens (SjoInvoiceDetails, SjoCreateInvoiceModal); its Bulk Upload is still the old one.
 */
const NEW_INVOICE_SCREEN_APPS = ['GP'];
export const usesNewInvoiceScreens = (appId) => NEW_INVOICE_SCREEN_APPS.includes(appId);

/** Apps whose Invoice Details is a full Figma page of its own ("Back to Invoice" + tab card, no app header). */
const NEW_DETAILS_PAGE_APPS = ['GP', 'sjo'];
export const usesNewDetailsPage = (appId) => NEW_DETAILS_PAGE_APPS.includes(appId);

/**
 * Helper to get human-readable app name from appId slug or location pathname
 */
export const getAppName = (appId, pathname = '') => {
  const fromPath = pathname.match(/^\/app\/([^/]+)/)?.[1];
  const app = APPS.find((a) => a.id === (fromPath || appId));
  if (app) return app.name;
  if (!appId) return 'Invoice Processing';

  return appId
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
