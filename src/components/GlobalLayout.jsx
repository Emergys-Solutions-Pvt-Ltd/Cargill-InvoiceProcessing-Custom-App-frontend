import React, { useContext, useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Globe } from 'lucide-react';
import cargillLogo from '../assets/cargill_logo.svg';
import toggleIcon from '../assets/icons/sidebar/sidebar-toggle.svg';
import creditCardIcon from '../assets/icons/sidebar/sidebar-credit-card.svg';
import creditCardActiveIcon from '../assets/icons/sidebar/sidebar-credit-card-active.svg';
import fileTextIcon from '../assets/icons/sidebar/sidebar-file-text.svg';
import fileTextActiveIcon from '../assets/icons/sidebar/sidebar-file-text-active.svg';
import fileCheckIcon from '../assets/icons/sidebar/sidebar-file-check.svg';
import fileCheckActiveIcon from '../assets/icons/sidebar/sidebar-file-check-active.svg';
import settingsIcon from '../assets/icons/sidebar/sidebar-settings.svg';
import settingsActiveIcon from '../assets/icons/sidebar/sidebar-settings-active.svg';
import chevronIcon from '../assets/icons/sidebar/sidebar-chevron.svg';
import chevronActiveIcon from '../assets/icons/sidebar/sidebar-chevron-active.svg';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { storageService } from '../services/storage.service';
import { APPS } from '../utils/appHelper';

// Figma sidebar icons: a grey and a green (active item) SVG for each
const APP_ICONS = {
  GP: { icon: creditCardIcon, activeIcon: creditCardActiveIcon },
  sjo: { icon: fileTextIcon, activeIcon: fileTextActiveIcon },
  rospbu: { icon: fileCheckIcon, activeIcon: fileCheckActiveIcon },
};
const FALLBACK_APP_ICON = APP_ICONS.sjo;
const SIDEBAR_COLLAPSED_KEY = 'sidebarCollapsed';

const getInitials = (name = '') =>
  name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';

/**
 * One collapsible menu section ("Settings" > Users / Configuration / SAP / OnBase Configuration).
 * In the collapsed (icons-only) menu a click expands the menu and opens the section.
 */
const NavSection = ({ icon, activeIcon, label, basePath, active, collapsed, onExpandMenu, children }) => {
  const [open, setOpen] = useState(active);

  // Opening a page inside the section (e.g. from a link) expands it
  useEffect(() => {
    if (active) setOpen(true);
  }, [active]);

  return (
    <div className="nav-section">
      <button
        type="button"
        className={`nav-section-header ${active ? 'active-parent' : ''}`}
        onClick={() => {
          if (collapsed) {
            onExpandMenu();
            setOpen(true);
          } else {
            setOpen((o) => !o);
          }
        }}
        aria-expanded={collapsed ? false : open}
        aria-label={collapsed ? label : undefined}
        title={collapsed ? label : undefined}
        data-base-path={basePath}
      >
        <span className="nav-section-left">
          <img className="nav-icon" src={active ? activeIcon : icon} alt="" />
          <span className="nav-label">{label}</span>
        </span>
        <img className="nav-chevron" src={active ? chevronActiveIcon : chevronIcon} alt="" />
      </button>
      {open && !collapsed && <div className="nav-submenu">{children}</div>}
    </div>
  );
};

const SubItem = ({ to, label, end = false, forceActive = false }) => (
  <NavLink to={to} end={end} className={({ isActive }) => `nav-subitem ${isActive || forceActive ? 'active' : ''}`}>
    {label}
  </NavLink>
);

const GlobalLayout = () => {
  const { user, logout, isAdmin, hasAppAccess } = useContext(AuthContext);
  const { language, toggleLanguage, t } = useContext(LanguageContext);
  const navigate = useNavigate();
  const location = useLocation();

  const canAccessAdmin = isAdmin();
  const visibleApps = APPS.filter((app) => hasAppAccess(app.id));
  const roleLabel = canAccessAdmin ? 'Admin' : 'User';

  // Menu collapsed to icons only; remembered in this browser
  const [collapsed, setCollapsed] = useState(() => storageService.get(SIDEBAR_COLLAPSED_KEY) === true);
  const setMenuCollapsed = (value) => {
    setCollapsed(value);
    storageService.set(SIDEBAR_COLLAPSED_KEY, value);
  };
  const toggleLabel = collapsed ? t('expandMenu', 'Expand menu') : t('collapseMenu', 'Collapse menu');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {/* Top header: brand on the left, signed-in user on the right */}
      <header className="top-header">
        <div className="top-header-brand">
          <img src={cargillLogo} alt="Cargill" />
          <span className="top-header-divider" />
          {t('app_title', 'LATAM Invoice Workflow')}
        </div>

        <div className="top-header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleLanguage}
            title="Switch Language (English / Español)"
          >
            <Globe size={15} />
            {language === 'en' ? 'ES' : 'EN'}
          </button>
          <button type="button" className="icon-btn" onClick={handleLogout} title={t('logout')}>
            <LogOut size={15} />
          </button>

          <div className="user-chip">
            <span className="avatar">{getInitials(user?.name)}</span>
            <div>
              <div className="user-chip-name">{user?.name}</div>
              <div className="user-chip-role">{roleLabel}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="app-container">
        <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
          <nav className="sidebar-nav" aria-label={t('menu', 'Menu')}>
            <div className="sidebar-section-label">
              <span className="nav-label">{t('menuApps', 'MENU APPS')}</span>
              <button
                type="button"
                className="sidebar-toggle"
                onClick={() => setMenuCollapsed(!collapsed)}
                aria-label={toggleLabel}
                aria-expanded={!collapsed}
                title={toggleLabel}
              >
                <img src={toggleIcon} alt="" />
              </button>
            </div>

            {/* One entry per app; its pages (Invoices / Team Assignment) are tabs inside the app */}
            {visibleApps.map((app) => {
              const basePath = `/app/${app.id}`;
              const inApp = location.pathname.startsWith(`${basePath}/`) || location.pathname === basePath;
              const { icon, activeIcon } = APP_ICONS[app.id] ?? FALLBACK_APP_ICON;
              return (
                <NavLink
                  key={app.id}
                  to={`${basePath}/invoices`}
                  className={`nav-item ${inApp ? 'active' : ''}`}
                  title={collapsed ? t(app.nameKey, app.name) : undefined}
                  aria-label={collapsed ? t(app.nameKey, app.name) : undefined}
                >
                  <img className="nav-icon" src={inApp ? activeIcon : icon} alt="" />
                  <span className="nav-label">{t(app.nameKey, app.name)}</span>
                </NavLink>
              );
            })}

            {canAccessAdmin && (
              <NavSection
                icon={settingsIcon}
                activeIcon={settingsActiveIcon}
                label={t('settings')}
                basePath="/settings"
                active={location.pathname.startsWith('/settings')}
                collapsed={collapsed}
                onExpandMenu={() => setMenuCollapsed(false)}
              >
                <SubItem to="/settings/users" label={t('usersMenu', 'Users')} />
                <SubItem to="/settings/configuration" label={t('configurationMenu', 'Configuration')} />
                <SubItem to="/settings/sap-configuration" label={t('sapConfigurationMenu', 'SAP Configuration')} />
                <SubItem to="/settings/onbase-configuration" label={t('onbaseConfigurationMenu', 'OnBase Configuration')} />
                <SubItem to="/settings/email-configuration" label={t('emailConfigurationMenu', 'Email Configuration')} />
              </NavSection>
            )}
          </nav>
        </aside>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default GlobalLayout;
