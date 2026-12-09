import FlagIcon from './FlagIcon';
import MorphedLoader from './MorphedLoader';
import Ripple from './Ripple';
import ProtonIcon from './icons/ProtonIcon';
import { LoadIndicator, LoadProgressBar } from './LoadIndicator';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../theme/liquidGlass';
import { ServerLoadDisplayMode } from '../utils/serverLoad';
import { serverLocationTitle } from '../utils/serverDisplay';
import './ServerCard.css';

// Port of ServerCard from ServerComponents.kt: flag (or the connecting indicator), location and
// server name on a glass card, the LoadIndicator while not connecting and the LoadProgressBar
// underneath. Custom servers ("custom:" ids) have no load.
export default function ServerCard({
  server,
  isConnected = false,
  isConnecting = false,
  alpha,
  onClick,
  locale,
  loadDisplayMode = ServerLoadDisplayMode.ALL,
}) {
  const clickable = Boolean(onClick);
  const Tag = clickable ? 'button' : 'div';
  const isCustom = String(server?.id ?? '').startsWith('custom:');
  const hasLoad = server != null && server.load != null && !isCustom;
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
        {hasLoad && !isConnecting && <LoadIndicator load={server.load} displayMode={loadDisplayMode} />}
      </span>
      {hasLoad && <LoadProgressBar load={server.load} displayMode={loadDisplayMode} />}
      {clickable && <Ripple disabled={isConnecting} />}
    </Tag>
  );
}
