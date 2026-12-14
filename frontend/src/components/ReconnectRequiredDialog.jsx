import { useState } from 'react';
import Dialog from './Dialog';
import ProtonIcon from './icons/ProtonIcon';
import { TextButton } from './material';
import { Checkbox } from './selectionControls';
import { t } from '../i18n';
import './ReconnectRequiredDialog.css';

/**
 * Port of ReconnectRequiredDialog (Android): shown when connection settings change while the tunnel
 * is up. Changing them does not touch the running tunnel, so the user is told that a reconnect is
 * what applies them.
 *
 * M3 AlertDialog with an icon slot: ArrowsRotate tinted brandNorm, centred headlineSmall title,
 * bodyMedium textWeak message, then a "Don't show again" row (Checkbox(onCheckedChange = null) +
 * Spacer(12) + text, padding(vertical = 4)). containerColor backgroundSecondary.
 *
 * @param canReconnect whether the current tunnel can be restarted from here; otherwise the manual
 *   message and a single "Got it" button are shown.
 */
export default function ReconnectRequiredDialog({ isOpen, canReconnect, onPostpone, onReconnect, onDisablePrompt }) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // remember { mutableStateOf(false) } lives as long as the dialog is in the composition.
  const close = (reconnect) => {
    const disable = dontShowAgain;
    setDontShowAgain(false);
    if (disable) onDisablePrompt();
    if (reconnect) onReconnect();
    else if (!disable) onPostpone();
  };

  const toggle = () => setDontShowAgain((value) => !value);
  const title = t('reconnect_required_title');

  return (
    <Dialog isOpen={isOpen} onDismissRequest={() => close(false)} ariaLabel={title} className="pn-alert-dialog">
      <div className="pn-reconnect-dialog">
        <ProtonIcon name="ArrowsRotate" size={24} color="var(--pn-brand-norm)" className="pn-reconnect-dialog__icon" />
        <span className="pn-headline-small pn-reconnect-dialog__title">{title}</span>
        <div className="pn-reconnect-dialog__text">
          <span className="pn-body-medium pn-reconnect-dialog__message">
            {t(canReconnect ? 'reconnect_required_message' : 'reconnect_required_message_manual')}
          </span>
          <div
            role="button"
            tabIndex={0}
            className="pn-clickable pn-reconnect-dialog__row"
            onClick={toggle}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggle();
              }
            }}
          >
            <Checkbox checked={dontShowAgain} label={t('reconnect_required_dont_show_again')} />
            <span className="pn-body-medium pn-reconnect-dialog__label">{t('reconnect_required_dont_show_again')}</span>
          </div>
        </div>
        <div className="pn-alert-dialog__buttons pn-reconnect-dialog__buttons">
          {canReconnect && (
            <TextButton onClick={() => close(false)}>{t('reconnect_required_later')}</TextButton>
          )}
          {canReconnect ? (
            <TextButton onClick={() => close(true)}>{t('reconnect_required_action')}</TextButton>
          ) : (
            <TextButton onClick={() => close(false)}>{t('reconnect_required_understood')}</TextButton>
          )}
        </div>
      </div>
    </Dialog>
  );
}
