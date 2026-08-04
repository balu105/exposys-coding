/**
 * OneCompiler Language Mapping
 * Maps frontend language names to OneCompiler API language identifiers
 */

export const LANGUAGE_MAP = {
  python: 'python',
  javascript: 'javascript',
  js: 'javascript',
  nodejs: 'javascript',
  java: 'java',
  cpp: 'cpp',
  c: 'c',
};

export const SUPPORTED_LANGUAGES = Object.keys(LANGUAGE_MAP);

/**
 * Get OneCompiler language identifier
 * @param {string} language - Frontend language name
 * @returns {string} OneCompiler language identifier
 */
export const getLanguageId = (language) => {
  const normalized = language?.toLowerCase();
  return LANGUAGE_MAP[normalized];
};

/**
 * Validate language is supported
 * @param {string} language - Language to validate
 * @returns {boolean}
 */
export const isLanguageSupported = (language) => {
  return SUPPORTED_LANGUAGES.includes(language?.toLowerCase());
};

/**
 * Get language display name
 * @param {string} language - Language identifier
 * @returns {string}
 */
export const getLanguageName = (language) => {
  const map = {
    python3: 'Python',
    javascript: 'JavaScript',
    java: 'Java',
    cpp: 'C++',
    c: 'C',
  };
  return map[language] || language;
};
