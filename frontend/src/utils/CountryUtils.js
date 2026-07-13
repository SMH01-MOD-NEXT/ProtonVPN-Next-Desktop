/**
 * Utility for country-related data and localization.
 */

export const CountryUtils = {
  /**
   * Returns localized country name.
   * @param {string} countryCode ISO 3166-1 alpha-2 code.
   * @param {string} locale e.g. 'en-US', 'ru-RU'.
   * @returns {string}
   */
  getCountryName: (countryCode, locale = 'en-US') => {
    if (!countryCode) return '';
    const baseCode = countryCode.split('-')[0].toUpperCase();
    // Normalize locale for Intl: ru_RU -> ru-RU
    const normalizedLocale = locale.replace('_', '-');
    try {
      const displayNames = new Intl.DisplayNames([normalizedLocale], { type: 'region' });
      return displayNames.of(baseCode) || baseCode;
    } catch (e) {
      return baseCode;
    }
  },

  /**
   * Returns an emoji flag for a country code.
   * @param {string} countryCode
   * @returns {string}
   */
  getEmojiFlag: (countryCode) => {
    if (!countryCode || countryCode.length < 2) return '🌍';
    const baseCode = countryCode.split('-')[0].toUpperCase();
    const codePoints = baseCode
      .split('')
      .map(char => 127397 + char.charCodeAt());
    return String.fromCodePoint(...codePoints);
  },

  /**
   * Returns the path to the flag icon.
   * We will store flags in public/assets/flags/ as PNG or SVG.
   * @param {string} countryCode
   * @returns {string}
   */
  getFlagUrl: (countryCode) => {
    if (!countryCode) return null;
    const baseCode = countryCode.split('-')[0].toLowerCase();
    // Use relative path for maximum compatibility in Electron
    return `flags/${baseCode}.svg`;
  }
};
