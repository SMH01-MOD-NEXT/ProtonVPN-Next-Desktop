import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ModalBottomSheet from '../../components/ModalBottomSheet';
import { NavigationHeader } from '../../components/CommonHeader';
import { Spring, spring, tween } from '../../theme/motion';
import { t } from '../../i18n.js';
import { CityCard, ServerItemCard } from './CountryCards';
import { useData } from '../../context/dataContext';
import { cityBadgeKey } from '../../utils/useAvailabilityBadges';

// Port of CountriesBottomSheet.kt: a ModalBottomSheet (backgroundNorm container, iconWeak drag
// handle) whose AnimatedContent switches between the Cities and Servers pages.
// Forward (Cities -> Servers): slideInHorizontally { it } + fadeIn(tween(300)) togetherWith
// slideOutHorizontally { -it } + fadeOut(tween(300)); back is the mirror image.
// slideIn/slideOut use their default spring (StiffnessMediumLow) and SizeTransform(clip = false)
// animates the page height with the default size spring.
const SLIDE = spring({ stiffness: Spring.StiffnessMediumLow });
const FADE = tween(300);
const PAGE_TRANSITION = { x: SLIDE, opacity: FADE };
const SIZE_TRANSITION = spring({ stiffness: Spring.StiffnessMediumLow });

const pageVariants = {
  enter: (direction) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction) => ({ x: direction > 0 ? '-100%' : '100%', opacity: 0 }),
};

function SizeTransform({ children }) {
  const innerRef = useRef(null);
  const [height, setHeight] = useState('auto');
  useLayoutEffect(() => {
    const node = innerRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div className="pn-countries-sheet__pages" initial={false} animate={{ height }} transition={SIZE_TRANSITION}>
      <div ref={innerRef}>{children}</div>
    </motion.div>
  );
}

function CitiesPage({ content, badges, onBack, isCityConnected, onCityClick, onCityMore }) {
  const { loadDisplayMode } = useData();
  return (
    <>
      <NavigationHeader title={content.countryName} onBack={onBack} style={{ paddingLeft: 24, paddingRight: 24 }} />
      <div className="pn-countries-sheet__list">
        {content.cities.map((city) => (
          <CityCard
            key={city.name}
            loadDisplayMode={loadDisplayMode}
            city={city}
            availability={badges?.cities?.[cityBadgeKey(content.countryCode, city.name)]}
            isConnected={isCityConnected(content.countryCode, city)}
            onClick={() => onCityClick(content.countryCode, city)}
            onMore={() => onCityMore(content.countryCode, city)}
          />
        ))}
      </div>
    </>
  );
}

function ServersPage({ content, badges, onBack, isServerConnected, onServerClick }) {
  const { loadDisplayMode } = useData();
  return (
    <>
      <NavigationHeader
        title={t('location_city_format', content.countryName, content.localizedCityName)}
        onBack={onBack}
        style={{ paddingLeft: 24, paddingRight: 24 }}
      />
      <div className="pn-countries-sheet__list">
        {content.servers.map((server) => (
          <ServerItemCard
            key={server.id ?? server.name}
            loadDisplayMode={loadDisplayMode}
            server={server}
            availability={badges?.servers?.[server.id]}
            isConnected={isServerConnected(server)}
            onClick={() => onServerClick(server)}
          />
        ))}
      </div>
    </>
  );
}

/**
 * content: null, { type: 'cities', countryCode, countryName, cities }
 * or { type: 'servers', countryCode, countryName, cityName, localizedCityName, servers }.
 */
export default function CountriesBottomSheet({
  content,
  badges,
  onDismiss,
  onBackToCities,
  isCityConnected,
  isServerConnected,
  onCityClick,
  onCityMore,
  onServerClick,
}) {
  const direction = content?.type === 'servers' ? 1 : -1;
  return (
    <ModalBottomSheet
      isOpen={Boolean(content)}
      onDismissRequest={onDismiss}
      containerColor="var(--pn-background-norm)"
      dragHandleColor="var(--pn-icon-weak)"
      ariaLabel={content?.countryName}
    >
      {content && (
        <div className="pn-countries-sheet">
          <SizeTransform>
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={content.type}
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={PAGE_TRANSITION}
              >
                {content.type === 'servers' ? (
                  <ServersPage content={content} badges={badges} onBack={onBackToCities} isServerConnected={isServerConnected} onServerClick={onServerClick} />
                ) : (
                  <CitiesPage
                    content={content}
                    badges={badges}
                    onBack={onDismiss}
                    isCityConnected={isCityConnected}
                    onCityClick={onCityClick}
                    onCityMore={onCityMore}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </SizeTransform>
        </div>
      )}
    </ModalBottomSheet>
  );
}
