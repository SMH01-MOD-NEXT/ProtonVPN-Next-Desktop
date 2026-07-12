import { useEffect, useRef, useState, useMemo } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { MapCoordinates } from '../utils/MapCoordinates';
import pinProtected from '../assets/images/map_pin_outer_protected.webp';
import pinDisconnected from '../assets/images/map_pin_outer_disconnected.webp';

export default function WorldMap({ connectedServer, isConnected, isConnecting, userCountryCode }) {
    const controls = useAnimation();
    const containerRef = useRef(null);
    const [svgContent, setSvgContent] = useState('');
    const [aspectRatio, setAspectRatio] = useState(1);

    // Track container size for aspect ratio
    useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver(entries => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                if (width > 0) setAspectRatio(height / width);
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
        if (!targetCode || !aspectRatio) return;

        const countryName = MapCoordinates.codeToMapCountryName[targetCode.toUpperCase()];
        const bounds = MapCoordinates.tvMapNameToBounds[countryName];

        if (bounds) {
            // Android focusRegionInCenter logic:
            // 1. Apply relative padding (0.1f)
            // 2. Translate to 0..1 region
            // 3. Expand to aspect ratio with bias (0.4f)
            // 4. Add additional small padding (0.015f)

            let rect = MapCoordinates.relativePadding(bounds, 0.1);
            let region = MapCoordinates.translateMapCoordinatesToRegion(rect);
            region = MapCoordinates.expandToAspectRatio(region, aspectRatio, 0.4);
            region = MapCoordinates.withPadding(region, 0.015);

            const left = region.x * MapCoordinates.WIDTH;
            const top = region.y * MapCoordinates.WIDTH; // Note: Android uses width for both scaling if fixed width is 1
            const width = region.w * MapCoordinates.WIDTH;
            const height = region.h * MapCoordinates.WIDTH;

            controls.start({
                attrViewBox: `${left} ${top} ${width} ${height}`,
                transition: { duration: 1.8, ease: [0.4, 0, 0.2, 1] }
            });
        } else {
            // Default region matching Android's FULL_REGION (0, 0, 1, NORMAL_H)
            const normalH = MapCoordinates.HEIGHT / MapCoordinates.WIDTH;
            const region = MapCoordinates.expandToAspectRatio({ x: 0, y: 0, w: 1, h: normalH }, aspectRatio, 0.5);

            controls.start({
                attrViewBox: `${region.x * MapCoordinates.WIDTH} ${region.y * MapCoordinates.WIDTH} ${region.w * MapCoordinates.WIDTH} ${region.h * MapCoordinates.WIDTH}`,
                transition: { duration: 1.5, ease: [0.4, 0, 0.2, 1] }
            });
        }
    }, [targetCode, aspectRatio, controls]);

    const highlightedCountryId = useMemo(() => {
        if (!targetCode) return null;
        return MapCoordinates.codeToMapCountryName[targetCode.toUpperCase()];
    }, [targetCode]);

    const highlightColor = isConnected ? '#00C853' : (isConnecting ? '#6D4AFF' : '#6D4AFF');

    return (
        <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#0a0a0c' }}>
            <motion.svg
                width="100%"
                height="100%"
                animate={controls}
                initial={{ attrViewBox: `0 0 ${MapCoordinates.WIDTH} ${MapCoordinates.HEIGHT}` }}
                viewBox={`0 0 ${MapCoordinates.WIDTH} ${MapCoordinates.HEIGHT}`}
                preserveAspectRatio="xMidYMid slice"
                style={{ display: 'block' }}
            >
                <g dangerouslySetInnerHTML={{ __html: svgContent }} />

                <style>{`
                   svg g path {
                       fill: rgba(255,255,255,0.08) !important;
                       stroke: rgba(255,255,255,0.1) !important;
                       stroke-width: 0.5px;
                   }
                   ${highlightedCountryId ? `
                   #${highlightedCountryId} path {
                       fill: ${highlightColor} !important;
                       fill-opacity: 0.4;
                       stroke: ${highlightColor} !important;
                       stroke-width: 1.5;
                   }
                   ` : ''}
                `}</style>

                {(() => {
                    if (!targetCode) return null;
                    const code = targetCode.toUpperCase();
                    const oldPos = MapCoordinates.oldMapLocations[code];
                    if (!oldPos) return null;

                    const newPos = MapCoordinates.translateOldToNew(oldPos.x, oldPos.y);
                    const pinType = isConnected ? 'protected' : 'disconnected';

                    return (
                        <motion.g
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            style={{ transformOrigin: `${newPos.x}px ${newPos.y}px` }}
                        >
                            <image
                                href={pinType === 'protected' ? pinProtected : pinDisconnected}
                                x={newPos.x - 24}
                                y={newPos.y - 24}
                                width="48"
                                height="48"
                            />
                            <circle cx={newPos.x} cy={newPos.y} r="5" fill="white" />
                            <motion.circle
                                cx={newPos.x}
                                cy={newPos.y}
                                r="10"
                                fill="none"
                                stroke="white"
                                strokeWidth="1.5"
                                animate={{ scale: [1, 2], opacity: [0.6, 0] }}
                                transition={{ duration: 2.5, repeat: Infinity, ease: "easeOut" }}
                            />
                        </motion.g>
                    );
                })()}
            </motion.svg>

            <div style={{
                position: 'absolute',
                bottom: '24px',
                left: '24px',
                pointerEvents: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        width: '8px', height: '8px', borderRadius: '50%',
                        background: isConnected ? 'var(--notification-success)' : 'var(--brand-color)',
                        boxShadow: isConnected ? '0 0 10px var(--notification-success)' : 'none'
                    }} />
                    <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', fontWeight: '800', letterSpacing: '1px' }}>
                        {isConnected ? 'Secure Connection' : (isConnecting ? 'Establishing Tunnel...' : 'Global Infrastructure')}
                    </span>
                </div>
            </div>
        </div>
    );
}
