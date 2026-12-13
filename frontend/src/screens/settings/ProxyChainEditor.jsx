import { useEffect, useRef, useState } from 'react';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { IconButton, OutlinedButton } from '../../components/material';
import { t } from '../../i18n.js';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { Api } from '../../utils/Api';
import { AlertDialog } from './SettingsDialogs';
import './ProxyChainEditor.css';

// Port of ProxyChainEditor.kt. Desktop differences:
// - Hops are checked by the engine the tunnel runs (/api/settings/proxy-chain/inspect), so the editor accepts
//   exactly what the connection accepts: VLESS, VMess, WireGuard/AmneziaWG and MASQUE links, wg-quick .conf
//   files and Clash YAML proxies. Android parsed links in Kotlin and rejected formats the core understands.
// - Saved custom configs and WARP hops are not offered: the desktop has no such stores.
// - Besides dragging, every hop has up/down buttons so the order can be changed from the keyboard.

const MAX_PROXY_HOPS = 4;
const INSPECT_ENDPOINT = '/api/settings/proxy-chain/inspect';
const INSPECT_DEBOUNCE_MS = 400;

// proxy_chain.normalize in the CLI: the stored form, so duplicates compare the same way on both sides.
function normalizeHop(text) {
  return text
    .trim()
    .split(/\r\n|\r|\n/)
    .map((line) => line.trimEnd())
    .join('\n');
}

// { status: 'ok', hop } | { status: 'invalid', count, error } | { status: 'failed', error }
async function inspectHop(text) {
  const result = await Api.post(INSPECT_ENDPOINT, { text }).catch(() => null);
  if (result?.success && Array.isArray(result.hops) && result.hops.length === 1) {
    return { status: 'ok', hop: result.hops[0] };
  }
  if (result && Array.isArray(result.hops)) {
    return { status: 'invalid', count: result.hops.length, error: result.error || '' };
  }
  return { status: 'failed', error: result?.error || '' };
}

function hopSubtitle(hop) {
  const host = hop.server.includes(':') ? `[${hop.server}]` : hop.server;
  return `${hop.protocol.toUpperCase()}  \u2022  ${host}:${hop.port}`;
}

function ProxyNode({ index, count, text, info, dragging, onDelete, onMove, onDragStart, onDragEnter, onDragEnd }) {
  const hop = info?.status === 'ok' ? info.hop : null;
  let title = t('proxy_chain_checking');
  let subtitle = '';
  if (hop) {
    title = hop.name || hop.server;
    subtitle = hopSubtitle(hop);
  } else if (info) {
    title = t('proxy_chain_invalid_node');
    subtitle = info.error || t('proxy_chain_invalid');
  }
  const warnings = hop?.warnings || [];
  return (
    <div
      className={'pn-proxy-chain__node' + (dragging ? ' pn-proxy-chain__node--dragging' : '')}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
        onDragStart(index);
      }}
      onDragEnter={() => onDragEnter(index)}
      onDragOver={(event) => event.preventDefault()}
      onDragEnd={onDragEnd}
      onDrop={(event) => event.preventDefault()}
      title={text.length > 300 ? text.slice(0, 300) + '\u2026' : text}
    >
      <div className="pn-proxy-chain__rail">
        <span className="pn-label-medium pn-proxy-chain__badge">{index + 1}</span>
        <span className="pn-proxy-chain__line" />
      </div>
      <div className="pn-proxy-chain__text">
        <span className={'pn-title-small pn-proxy-chain__title' + (info && !hop ? ' pn-proxy-chain__title--error' : '')}>{title}</span>
        {subtitle && <span className="pn-body-small pn-proxy-chain__subtitle">{subtitle}</span>}
        {hop?.core === 'xray' && <span className="pn-label-small pn-proxy-chain__core">Xray</span>}
        {warnings.map((warning) => (
          <span key={warning} className="pn-body-small pn-proxy-chain__warning">{warning}</span>
        ))}
      </div>
      <div className="pn-proxy-chain__actions">
        <IconButton label={t('proxy_chain_move_up')} disabled={index === 0} onClick={() => onMove(index, -1)}>
          <ProtonIcon name="ArrowUpLine" size={20} color={index === 0 ? 'var(--pn-text-disabled, var(--pn-shade40))' : 'var(--pn-text-weak)'} />
        </IconButton>
        <IconButton label={t('proxy_chain_move_down')} disabled={index === count - 1} onClick={() => onMove(index, 1)}>
          <ProtonIcon name="ArrowDownLine" size={20} color={index === count - 1 ? 'var(--pn-text-disabled, var(--pn-shade40))' : 'var(--pn-text-weak)'} />
        </IconButton>
        <IconButton label={t('proxy_chain_delete')} onClick={() => onDelete(index)}>
          <ProtonIcon name="Trash" size={20} color="var(--pn-notification-error)" />
        </IconButton>
      </div>
    </div>
  );
}

