import { useEffect, useState } from 'react';
import Dialog from './Dialog';
import ExpandVisibility from './ExpandVisibility';
import ProtonIcon from './icons/ProtonIcon';
import Ripple from './Ripple';
import { Button, TextButton } from './material';
import { OutlinedTextField } from './TextField';
import { t } from '../i18n.js';
import './SudoModal.css';

// Desktop-only elevation prompt (no Android counterpart), drawn as the ported M3 AlertDialog: shape 28,
// backgroundSecondary, 24dp padding, headlineSmall title, OutlinedTextField and end-aligned actions.
// The NixOS hint stays collapsible below the form.
const NIXOS_SNIPPET = `inputs.pvpn-next.url = "gitlab:SMH01/pvpn-next-cli";

services.pvpn-next = {
  enable = true;
  users = [ "your-user" ];
};`;

export default function SudoModal({ isOpen, onResolve, onCancel, incorrect = false }) {
  const [password, setPassword] = useState('');
  const [showNixos, setShowNixos] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowNixos(false);
    }
  }, [isOpen]);

  const submit = () => {
    if (password) onResolve(password);
  };

  return (
    <Dialog isOpen={isOpen} onDismissRequest={onCancel} ariaLabel={t('sudo_modal_title')} className="pn-sudo-dialog">
      <div className="pn-sudo">
        <div className="pn-sudo__icon">
          <ProtonIcon name="Lock" size={24} color="var(--pn-brand-norm)" />
        </div>
        <span className="pn-headline-small pn-sudo__title">{t('sudo_modal_title')}</span>
        <span className="pn-body-medium pn-sudo__desc">{t('sudo_modal_desc')}</span>
        <OutlinedTextField
          value={password}
          onValueChange={setPassword}
          label={t('sudo_modal_password_hint')}
          type="password"
          radius={12}
          leadingIcon={<ProtonIcon name="Key" size={24} />}
          onDone={submit}
          autoFocus
        />
        {incorrect && (
          <span className="pn-body-small pn-sudo__error" role="alert">{t('sudo_modal_incorrect')}</span>
        )}
        <div className="pn-sudo__nixos">
          <div
            role="button"
            tabIndex={0}
            aria-expanded={showNixos}
            className="pn-clickable pn-sudo__nixos-header"
            onClick={() => setShowNixos((open) => !open)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setShowNixos((open) => !open);
              }
            }}
          >
            <span className="pn-label-large pn-sudo__nixos-title">{t('sudo_modal_nixos_title')}</span>
            <span className={'pn-sudo__chevron' + (showNixos ? ' pn-sudo__chevron--open' : '')}>
              <ProtonIcon name="ChevronDownFilled" size={20} color="var(--pn-icon-weak)" />
            </span>
            <Ripple />
          </div>
          <ExpandVisibility visible={showNixos}>
            <div className="pn-sudo__nixos-body">
              <span className="pn-body-small pn-sudo__nixos-text">{t('sudo_modal_nixos_desc')}</span>
              <pre className="selectable pn-sudo__snippet">{NIXOS_SNIPPET}</pre>
              <span className="pn-body-small pn-sudo__nixos-text">{t('sudo_modal_nixos_apply')}</span>
            </div>
          </ExpandVisibility>
        </div>
        <div className="pn-sudo__buttons">
          <TextButton onClick={onCancel} color="var(--pn-text-weak)">{t('btn_cancel')}</TextButton>
          <Button onClick={submit} disabled={!password} radius={20}>{t('sudo_modal_btn')}</Button>
        </div>
      </div>
    </Dialog>
  );
}
