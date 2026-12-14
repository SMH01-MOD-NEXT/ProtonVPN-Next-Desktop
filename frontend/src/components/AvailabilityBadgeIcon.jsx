import ProtonIcon from './icons/ProtonIcon';
import { t } from '../i18n.js';
import './AvailabilityBadgeIcon.css';

// Port of AvailabilityBadgeIcon.kt: server scanner verdict next to a country, city or server.
// Green check - available, yellow check - not every server is available, red cross - blocked,
// yellow dot - could not verify. Nothing is rendered until the place was checked.
const BADGES = {
  ALL_AVAILABLE: { icon: 'Checkmark', color: 'var(--pn-notification-success)', label: 'server_scan_badge_available' },
  PARTIAL: { icon: 'Checkmark', color: 'var(--pn-notification-warning)', label: 'server_scan_badge_partial' },
  ALL_BLOCKED: { icon: 'Cross', color: 'var(--pn-notification-error)', label: 'server_scan_badge_blocked' },
  UNKNOWN: { icon: null, color: null, label: 'server_scan_badge_unknown' },
};

export default function AvailabilityBadgeIcon({ badge, className = '' }) {
  const spec = badge ? BADGES[badge] : null;
  if (!spec) return null;
  return (
    <span className={`pn-availability-badge ${className}`.trim()} role="img" aria-label={t(spec.label)} title={t(spec.label)}>
      {spec.icon
        ? <ProtonIcon name={spec.icon} size={18} color={spec.color} />
        : <span className="pn-availability-badge__dot" />}
    </span>
  );
}
