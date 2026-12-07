import React, { useContext } from 'react';
import { LanguageContext } from '../context/LanguageContext';

/** Cargill privacy notice, opened in a new tab from every page footer. */
const PRIVACY_POLICY_URL = 'https://www.cargill.com/page/employment-information-notice';

/**
 * Page footer: "© {year} Cargill, Incorporated. All Rights Reserved. | Privacy Policy".
 * Used under every page (GlobalLayout, centred) and on the Login page (its own layout via `className`).
 */
const CopyrightFooter = ({ className = 'app-copyright' }) => {
  const { t } = useContext(LanguageContext);
  return (
    <footer className={className}>
      <span>{t('copyright', { year: new Date().getFullYear() })}</span>
      <span aria-hidden="true" className="app-copyright-divider" />
      <a href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer" className="app-copyright-link">
        {t('privacyPolicy', 'Privacy Policy')}
      </a>
    </footer>
  );
};

export default CopyrightFooter;
