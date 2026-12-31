import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Crosshair,
  MapPin,
  Navigation,
  Radar,
  TrainFront,
} from 'lucide-react';
import {
  haversineKm,
  RUDN_MOSCOW_STATIONS,
  type ListingItem,
  type MetroStationMeta,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button } from '@ui/index.ts';
import { useUserLocation } from '@modules/location/LocationContext.tsx';

interface MoscowMetroMapProps {
  listings: ListingItem[];
  navigate: (path: string) => void;
  onOpenListing?: (listing: ListingItem) => void;
  compact?: boolean;
}

export const MoscowMetroMap: React.FC<MoscowMetroMapProps> = ({
  listings,
  navigate,
  onOpenListing,
  compact = false,
}) => {
  const { lang, t } = useI18n();
  const {
    userLocation,
    detecting,
    detectGpsLocation,
    selectStation,
    setLocationModalOpen,
    getDistanceKmToZone,
  } = useUserLocation();

  const [selectedStationId, setSelectedStationId] = useState<string>(userLocation.stationId);

  const selectedStation: MetroStationMeta = useMemo(
    () =>
      RUDN_MOSCOW_STATIONS.find((s) => s.id === selectedStationId) ??
      RUDN_MOSCOW_STATIONS[0],
    [selectedStationId],
  );

  const countsByStation = useMemo(() => {
    const map: Record<string, ListingItem[]> = {};
    for (const st of RUDN_MOSCOW_STATIONS) {
      map[st.id] = listings.filter((item) => {
        const zone = item.locationZone.toLowerCase();
        if (zone.includes(st.zoneMatch.toLowerCase())) return true;
        if (st.isCampusCore && (item.locationHub === 'rudn' || zone.includes('rudn'))) {
          return true;
        }
        return item.locationHub === st.hubSlug;
      });
    }
    return map;
  }, [listings]);

  const nearbyListings = countsByStation[selectedStation.id] ?? [];

  const distanceToSelectedKm = useMemo(() => {
    const km = haversineKm(
      userLocation.lat,
      userLocation.lon,
      selectedStation.lat,
      selectedStation.lon,
    );
    return Math.round(km * 10) / 10;
  }, [userLocation.lat, userLocation.lon, selectedStation.lat, selectedStation.lon]);

  const handleDetectNearest = async () => {
    const detected = await detectGpsLocation();
    setSelectedStationId(detected.stationId);
  };

  const handlePickStation = (station: MetroStationMeta) => {
    setSelectedStationId(station.id);
    selectStation(station.id);
  };

  return (
    <div className={`mosa-metro-radar${compact ? ' is-compact' : ''}`}>
      <div className="mosa-metro-radar__bar">
        <div className="mosa-metro-radar__status">
          <span className="mosa-metro-radar__dot" aria-hidden="true" />
          <Radar size={14} />
          <span>
            {detecting
              ? t('Detecting your nearest Moscow Metro...', 'Определяем ближайшее метро...')
              : userLocation.source === 'gps'
                ? t(
                    `GPS anchored near ${userLocation.label} (${userLocation.distanceToStationKm} km)`,
                    `GPS-точка рядом с ${userLocation.label} (${userLocation.distanceToStationKm} км)`,
                  )
                : t(
                    'Interactive RUDN & SW Moscow Metro Radar',
                    'Интерактивный радар метро РУДН и Москвы',
                  )}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`mosa-metro-radar__detect-btn${detecting ? ' is-scanning' : ''}`}
            onClick={() => void handleDetectNearest()}
          >
            <Crosshair size={13} />
            <span>{t('Detect nearest', 'Найти рядом')}</span>
          </button>

          <button
            type="button"
            className="mosa-metro-radar__choose-btn"
            onClick={() => setLocationModalOpen(true)}
          >
            <MapPin size={13} />
            <span>{t('All stations', 'Все станции')}</span>
          </button>
        </div>
      </div>

      {/* Spacious Full-Width Map + Live Telemetry Grid */}
      <div className="mosa-metro-split">
        <div className="mosa-metro-svg-wrap">
          <svg
            className="mosa-metro-svg"
            viewBox="0 0 460 280"
            role="img"
            aria-label={t('RUDN and Moscow Metro Interactive Radar Map', 'Карта метро вокруг РУДН')}
          >
            <defs>
              <radialGradient id="mosaRadarBeam" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
                <stop offset="70%" stopColor="#10b981" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </radialGradient>
              <pattern id="mosaMapGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.09)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <rect width="460" height="280" rx="18" fill="#090b10" />
            <rect width="460" height="280" rx="18" fill="url(#mosaMapGrid)" />

            <ellipse
              cx="230"
              cy="155"
              rx="170"
              ry="92"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="4 6"
            />
            <circle
              cx={selectedStation.svgX}
              cy={selectedStation.svgY}
              r="72"
              fill="url(#mosaRadarBeam)"
            />

            {/* Animated Radar Sweep centered on active station */}
            <g transform={`translate(${selectedStation.svgX}, ${selectedStation.svgY})`}>
              <circle
                r="24"
                fill="none"
                stroke={selectedStation.lineColor}
                strokeOpacity="0.45"
                strokeWidth="1.2"
                className="mosa-radar-ring-1"
              />
              <circle
                r="44"
                fill="none"
                stroke={selectedStation.lineColor}
                strokeOpacity="0.25"
                strokeWidth="1"
                className="mosa-radar-ring-2"
              />
              <path
                d="M 0 0 L 62 -24 A 66 66 0 0 1 62 24 Z"
                fill={selectedStation.lineColor}
                fillOpacity="0.16"
                className="mosa-radar-sweep"
              />
            </g>

            {/* Line 1 (Red Sokolnicheskaya) */}
            <path
              id="line-red-path"
              d="M 246 54 Q 162 94 102 144 L 68 214"
              fill="none"
              stroke="#ef4444"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeOpacity="0.72"
            />
            {/* Line 6 (Orange Kaluzhsko-Rizhskaya) */}
            <path
              id="line-orange-path"
              d="M 416 48 L 342 112 Q 326 152 312 192 L 292 244"
              fill="none"
              stroke="#f97316"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeOpacity="0.72"
            />
            {/* Line 16 (Emerald Troitskaya) */}
            <path
              id="line-emerald-path"
              d="M 342 112 Q 262 138 205 168 L 136 244"
              fill="none"
              stroke="#10b981"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeOpacity="0.84"
            />
            {/* Miklukho-Maklaya Walking Corridor */}
            <path
              id="corridor-path"
              d="M 102 144 Q 154 154 205 168 Q 258 182 312 192"
              fill="none"
              stroke="#facc15"
              strokeWidth="1.9"
              strokeDasharray="5 4"
              className="mosa-corridor-flow"
            />

            {/* Animated Moving Metro Trains */}
            <circle r="3.4" fill="#fca5a5">
              <animateMotion dur="5.5s" repeatCount="indefinite">
                <mpath href="#line-red-path" />
              </animateMotion>
            </circle>
            <circle r="3.4" fill="#fdba74">
              <animateMotion dur="5.2s" repeatCount="indefinite">
                <mpath href="#line-orange-path" />
              </animateMotion>
            </circle>
            <circle r="3.8" fill="#6ee7b7">
              <animateMotion dur="4.2s" repeatCount="indefinite">
                <mpath href="#line-emerald-path" />
              </animateMotion>
            </circle>

            {/* Interactive Station Nodes */}
            {RUDN_MOSCOW_STATIONS.map((station) => {
              const isSelected = station.id === selectedStation.id;
              const count = (countsByStation[station.id] ?? []).length;
              const shortLabel =
                station.id === 'rudn-udn'
                  ? 'RUDN Metro'
                  : station.id === 'kaluzhskaya'
                    ? 'Novatorskaya'
                    : station.id === 'oktyabrskaya'
                      ? 'Center'
                      : lang === 'ru'
                        ? station.nameRu
                        : station.name;

              const labelAnchor =
                station.svgX > 360 ? 'end' : station.svgX < 95 ? 'start' : 'middle';
              const labelOffsetY = station.svgY < 75 ? -13 : 20;

              return (
                <g
                  key={station.id}
                  transform={`translate(${station.svgX}, ${station.svgY})`}
                  className="mosa-metro-node"
                  role="button"
                  tabIndex={0}
                  aria-label={`${station.name} (${count} providers)`}
                  onClick={() => handlePickStation(station)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePickStation(station);
                    }
                  }}
                >
                  <circle r="18" fill="transparent" />
                  <circle
                    r={isSelected ? 9.5 : station.isCampusCore ? 8 : 6.5}
                    fill="#0d0e11"
                    stroke={isSelected ? '#facc15' : station.lineColor}
                    strokeWidth={isSelected ? 3 : 2.4}
                  />
                  <circle
                    r={isSelected ? 3.8 : 2.5}
                    fill={isSelected ? '#facc15' : station.lineColor}
                  />

                  {count > 0 && (
                    <g transform="translate(9, -14)">
                      <rect
                        x="0"
                        y="0"
                        width="20"
                        height="14"
                        rx="7"
                        fill={isSelected ? '#facc15' : '#1e293b'}
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="0.8"
                      />
                      <text
                        x="10"
                        y="10"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        fill={isSelected ? '#0d0e11' : '#f8fafc'}
                      >
                        {count}
                      </text>
                    </g>
                  )}

                  <text
                    x="0"
                    y={labelOffsetY}
                    textAnchor={labelAnchor}
                    fontSize={isSelected || station.isCampusCore ? '10' : '9'}
                    fontWeight={isSelected ? '700' : '600'}
                    fill={isSelected ? '#fef08a' : '#cbd5e1'}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Station Telemetry & Nearby Providers */}
        <div className="mosa-metro-info-card">
          <div className="mosa-metro-info-top">
            <div>
              <div className="mosa-metro-info-line">
                <span
                  className="mosa-metro-line-dot"
                  style={{ backgroundColor: selectedStation.lineColor }}
                />
                <span>{lang === 'ru' ? selectedStation.lineNameRu : selectedStation.lineName}</span>
              </div>
              <strong className="mosa-metro-info-name">
                <TrainFront size={15} />
                {lang === 'ru' ? selectedStation.nameRu : selectedStation.name}
              </strong>
            </div>

            <Button
              variant="accent"
              size="sm"
              onClick={() => navigate(`/${selectedStation.hubSlug}`)}
            >
              <span>
                {nearbyListings.length} {t('nearby', 'рядом')}
              </span>
              <ArrowRight size={13} />
            </Button>
          </div>

          <div className="mosa-metro-info-meta">
            <Badge variant="dark" size="sm">
              <Navigation size={11} />
              {distanceToSelectedKm > 0
                ? `${distanceToSelectedKm} km`
                : `${selectedStation.walkMinutesToRudn} ${t('min walk', 'мин пешком')}`}
            </Badge>
            <span className="mosa-metro-zone-label">
              <MapPin size={12} />
              {selectedStation.zoneMatch} · {selectedStation.walkMinutesToRudn} {t('min to RUDN', 'мин до РУДН')}
            </span>
          </div>

          {nearbyListings.length > 0 && (
            <div className="mosa-metro-nearby-list">
              {nearbyListings.slice(0, 4).map((item) => {
                const km = getDistanceKmToZone(item.locationHub, item.locationZone);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="mosa-metro-nearby-chip"
                    onClick={() =>
                      onOpenListing ? onOpenListing(item) : navigate(`/${selectedStation.hubSlug}`)
                    }
                  >
                    <span className="mosa-metro-nearby-title">
                      {t(item.title, item.titleRu)}
                    </span>
                    <span className="mosa-metro-nearby-price tabular-nums">
                      {km} km · {item.priceRub > 0 ? `${item.priceRub} ₽` : t('Free', 'Беспл.')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mosa-metro-station-pills" role="list" aria-label={t('Metro stations', 'Станции метро')}>
            {RUDN_MOSCOW_STATIONS.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`mosa-metro-station-pill${st.id === selectedStation.id ? ' is-active' : ''}`}
                onClick={() => handlePickStation(st)}
              >
                <span
                  className="mosa-metro-line-dot"
                  style={{ backgroundColor: st.lineColor }}
                />
                {st.id === 'rudn-udn'
                  ? 'RUDN'
                  : lang === 'ru'
                    ? st.nameRu.split(' ')[0]
                    : st.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
