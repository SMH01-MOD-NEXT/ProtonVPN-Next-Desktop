import Ripple from '../../components/Ripple';
import { t } from '../../i18n.js';
import ObscurableText from './ObscurableText';

// Port of LocationTextElement: translucent chip with a 1dp vertical-gradient border showing
// "country • ip" with the country emphasised. Clicking toggles IP visibility.
export default function LocationTextElement({ country, ip, isObscured, onClick }) {
  return (
    <button type="button" className="pn-location-chip pn-clickable pn-button-reset" onClick={onClick}>
      <ObscurableText
        className="pn-body-medium pn-location-chip__text"
        highlightClassName="pn-location-chip__country"
        targetText={t('location_format', country, ip)}
        highlightText={country}
        isObscured={isObscured}
      />
      <Ripple />
    </button>
  );
}
