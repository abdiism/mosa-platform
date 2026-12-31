import React, { useMemo } from 'react';
import { Rocket } from 'lucide-react';
import {
  LAUNCH_12_CATEGORIES,
  MARKETPLACE_BY_SLUG,
  TOTAL_LAUNCH_PROVIDER_TARGET,
  type ListingItem,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button } from '@ui/index.ts';

interface Launch12TrackerProps {
  listings: ListingItem[];
  navigate: (path: string) => void;
}

export const Launch12Tracker: React.FC<Launch12TrackerProps> = ({
  listings,
  navigate,
}) => {
  const { lang, t } = useI18n();

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cat of LAUNCH_12_CATEGORIES) {
      counts.set(cat.id, 0);
    }

    for (const item of listings) {
      if (item.launchPriorityCategory && counts.has(item.launchPriorityCategory)) {
        counts.set(
          item.launchPriorityCategory,
          (counts.get(item.launchPriorityCategory) ?? 0) + 1,
        );
      } else {
        const subLower = item.subcategory.toLowerCase();
        const match = LAUNCH_12_CATEGORIES.find(
          (c) =>
            c.marketplace === item.marketplace &&
            (subLower.includes(c.name.toLowerCase()) ||
              c.name.toLowerCase().includes(subLower)),
        );
        if (match) {
          counts.set(match.id, (counts.get(match.id) ?? 0) + 1);
        }
      }
    }

    const totalLive = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
    const pct = Math.min(
      100,
      Math.round((totalLive / TOTAL_LAUNCH_PROVIDER_TARGET) * 100),
    );
    return { counts, totalLive, pct };
  }, [listings]);

  return (
    <section
      className="mosa-home-launch-card"
      aria-labelledby="home-launch12-heading"
    >
      <div className="mosa-home-section-head">
        <div>
          <span className="mosa-home-eyebrow">
            <Rocket size={14} />
            {t('RUDN First-Wave Launch Roadmap', 'Первая волна запуска в РУДН')}
          </span>
          <h2 id="home-launch12-heading" className="mosa-home-h2">
            {t(
              '12 Priority Launch Categories · 100 Provider Target',
              '12 приоритетных категорий · Цель: 100 исполнителей',
            )}
          </h2>
          <p className="mosa-home-lead">
            {t(
              'Live progress across high-demand campus services & food categories around Miklukho-Maklaya.',
              'Прогресс по самым востребованным категориям вокруг кампуса РУДН и Беляево.',
            )}
          </p>
        </div>

        <div className="mosa-home-launch-summary">
          <div className="mosa-home-launch-total-pill">
            <span>
              {stats.totalLive} / {TOTAL_LAUNCH_PROVIDER_TARGET}
            </span>
            {t('providers live', 'активно')} ({stats.pct}%)
          </div>
          <Button variant="primary" size="sm" onClick={() => navigate('/seller')}>
            {t('Join as provider', 'Стать исполнителем')}
          </Button>
        </div>
      </div>

      <div
        className="mosa-home-launch-overall-bar"
        role="progressbar"
        aria-valuenow={stats.totalLive}
        aria-valuemin={0}
        aria-valuemax={TOTAL_LAUNCH_PROVIDER_TARGET}
      >
        <div
          className="mosa-home-launch-overall-fill"
          style={{ width: `${Math.max(4, stats.pct)}%` }}
        />
      </div>

      <div className="mosa-home-launch-grid">
        {LAUNCH_12_CATEGORIES.map((cat) => {
          const count = stats.counts.get(cat.id) ?? 0;
          const pct = Math.min(100, Math.round((count / cat.targetProviders) * 100));
          const mktMeta = MARKETPLACE_BY_SLUG[cat.marketplace];
          return (
            <div
              key={cat.id}
              className="mosa-home-launch-item"
              role="button"
              tabIndex={0}
              onClick={() => navigate(mktMeta.route)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(mktMeta.route);
                }
              }}
            >
              <div className="mosa-home-launch-item-top">
                <span className="mosa-home-launch-prio">
                  #{String(cat.priority).padStart(2, '0')}
                </span>
                <Badge variant="outline">
                  {lang === 'ru' ? mktMeta.shortNameRu : mktMeta.shortName}
                </Badge>
                <span className="mosa-home-launch-ratio">
                  {count}/{cat.targetProviders}
                </span>
              </div>
              <div className="mosa-home-launch-name">
                {lang === 'ru' ? cat.nameRu : cat.name}
              </div>
              <div className="mosa-home-launch-bar">
                <div
                  className="mosa-home-launch-fill"
                  style={{ width: `${Math.max(pct, count > 0 ? 10 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
