import ProtonIcon from './icons/ProtonIcon';
import { IconButton } from './material';
import { t } from '../i18n.js';
import './CommonHeader.css';

// Port of NavigationHeader from CommonHeader.kt: back IconButton (ArrowLeft, textNorm), 8dp gap,
// titleLarge bold title taking the remaining width, then the optional actions.
// Callers that pass Modifier.padding(...) on Android pass the summed padding through style.
export function NavigationHeader({ title, onBack, actions, className = '', style }) {
  return (
    <div className={'pn-navigation-header ' + className} style={style}>
      <IconButton onClick={onBack} label={t('desc_back_button')}>
        <ProtonIcon name="ArrowLeft" size={24} color="var(--pn-text-norm)" />
      </IconButton>
      <span className="pn-title-large pn-navigation-header__title">{title}</span>
      {actions}
    </div>
  );
}

// Port of MainHeader: headlineMedium bold text with 8dp horizontal and 24dp vertical padding.
export function MainHeader({ text, className = '', style }) {
  return (
    <div role="heading" aria-level={1} className={'pn-headline-medium pn-main-header ' + className} style={style}>
      {text}
    </div>
  );
}
