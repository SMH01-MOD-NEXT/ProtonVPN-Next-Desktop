import { useState } from 'react';
import ProtonIcon from '../../components/icons/ProtonIcon';
import { Crossfade, IconButton, TextButton } from '../../components/material';
import { LIQUID_GLASS_CLASS, liquidGlass } from '../../theme/liquidGlass';
import { t } from '../../i18n.js';
import SmoothChart from './SmoothChart';
import { STATS_SLIDE_COUNT, STATS_SLIDE_TITLES, formatStatBytes, formatStatDuration } from './statsFormat';

// Port of StatsCard.kt (phone dashboard): three slides (traffic, analytics, usage) that crossfade.

function StatRow({ label, entry }) {
  return (
    <div className="pn-stat-row">
      <span className="pn-stat-row__label">{label}</span>
      <span className="pn-mono" style={{ fontSize: 12, color: 'var(--pn-notification-success)' }}>{'↓ ' + formatStatBytes(entry.rx)}</span>
      <span className="pn-mono" style={{ fontSize: 12, color: 'var(--pn-brand-norm)', paddingLeft: 10 }}>{'↑ ' + formatStatBytes(entry.tx)}</span>
    </div>
  );
}

function TrafficSlide({ stats, speed }) {
  return (
    <div className="pn-stats-slide" style={{ gap: 6 }}>
      <StatRow label={t('stats_today')} entry={stats.today} />
      <StatRow label={t('stats_month')} entry={stats.month} />
      <StatRow label={t('stats_year')} entry={stats.year} />
      {speed && (
        <div className="pn-stats-live">
          <span className="pn-stats-live__label">{t('stats_live_connection')}</span>
          <span className="pn-mono" style={{ fontSize: 11, color: 'var(--pn-text-norm)' }}>{speed}</span>
        </div>
      )}
    </div>
  );
}

function ChartBlock({ label, data, color, height }) {
  return (
    <div className="pn-chart-block">
      <span className="pn-chart-label">{label}</span>
      <div style={{ paddingTop: 4 }}>
        <SmoothChart data={data} color={color} style={{ height }} />
      </div>
    </div>
  );
}

function AnalyticsSlide({ stats }) {
  return (
    <div className="pn-stats-slide" style={{ gap: 8 }}>
      <ChartBlock label={t('stats_daily_chart')} data={stats.dailyChart} color="var(--pn-brand-norm)" height={60} />
      <div className="pn-stats-chart-row">
        <ChartBlock label={t('stats_monthly_chart')} data={stats.monthlyChart} color="var(--pn-notification-success)" height={35} />
        <ChartBlock label={t('stats_yearly_chart')} data={stats.yearlyChart} color="var(--pn-notification-warning)" height={35} />
      </div>
    </div>
  );
}

function UsageRow({ label, seconds }) {
  return (
    <div className="pn-stat-row">
      <span className="pn-stat-row__label">{label}</span>
      <ProtonIcon name="Clock" size={13} color="var(--pn-icon-weak)" />
      <span className="pn-mono" style={{ fontSize: 12, color: 'var(--pn-text-norm)', paddingLeft: 6 }}>{formatStatDuration(seconds)}</span>
    </div>
  );
}

function UsageSlide({ stats }) {
  return (
    <div className="pn-stats-slide" style={{ gap: 6 }}>
      <UsageRow label={t('stats_today')} seconds={stats.today.usage} />
      <UsageRow label={t('stats_month')} seconds={stats.month.usage} />
      <UsageRow label={t('stats_year')} seconds={stats.year.usage} />
    </div>
  );
}

function DisabledSlide({ onToggleStats }) {
  return (
    <div className="pn-stats-disabled">
      <ProtonIcon name="EyeSlash" size={28} color="var(--pn-icon-weak)" />
      <span style={{ fontSize: 13, color: 'var(--pn-text-weak)', paddingTop: 8, textAlign: 'center' }}>{t('stats_disabled')}</span>
      <TextButton onClick={onToggleStats}>
        <span style={{ fontWeight: 600 }}>{t('stats_enable')}</span>
      </TextButton>
    </div>
  );
}

export default function StatsCard({ stats, speed, onToggleStats }) {
  const [slide, setSlide] = useState(0);
  return (
    <div className={LIQUID_GLASS_CLASS + ' pn-stats-card'} style={liquidGlass({ radius: 24 })}>
      <div className="pn-stats-card__header">
        <ProtonIcon name={slide === 2 ? 'Clock' : 'ChartLine'} size={18} color="var(--pn-brand-norm)" />
        <span className="pn-section-label pn-stats-card__title pn-ellipsis">{t(STATS_SLIDE_TITLES[slide])}</span>
        <IconButton size={28} label={t('stats_prev_desc')} onClick={() => setSlide((slide + STATS_SLIDE_COUNT - 1) % STATS_SLIDE_COUNT)}>
          <ProtonIcon name="ChevronLeft" size={24} color="var(--pn-icon-weak)" />
        </IconButton>
        <IconButton size={28} label={t('stats_next_desc')} onClick={() => setSlide((slide + 1) % STATS_SLIDE_COUNT)}>
          <ProtonIcon name="ChevronRight" size={24} color="var(--pn-icon-weak)" />
        </IconButton>
        <IconButton size={28} label={t('stats_toggle_desc')} onClick={onToggleStats}>
          <ProtonIcon name={stats.enabled ? 'Eye' : 'EyeSlash'} size={16} color="var(--pn-icon-weak)" />
        </IconButton>
      </div>
      <Crossfade className="pn-stats-card__body" targetState={stats.enabled ? slide : 'disabled'}>
        {(state) => {
          if (state === 'disabled') return <DisabledSlide onToggleStats={onToggleStats} />;
          if (state === 0) return <TrafficSlide stats={stats} speed={speed} />;
          if (state === 1) return <AnalyticsSlide stats={stats} />;
          return <UsageSlide stats={stats} />;
        }}
      </Crossfade>
    </div>
  );
}
