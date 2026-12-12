function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const key of Object.keys(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const val = obj[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      keys.push(...flattenKeys(val, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

/**
 * Validates that all 4 language dictionaries have identical keys.
 * Logs clear development warnings if any key is missing or extra.
 */
export function validateTranslations(translationsMap) {
  const baseKeys = flattenKeys(translationsMap.en);
  const baseSet = new Set(baseKeys);
  const report = { valid: true, missingByLang: {}, extraByLang: {} };

  for (const lang of ['kn', 'bn', 'hi']) {
    const dict = translationsMap[lang];
    if (!dict) {
      report.valid = false;
      report.missingByLang[lang] = baseKeys;
      continue;
    }
    const langKeys = flattenKeys(dict);
    const langSet = new Set(langKeys);

    const missing = baseKeys.filter((k) => !langSet.has(k));
    const extra = langKeys.filter((k) => !baseSet.has(k));
    const empty = langKeys.filter((k) => {
      const val = getTranslation(dict, k);
      return typeof val === 'string' && val.trim() === '';
    });

    if (missing.length > 0 || extra.length > 0 || empty.length > 0) {
      report.valid = false;
      report.missingByLang[lang] = missing;
      report.extraByLang[lang] = extra;
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(`[i18n] Translation key/value mismatch in "${lang}":`, { missing, extra, empty });
      }
    }
  }

  return report;
}

/**
 * Safe nested lookup that never silently falls back to English.
 */
export function getTranslation(dict, path) {
  const parts = path.split('.');
  let curr = dict;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in curr) {
      curr = curr[part];
    } else {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(`[i18n] Missing translation key: "${path}"`);
      }
      return `[missing:${path}]`;
    }
  }
  return curr;
}
