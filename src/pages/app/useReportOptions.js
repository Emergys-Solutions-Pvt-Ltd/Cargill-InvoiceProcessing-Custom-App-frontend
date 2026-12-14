import { useContext, useEffect, useState } from 'react';
import { apiClient } from '../../services/network.service';
import { LanguageContext } from '../../context/LanguageContext';

/**
 * What the Report Options offer for a report kind (GET /apps/{appId}/reports/options?type=&lang=): dateFields, ranges (grouped, with fixedN / needsN / needsDates),
 * showOptions, formats, groupFields (with their date granularities), summaryFields, weekStart, fiscalYearStartMonth.
 * Range / Show / Format labels come in the screen language (`lang`), re-fetched when the user switches EN / ES; codes never change, so selections stay.
 * null until loaded / on error (the previous answer stays while a new language loads).
 */
const useReportOptions = (appId, kind) => {
  const { language } = useContext(LanguageContext);
  const [options, setOptions] = useState(null);
  useEffect(() => {
    if (!appId || !kind) return undefined;
    let alive = true;
    apiClient.get(`/apps/${appId}/reports/options`, { params: { type: kind, lang: language } })
      .then(({ data }) => alive && setOptions(data.data || data))
      .catch(() => alive && setOptions(null));
    return () => { alive = false; };
  }, [appId, kind, language]);
  return options;
};

export default useReportOptions;
