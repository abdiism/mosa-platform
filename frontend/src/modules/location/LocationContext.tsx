import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  findNearestMoscowStation,
  getZoneCoords,
  haversineKm,
  RUDN_MOSCOW_STATIONS,
  type LocationHubSlug,
  type MetroStationMeta,
} from '@mosa/shared';

export interface UserGeoPoint {
  lat: number;
  lon: number;
  stationId: string;
  label: string;
  source: 'gps' | 'station' | 'default';
  distanceToStationKm: number;
  walkMinutes: number;
  promptDismissed?: boolean;
}

export interface LocationContextValue {
  userLocation: UserGeoPoint;
  detecting: boolean;
  locationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  detectGpsLocation: () => Promise<UserGeoPoint>;
  selectStation: (stationId: string) => void;
  dismissLocationPrompt: () => void;
  getDistanceKmToZone: (hub: LocationHubSlug, zone: string) => number;
  activeStation: MetroStationMeta;
}

const STORAGE_KEY = 'mosa_user_location_v1';

const DEFAULT_STATION = RUDN_MOSCOW_STATIONS[0];

const DEFAULT_POINT: UserGeoPoint = {
  lat: DEFAULT_STATION.lat,
  lon: DEFAULT_STATION.lon,
  stationId: DEFAULT_STATION.id,
  label: DEFAULT_STATION.name,
  source: 'default',
  distanceToStationKm: 0.2,
  walkMinutes: 3,
  promptDismissed: false,
};

const LocationContext = createContext<LocationContextValue | null>(null);

function loadStoredLocation(): UserGeoPoint {
  if (typeof window === 'undefined') return DEFAULT_POINT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_POINT;
    const parsed = JSON.parse(raw) as Partial<UserGeoPoint>;
    if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number' && parsed.stationId) {
      return {
        ...DEFAULT_POINT,
        ...parsed,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return DEFAULT_POINT;
}

function saveLocation(point: UserGeoPoint): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(point));
  } catch {
    // Ignore storage issues
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [userLocation, setUserLocation] = useState<UserGeoPoint>(loadStoredLocation);
  const [detecting, setDetecting] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const selectStation = useCallback((stationId: string) => {
    const st = RUDN_MOSCOW_STATIONS.find((s) => s.id === stationId) ?? DEFAULT_STATION;
    const next: UserGeoPoint = {
      lat: st.lat,
      lon: st.lon,
      stationId: st.id,
      label: st.name,
      source: 'station',
      distanceToStationKm: 0.2,
      walkMinutes: st.walkMinutesToRudn,
      promptDismissed: true,
    };
    setUserLocation(next);
    saveLocation(next);
  }, []);

  const dismissLocationPrompt = useCallback(() => {
    setUserLocation((prev) => {
      const next = { ...prev, promptDismissed: true };
      saveLocation(next);
      return next;
    });
  }, []);

  const detectGpsLocation = useCallback((): Promise<UserGeoPoint> => {
    setDetecting(true);
    return new Promise((resolve) => {
      const fallback = () => {
        const next: UserGeoPoint = {
          lat: DEFAULT_STATION.lat,
          lon: DEFAULT_STATION.lon,
          stationId: DEFAULT_STATION.id,
          label: DEFAULT_STATION.name,
          source: 'station',
          distanceToStationKm: 0.2,
          walkMinutes: 3,
          promptDismissed: true,
        };
        setUserLocation(next);
        saveLocation(next);
        setDetecting(false);
        resolve(next);
      };

      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        window.setTimeout(fallback, 450);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const nearest = findNearestMoscowStation(latitude, longitude);
          // If testing outside Moscow region (> 45 km), anchor gracefully to RUDN campus coordinates
          if (nearest.distanceKm > 45) {
            const next: UserGeoPoint = {
              lat: DEFAULT_STATION.lat,
              lon: DEFAULT_STATION.lon,
              stationId: DEFAULT_STATION.id,
              label: DEFAULT_STATION.name,
              source: 'station',
              distanceToStationKm: 0.2,
              walkMinutes: 3,
              promptDismissed: true,
            };
            setUserLocation(next);
            saveLocation(next);
            setDetecting(false);
            resolve(next);
            return;
          }

          const next: UserGeoPoint = {
            lat: latitude,
            lon: longitude,
            stationId: nearest.station.id,
            label: nearest.station.name,
            source: 'gps',
            distanceToStationKm: nearest.distanceKm,
            walkMinutes: nearest.walkMinutes,
            promptDismissed: true,
          };
          setUserLocation(next);
          saveLocation(next);
          setDetecting(false);
          resolve(next);
        },
        () => fallback(),
        { timeout: 3500 },
      );
    });
  }, []);

  const getDistanceKmToZone = useCallback(
    (hub: LocationHubSlug, zone: string): number => {
      const target = getZoneCoords(hub, zone);
      const km = haversineKm(userLocation.lat, userLocation.lon, target.lat, target.lon);
      return Math.max(0.2, Math.round(km * 10) / 10);
    },
    [userLocation.lat, userLocation.lon],
  );

  const activeStation = useMemo(
    () =>
      RUDN_MOSCOW_STATIONS.find((s) => s.id === userLocation.stationId) ?? DEFAULT_STATION,
    [userLocation.stationId],
  );

  const value = useMemo<LocationContextValue>(
    () => ({
      userLocation,
      detecting,
      locationModalOpen,
      setLocationModalOpen,
      detectGpsLocation,
      selectStation,
      dismissLocationPrompt,
      getDistanceKmToZone,
      activeStation,
    }),
    [
      userLocation,
      detecting,
      locationModalOpen,
      detectGpsLocation,
      selectStation,
      dismissLocationPrompt,
      getDistanceKmToZone,
      activeStation,
    ],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useUserLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useUserLocation must be used inside LocationProvider');
  }
  return ctx;
}
