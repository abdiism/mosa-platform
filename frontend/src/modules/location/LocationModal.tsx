import { Crosshair, MapPin, Navigation, TrainFront } from 'lucide-react';
import { RUDN_MOSCOW_STATIONS } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, Modal } from '@ui/index.ts';
import { useUserLocation } from './LocationContext.tsx';

export function LocationModal() {
  const { lang, t } = useI18n();
  const {
    userLocation,
    detecting,
    locationModalOpen,
    setLocationModalOpen,
    detectGpsLocation,
    selectStation,
    activeStation,
  } = useUserLocation();

  return (
    <Modal
      open={locationModalOpen}
      onClose={() => setLocationModalOpen(false)}
      size="md"
      title={t('Your Moscow Location & Nearest Metro', 'Ваша локация в Москве и ближайшее метро')}
      subtitle={t(
        'MOSA uses your chosen metro or GPS to sort distances in km across all 6 marketplaces.',
        'MOSA использует выбранное метро или GPS, чтобы показывать точное расстояние в км.',
      )}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            padding: 14,
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-hairline)',
            background: 'var(--bg-surface-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
              {t('ACTIVE ANCHOR', 'ТЕКУЩАЯ ТОЧКА')}
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <MapPin size={15} />
              {lang === 'ru' ? activeStation.nameRu : activeStation.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {userLocation.source === 'gps'
                ? t(
                    `GPS detected · ${userLocation.distanceToStationKm} km (${userLocation.walkMinutes} min walk)`,
                    `GPS · ${userLocation.distanceToStationKm} км (${userLocation.walkMinutes} мин пешком)`,
                  )
                : t(
                    `${activeStation.lineName} · ~${activeStation.walkMinutesToRudn} min to RUDN`,
                    `${activeStation.lineNameRu} · ~${activeStation.walkMinutesToRudn} мин до РУДН`,
                  )}
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            loading={detecting}
            leftIcon={<Crosshair size={14} />}
            onClick={() => void detectGpsLocation()}
          >
            {t('Use GPS Location', 'Определить по GPS')}
          </Button>
        </div>

        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            {t('Or pick your nearest Moscow Metro station:', 'Или выберите ближайшую станцию метро:')}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
            {RUDN_MOSCOW_STATIONS.map((st) => {
              const isSelected = st.id === userLocation.stationId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    selectStation(st.id);
                    setLocationModalOpen(false);
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: isSelected
                      ? '1.5px solid var(--text-primary)'
                      : '1px solid var(--border-hairline)',
                    background: isSelected ? 'var(--bg-surface-subtle)' : 'var(--bg-surface)',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 999,
                          backgroundColor: st.lineColor,
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {lang === 'ru' ? st.nameRu : st.name}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      <Navigation size={10} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {st.walkMinutesToRudn} {t('min to RUDN', 'мин до РУДН')}
                    </div>
                  </div>
                  {st.isCampusCore && (
                    <Badge variant="green" size="sm">
                      <TrainFront size={10} />
                      RUDN
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
