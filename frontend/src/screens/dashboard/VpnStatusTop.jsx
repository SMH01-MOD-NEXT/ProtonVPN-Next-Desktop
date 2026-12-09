import MorphedLoader from '../../components/MorphedLoader';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { AnimatedContent } from '../../components/material';
import { t } from '../../i18n.js';

// Port of VpnStatusTop: the lock / loader above the map, switched with AnimatedContent.
export default function VpnStatusTop({ vpnState }) {
  return (
    <AnimatedContent targetState={vpnState} itemClassName="pn-vpn-status-top__item">
      {(state) => {
        if (state === 'CONNECTED') {
          return (
            <div className="pn-vpn-status-top__connected">
              <ProtonIcon name="LockFilled" size={32} color="var(--pn-notification-success)" />
              <span className="pn-title-large" style={{ fontWeight: 700, color: 'var(--pn-notification-success)' }}>
                {t('status_connected')}
              </span>
            </div>
          );
        }
        if (state === 'CONNECTING' || state === 'VERIFYING') {
          return <MorphedLoader size={32} color="var(--pn-brand-norm)" />;
        }
        return <ProtonIcon name="LockOpenFilled2" size={32} color="var(--pn-notification-error)" />;
      }}
    </AnimatedContent>
  );
}
