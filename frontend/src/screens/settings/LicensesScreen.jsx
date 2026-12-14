import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { SelectionScaffold } from './SelectionScreens';
import './LicensesScreen.css';

// Port of LicensesScreen.kt. The Android list names the Android libraries (AndroidX, Compose, Room, ...); the desktop
// build ships different software, so the same cards list the components bundled with the desktop app, their licenses
// taken from the installed package metadata.
const LICENSES = [
  { title: 'license_app_title', license: 'license_app_desc', url: 'https://www.gnu.org/licenses/gpl-3.0.html' },
  { title: 'license_electron_title', license: 'license_mit', url: 'https://github.com/electron/electron' },
  { title: 'license_react_title', license: 'license_mit', url: 'https://github.com/facebook/react' },
  { title: 'license_react_router_title', license: 'license_mit', url: 'https://github.com/remix-run/react-router' },
  { title: 'license_motion_title', license: 'license_mit', url: 'https://github.com/motiondivision/motion' },
  { title: 'license_mui_icons_title', license: 'license_mit', url: 'https://github.com/mui/material-ui' },
  { title: 'license_lucide_title', license: 'license_isc', url: 'https://github.com/lucide-icons/lucide' },
  { title: 'license_roboto_title', license: 'license_ofl', url: 'https://github.com/fontsource/font-files' },
  { title: 'license_sentry_title', license: 'license_mit', url: 'https://github.com/getsentry/sentry-javascript' },
  { title: 'license_flask_title', license: 'license_bsd_3', url: 'https://github.com/pallets/flask' },
  { title: 'license_flask_cors_title', license: 'license_mit', url: 'https://github.com/corydolphin/flask-cors' },
  { title: 'license_cryptography_title', license: 'license_apache_bsd', url: 'https://github.com/pyca/cryptography' },
  { title: 'license_bcrypt_title', license: 'license_apache_2', url: 'https://github.com/pyca/bcrypt' },
  { title: 'license_psutil_title', license: 'license_bsd_3', url: 'https://github.com/giampaolo/psutil' },
  { title: 'license_babel_title', license: 'license_bsd_3', url: 'https://github.com/python-babel/babel' },
  { title: 'license_amneziawg_go_title', license: 'license_mit', url: 'https://github.com/amnezia-vpn/amneziawg-go' },
  { title: 'license_netlink_title', license: 'license_apache_2', url: 'https://github.com/vishvananda/netlink' },
  { title: 'license_go_x_title', license: 'license_bsd_3', url: 'https://cs.opensource.google/go/x' }
];

function LicenseCard({ item }) {
  return (
    <div
      className={LIQUID_GLASS_CLASS + ' pn-license-card'}
      style={liquidGlass({ radius: 16, alpha: 0.4, shadowElevation: 0 })}
    >
      <p className="pn-title-medium pn-license-card__title">{t(item.title)}</p>
      <p className="pn-body-medium pn-license-card__license">{t(item.license)}</p>
      <p className="pn-body-small pn-license-card__url">{item.url}</p>
    </div>
  );
}

export default function LicensesScreen() {
  const navigate = useNavigate();
  return (
    <SelectionScaffold
      title={t('licenses_title')}
      icon="FileLines"
      description={t('settings_licenses_desc')}
      onBack={() => navigate('/settings/about')}
      className="pn-licenses-screen"
    >
      <div className="pn-selection-screen__content pn-selection-screen__body">
        <div className="pn-licenses-screen__list">
          {LICENSES.map((item) => <LicenseCard key={item.title} item={item} />)}
        </div>
      </div>
    </SelectionScaffold>
  );
}
