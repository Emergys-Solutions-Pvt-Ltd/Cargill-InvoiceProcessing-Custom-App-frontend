import { useContext, useEffect, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { clearPreferences, loadPreferences, savePreferences } from '../services/preferences';

/**
 * Keeps the screen language in the signed-in user's preferences (server), so it follows the user to another browser.
 * On sign-in: the saved language is applied (none saved yet: the current one is saved). Afterwards every language change is saved.
 * Renders nothing; sits inside AuthProvider and LanguageProvider (App.jsx).
 */
const PreferencesSync = () => {
  const { user } = useContext(AuthContext);
  const { language, setLanguage } = useContext(LanguageContext);
  // language known to be on the server for this user; null = not loaded yet (no saving until then)
  const saved = useRef(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    saved.current = null;
    if (!userId) {
      clearPreferences();
      return undefined;
    }
    let active = true;
    loadPreferences(true)
      .then((prefs) => {
        if (!active) return;
        if (prefs.language === 'en' || prefs.language === 'es') {
          saved.current = prefs.language;
          setLanguage(prefs.language);
        } else {
          saved.current = '';
        }
      })
      .catch(() => {
        // preferences are a convenience: the screens work with the local language
      });
    return () => {
      active = false;
    };
    // setLanguage is a state setter (stable)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (!userId || saved.current === null || saved.current === language) return;
    saved.current = language;
    savePreferences({ language }).catch(() => {});
  }, [userId, language]);

  return null;
};

export default PreferencesSync;
