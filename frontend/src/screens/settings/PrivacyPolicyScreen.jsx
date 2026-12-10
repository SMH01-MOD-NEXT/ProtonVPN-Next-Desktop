import { useLocation, useNavigate } from 'react-router-dom';
import policyText from '../../assets/privacy_policy.md?raw';
import { t } from '../../i18n.js';
import { SelectionScaffold } from './SelectionScreens';
import './PrivacyPolicyScreen.css';

// Port of PrivacyPolicyScreen.kt: res/raw/privacy_policy.md is bundled unchanged and rendered line by line with the
// same minimal Markdown rules (heading prefixes, blank lines as 4dp spacers, everything else as body text).
const POLICY_LINES = policyText.split('\n');

function MarkdownLine({ line }) {
  if (line.startsWith('# ')) {
    return <h2 className="pn-headline-medium pn-privacy-line pn-privacy-line--h1">{line.substring(2)}</h2>;
  }
  if (line.startsWith('## ')) {
    return <h3 className="pn-title-large pn-privacy-line pn-privacy-line--h2">{line.substring(3)}</h3>;
  }
  if (line.startsWith('### ')) {
    return <h4 className="pn-title-medium pn-privacy-line pn-privacy-line--h3">{line.substring(4)}</h4>;
  }
  if (line.startsWith('#### ')) {
    return <h5 className="pn-body-large pn-privacy-line pn-privacy-line--h4">{line.substring(5)}</h5>;
  }
  if (line.trim() === '') {
    return <div className="pn-privacy-line__spacer" />;
  }
  return <p className="pn-body-medium pn-privacy-line pn-privacy-line--body">{line}</p>;
}

export default function PrivacyPolicyScreen() {
  const navigate = useNavigate();
  // Opened from the About screen, or from the welcome step's agreement links before login.
  const backTarget = useLocation().state?.from || '/settings/about';
  return (
    <SelectionScaffold
      title={t('settings_privacy_policy')}
      icon="ShieldHalfFilled"
      onBack={() => navigate(backTarget)}
      className="pn-privacy-screen"
    >
      <div className="pn-privacy-screen__lines">
        {POLICY_LINES.map((line, index) => <MarkdownLine key={index} line={line} />)}
      </div>
    </SelectionScaffold>
  );
}
