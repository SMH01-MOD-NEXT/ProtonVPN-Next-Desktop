import Ripple from './Ripple';
import './SegmentedButton.css';

// Port of the M3 SingleChoiceSegmentedButtonRow + SegmentedButton: 40dp high, CircleShape base shape
// split by SegmentedButtonDefaults.itemShape, 1dp outline borders that overlap between neighbours,
// labelLarge text and the Check icon (18dp) on the selected segment.
// options: [{ id, label }]. Colours default to the values the Android screens pass.
export function SingleChoiceSegmentedButtonRow({
  options,
  selectedId,
  onSelect,
  activeContainerColor = 'var(--pn-brand-norm)',
  activeContentColor = 'var(--pn-on-interaction)',
  inactiveContainerColor = 'rgba(var(--pn-background-secondary-rgb), 0.5)',
  inactiveContentColor = 'var(--pn-text-norm)',
  borderColor = 'var(--pn-brand-norm)',
  className = '',
}) {
  return (
    <div role="radiogroup" className={'pn-segmented-row' + (className ? ' ' + className : '')}>
      {options.map((option) => {
        const selected = option.id === selectedId;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={'pn-button-reset pn-clickable pn-label-large pn-segmented-button' + (selected ? ' pn-segmented-button--selected' : '')}
            style={{
              backgroundColor: selected ? activeContainerColor : inactiveContainerColor,
              color: selected ? activeContentColor : inactiveContentColor,
              borderColor,
            }}
            onClick={() => onSelect(option.id)}
          >
            <span className="pn-segmented-button__content">
              <svg className="pn-segmented-button__check" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor" />
              </svg>
              <span className="pn-segmented-button__label">{option.label}</span>
            </span>
            <Ripple />
          </button>
        );
      })}
    </div>
  );
}
