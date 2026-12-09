import FlagIcon from './FlagIcon';
import MorphedLoader from './MorphedLoader';
import Ripple from './Ripple';
import ProtonIcon from './icons/ProtonIcon';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../theme/liquidGlass';
import { serverLocationTitle } from '../utils/serverDisplay';
import './ServerCard.css';

// Port of ServerCard from ServerComponents.kt (flag, location and server name on a glass card).
export default function ServerCard({ server, isConnected = false, isConnecting = false, alpha, onClick, locale }) {
  const clickable = Boolean(onClick);
  const Tag = clickable ? 'button' : 'div';
  return (
    <Tag
      type={clickable ? 'button' : undefined}
      className={LIQUID_GLASS_CLASS + ' pn-server-card' + (clickable ? ' pn-clickable pn-button-reset' : '')}
      style={liquidGlass({ radius: 24, alpha: alpha ?? (isConnected ? 0.3 : 0.4) })}
      onClick={clickable && !isConnecting ? onClick : undefined}
      disabled={clickable ? isConnecting : undefined}
    >
      <span className="pn-server-card__row">
        <span className="pn-server-card__flag">
          {isConnecting ? (
            <MorphedLoader size={20} color="var(--pn-brand-norm)" />
          ) : server?.country ? (
            <FlagIcon countryCode={server.country} width={36} height={24} />
          ) : (
            <span className="pn-server-card__earth">
              <ProtonIcon name="Earth" size={20} color="var(--pn-icon-norm)" />
            </span>
          )}
        </span>
        <span className="pn-server-card__text">
          <span className="pn-title-medium pn-ellipsis" style={{ fontWeight: 700, color: 'var(--pn-text-norm)' }}>
            {serverLocationTitle(server, locale)}
          </span>
          <span className="pn-body-medium pn-ellipsis" style={{ color: 'var(--pn-text-weak)' }}>{server?.name}</span>
        </span>
      </span>
      {clickable && <Ripple disabled={isConnecting} />}
    </Tag>
  );
}
