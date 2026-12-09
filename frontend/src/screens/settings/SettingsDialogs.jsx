import Dialog from '../../components/Dialog';
import Ripple from '../../components/Ripple';
import { RadioButton } from '../../components/selectionControls';
import './SettingsDialogs.css';

// Port of the AlertDialog with RadioButton rows used by UpdateSettingsSection (SettingsScreen.kt):
// containerColor backgroundSecondary, rows padding(vertical = 12), RadioButton + Spacer(12) + Text.
export function RadioSelectionDialog({ isOpen, title, options, selectedId, onDismiss, onSelect }) {
  return (
    <Dialog isOpen={isOpen} onDismissRequest={onDismiss} ariaLabel={title}>
      <div className="pn-settings-dialog">
        <span className="pn-headline-small pn-settings-dialog__title">{title}</span>
        <div className="pn-settings-dialog__list">
          {options.map((option) => {
            const select = () => onSelect(option.id);
            return (
              <div
                key={option.id}
                role="button"
                tabIndex={0}
                className="pn-clickable pn-settings-dialog__row"
                onClick={select}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    select();
                  }
                }}
              >
                <RadioButton
                  selected={option.id === selectedId}
                  label={option.title}
                  selectedColor="var(--pn-brand-norm)"
                  unselectedColor="var(--pn-text-norm)"
                />
                <span className="pn-settings-dialog__text">
                  <span className="pn-body-medium pn-settings-dialog__label">{option.title}</span>
                  {option.desc && <span className="pn-body-small pn-settings-dialog__desc">{option.desc}</span>}
                </span>
                <Ripple />
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
