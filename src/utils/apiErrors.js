/*
 * Save errors of the API: a rejected save is a 400 { message, details: { fieldErrors: { <camelCase key>: reason } } }.
 * The `message` is built from database column names and is English only ("Cannot save: first_invoice_number (...)"), so a response
 * with field errors is toasted with a translated generic text and the reasons are drawn at the fields. Other errors (404, 409 ...)
 * keep the API message.
 *
 *   setFieldErrors(fieldErrorsOf(err, t));
 *   toast.error(saveErrorMessage(err, t, t('saveFailed', 'Failed to save')));
 */

/** One param as text: a list ("values") is joined, everything else is shown as is. */
const paramText = (value) => (Array.isArray(value) ? value.join(', ') : value);

/**
 * The reason of one field in the app language, from its `fieldErrorCodes` entry { code, params } (keys `fieldError.<code>` in en / es.json,
 * parameters as {max}, {min} ...). Without `t`, without a code, with `other`, or with a code that has no text, the English reason
 * of `fieldErrors` is returned.
 */
const reasonOf = (entry, english, t) => {
  const code = entry?.code;
  if (!t || !code || code === 'other') return english;
  const params = Object.fromEntries(Object.entries(entry.params || {}).map(([k, v]) => [k, paramText(v)]));
  // variants of a code that carry a parameter or flag: "Must be one of: {values}", "Must be greater than {min}" (not inclusive)
  const variants = [];
  if (params.values !== undefined) variants.push(`${code}_of`);
  if (entry.params?.inclusive === false) variants.push(`${code}_exclusive`);
  variants.push(code);
  for (const variant of variants) {
    const key = `fieldError.${variant}`;
    const text = t(key, params);
    if (text !== key) return text;
  }
  return english;
};

/**
 * The field errors of an API error as { key: reason }; {} when there are none. With `t` the reason is translated through
 * `details.fieldErrorCodes` (absent on schema `latam`: the English `fieldErrors` text is shown then).
 */
export const fieldErrorsOf = (err, t) => {
  const details = err?.response?.data?.details;
  const raw = details?.fieldErrors;
  if (!raw || typeof raw !== 'object') return {};
  const codes = details.fieldErrorCodes || {};
  return Object.fromEntries(Object.entries(raw).map(([key, reason]) => [key, reasonOf(codes[key], [].concat(reason)[0], t)]));
};

/** The text of the error toast: the generic translated text when the response has field errors, else the API message or `fallback`. */
export const saveErrorMessage = (err, t, fallback) => (
  Object.keys(fieldErrorsOf(err)).length > 0
    ? t('fieldErrorsToast', 'Some fields need attention. Check the marked fields.')
    : (err?.response?.data?.message || fallback)
);
