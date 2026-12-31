import type { LocationHubSlug } from '../contracts/marketplace.types.ts';

export interface MetroStationMeta {
  id: string;
  name: string;
  nameRu: string;
  lineName: string;
  lineNameRu: string;
  lineColor: string;
  hubSlug: LocationHubSlug;
  zoneMatch: string;
  walkMinutesToRudn: number;
  lat: number;
  lon: number;
  svgX: number;
  svgY: number;
  isCampusCore?: boolean;
}

export const RUDN_MOSCOW_STATIONS: MetroStationMeta[] = [
  {
    id: 'rudn-udn',
    name: 'Universitet Druzhby Narodov',
    nameRu: 'Университет Дружбы Народов',
    lineName: 'Troitskaya Line (16)',
    lineNameRu: 'Троицкая линия (16)',
    lineColor: '#10b981',
    hubSlug: 'rudn',
    zoneMatch: 'Miklukho-Maklaya',
    walkMinutesToRudn: 3,
    lat: 55.6494,
    lon: 37.5015,
    svgX: 205,
    svgY: 168,
    isCampusCore: true,
  },
  {
    id: 'belyaevo',
    name: 'Belyaevo',
    nameRu: 'Беляево',
    lineName: 'Kaluzhsko-Rizhskaya (6)',
    lineNameRu: 'Калужско-Рижская (6)',
    lineColor: '#f97316',
    hubSlug: 'belyaevo',
    zoneMatch: 'Belyaevo',
    walkMinutesToRudn: 12,
    lat: 55.6422,
    lon: 37.5256,
    svgX: 312,
    svgY: 192,
  },
  {
    id: 'konkovo',
    name: 'Konkovo',
    nameRu: 'Коньково',
    lineName: 'Kaluzhsko-Rizhskaya (6)',
    lineNameRu: 'Калужско-Рижская (6)',
    lineColor: '#f97316',
    hubSlug: 'belyaevo',
    zoneMatch: 'Konkovo',
    walkMinutesToRudn: 18,
    lat: 55.6336,
    lon: 37.5193,
    svgX: 292,
    svgY: 244,
  },
  {
    id: 'yugo-zapadnaya',
    name: 'Yugo-Zapadnaya',
    nameRu: 'Юго-Западная',
    lineName: 'Sokolnicheskaya (1)',
    lineNameRu: 'Сокольническая (1)',
    lineColor: '#ef4444',
    hubSlug: 'rudn',
    zoneMatch: 'Yugo-Zapadnaya',
    walkMinutesToRudn: 11,
    lat: 55.6637,
    lon: 37.4829,
    svgX: 102,
    svgY: 144,
  },
  {
    id: 'troparyovo',
    name: 'Troparyovo',
    nameRu: 'Тропарёво',
    lineName: 'Sokolnicheskaya (1)',
    lineNameRu: 'Сокольническая (1)',
    lineColor: '#ef4444',
    hubSlug: 'belyaevo',
    zoneMatch: 'Troparyovo',
    walkMinutesToRudn: 17,
    lat: 55.6458,
    lon: 37.4724,
    svgX: 68,
    svgY: 214,
  },
  {
    id: 'universitet',
    name: 'Universitet',
    nameRu: 'Университет',
    lineName: 'Sokolnicheskaya (1)',
    lineNameRu: 'Сокольническая (1)',
    lineColor: '#ef4444',
    hubSlug: 'moscow',
    zoneMatch: 'Universitet',
    walkMinutesToRudn: 24,
    lat: 55.6932,
    lon: 37.5345,
    svgX: 246,
    svgY: 54,
  },
  {
    id: 'kaluzhskaya',
    name: 'Novatorskaya / Kaluzhskaya',
    nameRu: 'Новаторская / Калужская',
    lineName: 'Big Circle / Orange (11/6)',
    lineNameRu: 'БКЛ / Оранжевая (11/6)',
    lineColor: '#38bdf8',
    hubSlug: 'moscow',
    zoneMatch: 'Central Moscow',
    walkMinutesToRudn: 16,
    lat: 55.657,
    lon: 37.5403,
    svgX: 342,
    svgY: 112,
  },
  {
    id: 'oktyabrskaya',
    name: 'Oktyabrskaya / Center',
    nameRu: 'Октябрьская / Центр',
    lineName: 'Circle / Orange (5/6)',
    lineNameRu: 'Кольцевая / Калужско-Рижская',
    lineColor: '#a855f7',
    hubSlug: 'moscow',
    zoneMatch: 'Citywide Delivery',
    walkMinutesToRudn: 28,
    lat: 55.7294,
    lon: 37.6114,
    svgX: 416,
    svgY: 48,
  },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestMoscowStation(lat: number, lon: number): {
  station: MetroStationMeta;
  distanceKm: number;
  walkMinutes: number;
} {
  let best = RUDN_MOSCOW_STATIONS[0];
  let bestKm = Infinity;
  for (const st of RUDN_MOSCOW_STATIONS) {
    const km = haversineKm(lat, lon, st.lat, st.lon);
    if (km < bestKm) {
      bestKm = km;
      best = st;
    }
  }
  const roundedKm = Math.round(bestKm * 10) / 10;
  return {
    station: best,
    distanceKm: roundedKm,
    walkMinutes: Math.max(1, Math.round((bestKm * 1000) / 78)),
  };
}

export function getZoneCoords(
  locationHub: LocationHubSlug,
  locationZone: string,
): { lat: number; lon: number; nearestStation: MetroStationMeta } {
  const z = locationZone.toLowerCase();
  const byZone = RUDN_MOSCOW_STATIONS.find(
    (st) =>
      z.includes(st.zoneMatch.toLowerCase()) ||
      z.includes(st.name.toLowerCase()) ||
      (z.includes('rudn') && st.isCampusCore),
  );
  if (byZone) {
    return { lat: byZone.lat, lon: byZone.lon, nearestStation: byZone };
  }
  const byHub =
    RUDN_MOSCOW_STATIONS.find((st) => st.hubSlug === locationHub) ?? RUDN_MOSCOW_STATIONS[0];
  return { lat: byHub.lat, lon: byHub.lon, nearestStation: byHub };
}
