import { useState } from 'react';
import Dialog from './Dialog';
import ProtonIcon from './icons/ProtonIcon';
import { TextButton } from './material';
import { Checkbox } from './selectionControls';
import { t } from '../i18n';
import './ReconnectRequiredDialog.css';

/**
 * Desktop-only quit confirmation (no Android counterpart: there the system owns the task), drawn
 * like the ported ReconnectRequiredDialog: M3 AlertDialog with an icon, centred headlineSmall
 * title, bodyMedium message, an optional "Remember my choice" row and text buttons.
 *
 * mode "close": the window close button was pressed; offers Minimize to tray / Quit.
 * mode "quit": Quit from the tray menu while the VPN is active; only confirms quitting.
 */
export default function QuitAppDialog({ isOpen, mode, trayAvailable, vpnActive, busy, onCancel, onMinimize, onQuit }) {
  const [remember, setRemember] = useState(false);
  const canRemember = mode === 'close';
  const showMinimize = mode === 'close' && trayAvailable;

  const finish = (callback) => {
    const value = canRemember && remember;
    setRemember(false);
    callback(value);
  };
  const cancel = () => {
    if (busy) return;
    setRemember(false);
    onCancel();
  };
  const toggle = () => setRemember((value) => !value);
  const title = t('quit_dialog_title');

  return (
    <Dialog isOpen={isOpen} onDismissRequest={cancel} ariaLabel={title} className="pn-alert-dialog">
      <div className="pn-reconnect-dialog">
        <ProtonIcon name="ArrowOutFromRectangle" size={24} color="var(--pn-brand-norm)" className="pn-reconnect-dialog__icon" />
        <span className="pn-headline-small pn-reconnect-dialog__title">{title}</span>
        <div className="pn-reconnect-dialog__text">
          <span className="pn-body-medium pn-reconnect-dialog__message">
            {t(mode === 'close' && trayAvailable ? 'quit_dialog_close_message' : 'quit_dialog_quit_message')}
          </span>
          {vpnActive && <span className="pn-body-medium pn-reconnect-dialog__message">{t('quit_dialog_vpn_warning')}</span>}
          {canRemember && (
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
              <Checkbox checked={remember} label={t('quit_dialog_remember')} />
              <span className="pn-body-medium pn-reconnect-dialog__label">{t('quit_dialog_remember')}</span>
            </div>
          )}
        </div>
        <div className="pn-alert-dialog__buttons pn-reconnect-dialog__buttons">
          <TextButton onClick={cancel} disabled={busy}>{t('btn_cancel')}</TextButton>
          {showMinimize && (
            <TextButton onClick={() => finish(onMinimize)} disabled={busy}>{t('quit_dialog_minimize')}</TextButton>
          )}
          <TextButton onClick={() => finish(onQuit)} disabled={busy}>{t('quit_dialog_quit')}</TextButton>
        </div>
      </div>
    </Dialog>
  );
}
