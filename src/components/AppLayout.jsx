import React, { useContext } from 'react';
import { Outlet, NavLink, useParams, useLocation } from 'react-router-dom';
import { BarChart3, FileText, Users } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { APPS, getAppName, usesNewDesign, usesNewInvoiceScreens } from '../utils/appHelper';
import AppPageHeader from './AppPageHeader';
import AppTabbedCard from './AppTabbedCard';

/** Shell of one invoice app: title + tabs (Invoices / Team Assignment / Reports) + the current page. */
const AppLayout = () => {
  const params = useParams();
  const { t } = useContext(LanguageContext);
  const { isAdmin } = useContext(AuthContext);
  const location = useLocation();
  // App routes are literal paths (e.g. "app/GP"), so derive the slug from the URL when there is no :appId param
  const appId = params.appId || location.pathname.match(/^\/app\/([^/]+)/)?.[1];
  const app = APPS.find((a) => a.id === appId);
  const appName = app ? t(app.nameKey, app.name) : getAppName(appId, location.pathname);
  const basePath = `/app/${appId}`;

  // Invoice Details (Figma node 49:11795) is a full page of its own: "Back to Invoice" and its own tab card, without this header.
  // Only the apps with the new details page (General Payments so far) get it; SJO shows its old details page inside the old shell below.
  const isDetailsPage = /^\/app\/[^/]+\/invoices\/[^/]+/.test(location.pathname);
  if (isDetailsPage && usesNewInvoiceScreens(appId)) {
    return <Outlet context={{ appName, appId }} />;
  }

  // New Figma design (General Payments, SJO): header + tab card; the other apps keep the old shell below
  if (usesNewDesign(appId) && !isDetailsPage) {
    const tabs = [
      { id: 'invoices', label: t('invoicesMenu', 'Invoices'), to: `${basePath}/invoices` },
      ...(isAdmin() ? [{ id: 'team', label: t('teamAssignment', 'Team Assignment'), to: `${basePath}/team` }] : []),
      { id: 'reports', label: t('reportsMenu', 'Reports'), to: `${basePath}/reports` },
    ];
    return (
      <div className="flex flex-col gap-5">
        <AppPageHeader title={appName} subtitle={t('appSubtitle', 'Search, review, and assign invoices for this application.')} />
        <AppTabbedCard aria-label={appName} items={tabs}>
          <Outlet context={{ appName, appId }} />
        </AppTabbedCard>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{appName}</h1>
        <p className="page-subtitle">
          {t('appSubtitle', 'Search, review and assign invoices for this application.')}
        </p>
      </div>

      <div className="tab-bar">
        <NavLink to={`${basePath}/invoices`} className={({ isActive }) => `tab-link ${isActive ? 'active' : ''}`}>
          <FileText size={15} /> {t('invoicesMenu', 'Invoices')}
        </NavLink>
        {isAdmin() && (
          <NavLink to={`${basePath}/team`} className={({ isActive }) => `tab-link ${isActive ? 'active' : ''}`}>
            <Users size={15} /> {t('teamAssignment', 'Team Assignment')}
          </NavLink>
        )}
        <NavLink to={`${basePath}/reports`} className={({ isActive }) => `tab-link ${isActive ? 'active' : ''}`}>
          <BarChart3 size={15} /> {t('reportsMenu', 'Reports')}
        </NavLink>
      </div>

      <div className="glass p-4">
        <Outlet context={{ appName, appId }} />
      </div>
    </div>
  );
};

export default AppLayout;
