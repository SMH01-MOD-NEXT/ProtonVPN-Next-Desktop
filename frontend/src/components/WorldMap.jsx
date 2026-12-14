import { useEffect, useRef, useState, useMemo } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { MapCoordinates } from '../utils/MapCoordinates';
import MapPin from './MapPin';

export default function WorldMap({ connectedServer, isConnected, isConnecting, userCountryCode }) {
    const controls = useAnimation();
    const containerRef = useRef(null);
    const [svgContent, setSvgContent] = useState('');
    const [aspectRatio, setAspectRatio] = useState(1);
    const [containerWidth, setContainerWidth] = useState(600);
    const [viewBoxWidth, setViewBoxWidth] = useState(MapCoordinates.WIDTH);

    // Track container size for aspect ratio
    useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                if (width > 0) {
                    setAspectRatio(height / width);
                    setContainerWidth(width);
                }
            }
        });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Load SVG content once
    useEffect(() => {
        const mapUrl = 'images/world.svg';
        fetch(mapUrl)
            .then(res => {
                if (!res.ok) throw new Error(`Map failed to load: ${res.status}`);
                return res.text();
            })
            .then(text => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(text, 'image/svg+xml');
                const svgElement = doc.querySelector('svg');
                if (svgElement) {
                    setSvgContent(svgElement.innerHTML);
                }
            })
            .catch(err => console.error("Map loading error:", err));
    }, []);

    const targetCode = useMemo(() => {
        return (isConnected || isConnecting) ? (connectedServer?.country || userCountryCode) : userCountryCode;
    }, [connectedServer, isConnected, isConnecting, userCountryCode]);

    useEffect(() => {
        if (!targetCode || !aspectRatio || !isFinite(aspectRatio)) return;

        const countryName = MapCoordinates.codeToMapCountryName[targetCode.toUpperCase()];
        const bounds = MapCoordinates.tvMapNameToBounds[countryName];

        if (bounds) {
            // Android focusRegionInCenter logic refined:
            // 1. Apply relative padding (0.1f as in original Android implementation)
            // 2. Translate to 0..1 region
            // 3. Expand to aspect ratio with bias (0.4f)
            // 4. Add additional small padding (0.015f)

            let rect = MapCoordinates.relativePadding(bounds, 0.1);
            let region = MapCoordinates.translateMapCoordinatesToRegion(rect);
            region = MapCoordinates.expandToAspectRatio(region, aspectRatio, 0.35);
            region = MapCoordinates.withPadding(region, 0.015);

            const left = region.x * MapCoordinates.WIDTH;
            const top = region.y * MapCoordinates.WIDTH;
            const width = region.w * MapCoordinates.WIDTH;
            const height = region.h * MapCoordinates.WIDTH;
            setViewBoxWidth(width);

            controls.start({
                viewBox: `${left} ${top} ${width} ${height}`,
                transition: { duration: 1.8, ease: [0.4, 0, 0.2, 1] }
            });
        }
 else {
            // Default region matching Android's FULL_REGION (0, 0, 1, NORMAL_H)
            const normalH = MapCoordinates.HEIGHT / MapCoordinates.WIDTH;
            const region = MapCoordinates.expandToAspectRatio({ x: 0, y: 0, w: 1, h: normalH }, aspectRatio, 0.5);
            setViewBoxWidth(region.w * MapCoordinates.WIDTH);

            controls.start({
                viewBox: `${region.x * MapCoordinates.WIDTH} ${region.y * MapCoordinates.WIDTH} ${region.w * MapCoordinates.WIDTH} ${region.h * MapCoordinates.WIDTH}`,
                transition: { duration: 1.5, ease: [0.4, 0, 0.2, 1] }
            });
        }
    }, [targetCode, aspectRatio, controls]);

    const highlightedCountryId = useMemo(() => {
        if (!targetCode) return null;
        return MapCoordinates.codeToMapCountryName[targetCode.toUpperCase()];
    }, [targetCode]);

    return (
        <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: 'var(--bg-color)', transition: 'background 0.5s ease' }}>
            <motion.svg
                width="100%"
                height="100%"
                animate={controls}
                initial={{ viewBox: `0 0 ${MapCoordinates.WIDTH} ${MapCoordinates.HEIGHT}` }}
                preserveAspectRatio="xMidYMid slice"
                style={{ display: 'block' }}
            >
                <g className="pn-world-map__countries" dangerouslySetInnerHTML={{ __html: svgContent }} />

                {/* A <style> inside inline SVG is document-wide, so every selector stays scoped to
                    the map's own group; an unscoped "svg g path" also dimmed grouped icons elsewhere. */}
                <style>{`
                   .pn-world-map__countries path {
                       fill: rgba(255,255,255,0.08) !important;
                       stroke: rgba(255,255,255,0.1) !important;
                       stroke-width: 0.5px;
                   }
                   ${highlightedCountryId ? `
                   .pn-world-map__countries #${CSS.escape(highlightedCountryId)} path {
                       fill: rgba(255,255,255,0.18) !important;
                   }
                   ` : ''}
                `}</style>

                {(() => {
                    if (!targetCode) return null;
                    const code = targetCode.toUpperCase();
                    const oldPos = MapCoordinates.oldMapLocations[code];
                    if (!oldPos) return null;

                    const newPos = MapCoordinates.translateOldToNew(oldPos.x, oldPos.y);
                    // HomeMap(): CONNECTED / CONNECTING / SELECTED pin stages.
                    const highlight = isConnected ? 'CONNECTED' : isConnecting ? 'CONNECTING' : 'SELECTED';
                    // Scale pin to fixed screen size regardless of zoom level (like Android)
                    const svgPerPx = viewBoxWidth / containerWidth;

                    return (
                        <MapPin
                            key={`${code}-${highlight}`}
                            x={newPos.x}
                            y={newPos.y}
                            svgPerPx={svgPerPx}
                            highlight={highlight}
                        />
                    );
                })()}
            </motion.svg>


        </div>
    );
}
