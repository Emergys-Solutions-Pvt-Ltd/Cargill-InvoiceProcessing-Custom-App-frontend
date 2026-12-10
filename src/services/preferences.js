import { apiClient } from './network.service';

/*
 * The signed-in user's UI preferences, stored on the server (app_auth.users.preferences):
 *   { language?: 'en' | 'es', defaultViews?: { <appId>: viewId } }   (defaultViews = last invoice list view per app module)
 * GET / PUT /api/auth/me/preferences. Kept in memory once loaded, so pages read them without another call.
 */

let cache = null;
let pending = null;

/** The preferences ({} when none); loaded once per sign-in unless `force`. */
export const loadPreferences = (force = false) => {
  if (cache && !force) return Promise.resolve(cache);
  if (!pending) {
    pending = apiClient.get('/auth/me/preferences')
      .then((r) => {
        cache = r.data && typeof r.data === 'object' ? r.data : {};
        return cache;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
};

/** Changes some preferences (only the keys given; a null view forgets that app's view). Resolves to every preference. */
export const savePreferences = (changes) => apiClient.put('/auth/me/preferences', changes).then((r) => {
  cache = r.data?.data || { ...(cache || {}), ...changes };
  return cache;
});

/** The last invoice list view of an app module (null = built-in "All Invoices"). */
export const defaultViewOf = (preferences, appId) => preferences?.defaultViews?.[appId] ?? null;

/** Forgets the loaded preferences (sign-out / another user). */
export const clearPreferences = () => {
  cache = null;
};