function ProtonDestinationNode({ hasProxies }) {
  return (
    <div className="pn-proxy-chain__node pn-proxy-chain__node--proton">
      <div className="pn-proxy-chain__rail">
        <span className={'pn-proxy-chain__badge pn-proxy-chain__badge--proton' + (hasProxies ? '' : ' pn-proxy-chain__badge--idle')}>
          <ProtonIcon name="ShieldFilled" size={16} color="var(--pn-on-interaction, #fff)" />
        </span>
      </div>
      <div className="pn-proxy-chain__text">
        <span className="pn-title-small pn-proxy-chain__title">{t('proxy_chain_proton_server')}</span>
        <span className="pn-body-small pn-proxy-chain__subtitle">{t('proxy_chain_proton_server_desc')}</span>
      </div>
    </div>
  );
}

function AddProxyDialog({ isOpen, hops, onDismiss, onAdd }) {
  const [input, setInput] = useState('');
  const [check, setCheck] = useState(null);
  const requestId = useRef(0);
  const normalized = normalizeHop(input);
  const isDuplicate = normalized !== '' && hops.includes(normalized);

  useEffect(() => {
    if (isOpen) {
      setInput('');
      setCheck(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const id = ++requestId.current;
    if (!normalized) {
      setCheck(null);
      return undefined;
    }
    setCheck({ status: 'checking' });
    const timer = setTimeout(async () => {
      const result = await inspectHop(normalized);
      if (id === requestId.current) setCheck({ ...result, text: normalized });
    }, INSPECT_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [normalized]);

  const valid = check?.status === 'ok' && check.text === normalized;
  const canAdd = valid && !isDuplicate && hops.length < MAX_PROXY_HOPS;

  let supporting = null;
  if (isDuplicate) {
    supporting = <span className="pn-body-small pn-proxy-chain__field-error">{t('proxy_chain_duplicate')}</span>;
  } else if (check?.status === 'checking') {
    supporting = <span className="pn-body-small pn-proxy-chain__field-hint">{t('proxy_chain_checking')}</span>;
  } else if (valid) {
    supporting = <span className="pn-body-small pn-proxy-chain__field-ok">{`${check.hop.name || check.hop.server} \u2014 ${hopSubtitle(check.hop)}`}</span>;
  } else if (check?.status === 'invalid' && check.count > 1) {
    supporting = <span className="pn-body-small pn-proxy-chain__field-error">{t('proxy_chain_multiple', check.count)}</span>;
  } else if (check?.status === 'invalid' || check?.status === 'failed') {
    supporting = (
      <span className="pn-body-small pn-proxy-chain__field-error" title={check.error || undefined}>
        {check.status === 'failed' && check.error ? check.error : t('proxy_chain_invalid')}
      </span>
    );
  }

  return (
    <AlertDialog
      isOpen={isOpen}
      title={t('proxy_chain_add_title')}
      onDismiss={onDismiss}
      buttons={[
        { label: t('btn_cancel'), color: 'var(--pn-text-weak)', onClick: onDismiss },
        {
          label: t('proxy_chain_add_action'),
          color: canAdd ? 'var(--pn-brand-norm)' : 'rgba(var(--pn-text-norm-rgb), 0.38)',
          onClick: () => {
            if (!canAdd) return;
            onAdd(normalized);
            onDismiss();
          },
        },
      ]}
    >
      <span className="pn-body-small pn-proxy-chain__dialog-desc">{t('proxy_chain_add_desc')}</span>
      <label className="pn-proxy-chain__field">
        <span className="pn-label-small pn-proxy-chain__field-label">{t('proxy_chain_link_label')}</span>
        <textarea
          className={'pn-body-medium pn-proxy-chain__textarea' + ((isDuplicate || (check && ['invalid', 'failed'].includes(check.status))) ? ' pn-proxy-chain__textarea--error' : '')}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t('proxy_chain_placeholder')}
          rows={5}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
        />
      </label>
      <div className="pn-proxy-chain__supporting" aria-live="polite">{supporting}</div>
    </AlertDialog>
  );
}

/**
 * The hop list, the Proton destination and the add dialog. `hops` are the stored texts in connection order;
 * `onChange(next)` stores a new list.
 */
export default function ProxyChainEditor({ hops, onChange }) {
  const [infos, setInfos] = useState(() => new Map());
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [dragOrder, setDragOrder] = useState(null);
  const [draggedText, setDraggedText] = useState(null);
  const pending = useRef(new Set());

  // Every stored hop is checked once by the engine; the result is kept per text.
  useEffect(() => {
    hops.forEach((text) => {
      if (infos.has(text) || pending.current.has(text)) return;
      pending.current.add(text);
      inspectHop(text).then((info) => {
        pending.current.delete(text);
        setInfos((current) => new Map(current).set(text, info));
      });
    });
  }, [hops, infos]);

  const list = dragOrder || hops;

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= hops.length) return;
    const next = [...hops];
    const [moving] = next.splice(index, 1);
    next.splice(target, 0, moving);
    onChange(next);
  };

  const remove = (index) => onChange(hops.filter((_, position) => position !== index));

  const dragEnter = (index) => {
    if (draggedText === null) return;
    const current = dragOrder || hops;
    const from = current.indexOf(draggedText);
    if (from < 0 || from === index) return;
    const next = [...current];
    next.splice(from, 1);
    next.splice(index, 0, draggedText);
    setDragOrder(next);
  };

  const dragEnd = () => {
    if (dragOrder && dragOrder.some((text, index) => text !== hops[index])) onChange(dragOrder);
    setDragOrder(null);
    setDraggedText(null);
  };

  return (
    <div className="pn-proxy-chain">
      <div className={LIQUID_GLASS_CLASS + ' pn-proxy-chain__card'} style={liquidGlass({ radius: 20, alpha: 0.4, shadowElevation: 0 })}>
        {list.length === 0 && <p className="pn-body-medium pn-proxy-chain__empty">{t('proxy_chain_empty')}</p>}
        {list.map((text, index) => (
          <ProxyNode
            key={text}
            index={index}
            count={list.length}
            text={text}
            info={infos.get(text)}
            dragging={draggedText === text}
            onDelete={remove}
            onMove={move}
            onDragStart={(position) => setDraggedText(list[position])}
            onDragEnter={dragEnter}
            onDragEnd={dragEnd}
          />
        ))}
        <ProtonDestinationNode hasProxies={list.length > 0} />
      </div>

      <OutlinedButton
        onClick={() => setShowAddDialog(true)}
        disabled={hops.length >= MAX_PROXY_HOPS}
        radius={14}
        className="pn-proxy-chain__add"
      >
        <ProtonIcon name="Plus" size={20} color="currentColor" />
        <span>{hops.length < MAX_PROXY_HOPS ? t('proxy_chain_add') : t('proxy_chain_limit')}</span>
      </OutlinedButton>

      <p className="pn-body-small pn-proxy-chain__hint">{t('proxy_chain_reorder_hint')}</p>

      <AddProxyDialog
        isOpen={showAddDialog}
        hops={hops}
        onDismiss={() => setShowAddDialog(false)}
        onAdd={(text) => onChange([...hops, text])}
      />
    </div>
  );
}
