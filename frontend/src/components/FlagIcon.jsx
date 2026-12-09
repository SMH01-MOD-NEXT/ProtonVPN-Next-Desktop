import { CountryUtils } from '../utils/CountryUtils';

/** Flag key used for Android's R.drawable.flag_fastest. */
export const FLAG_FASTEST = 'fastest';

// Port of FlagIcon.kt: the flag is centre-cropped into the requested size with 4dp corners.
export default function FlagIcon({ countryCode, width, height, cornerRadius = 4 }) {
  const src = CountryUtils.getFlagUrl(countryCode);
  if (!src) return null;
  return (
    <img
      className="pn-flag-icon"
      src={src}
      alt=""
      draggable={false}
      style={{ width, height, borderRadius: cornerRadius, objectFit: 'cover', display: 'block', flex: 'none' }}
    />
  );
}
