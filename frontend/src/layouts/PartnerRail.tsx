import { useState } from 'react';
import { ArrowUpRight, Plus, Sparkles, X } from 'lucide-react';
import type { AdSlot } from '@mosa/shared';
import { api } from '@services/api-client.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import './shell.css';

export interface PartnerRailProps {
  slots: AdSlot[];
  onOpenPartnerModal: (slotKey?: string) => void;
}

const FALLBACK_OPEN_SLOTS: AdSlot[] = [
  {
    id: 'fallback-featured-1',
    slotKey: 'featured-rudn-global-hub',
    title: 'Featured Campus Sponsor',
    placement: 'rail_featured',
    priceWeeklyRub: 4500,
    status: 'open',
    advertiserName: null,
    tagline: 'Pin your brand at the top of MOSA',
    taglineRu: 'Закрепите бренд в топе MOSA',
    badgeText: 'TOP SPOT',
    ctaUrl: null,
    iconEmoji: '✨',
    accentHex: '#f5d96b',
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
  {
    id: 'fallback-grid-1',
    slotKey: 'grid-open-brand-1',
    title: 'Sponsor Tile 1',
    placement: 'rail_grid',
    priceWeeklyRub: 2500,
    status: 'open',
    advertiserName: null,
    tagline: null,
    taglineRu: null,
    badgeText: null,
    ctaUrl: null,
    iconEmoji: null,
    accentHex: null,
    marketplaceScope: 'all',
    impressions: 0,
    clicks: 0,
  },
];

function isSafeExternalUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function PartnerRail({ slots, onOpenPartnerModal }: PartnerRailProps) {
  const { lang, dict, t } = useI18n();
  const { user } = useAuth();
  const [mobileBannerDismissed, setMobileBannerDismissed] = useState(false);

  const isLoggedIn = Boolean(user);
  const effectiveSlots = slots.length > 0 ? slots : FALLBACK_OPEN_SLOTS;

  // When logged in, hide noisy empty placeholder slots and keep only clean live partners!
  const featuredSlots = effectiveSlots.filter((s) =>
    s.placement === 'rail_featured' && (!isLoggedIn || s.status === 'occupied'),
  );
  const gridSlots = effectiveSlots.filter((s) =>
    s.placement === 'rail_grid' && (!isLoggedIn || s.status === 'occupied'),
  );
  const stackSlots = effectiveSlots.filter((s) =>
    s.placement === 'rail_stack' && (!isLoggedIn || s.status === 'occupied'),
  );

  const primaryOccupied =
    effectiveSlots.find((s) => s.status === 'occupied' && s.advertiserName) ?? null;

  const handleOccupiedClick = (slot: AdSlot) => {
    void api.ads.trackClick(slot.slotKey).catch(() => undefined);
    const safeUrl = isSafeExternalUrl(slot.ctaUrl);
    if (safeUrl) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } else {
      onOpenPartnerModal(slot.slotKey);
    }
  };

  const formatWeekly = (rub: number) =>
    `${rub.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')} ${dict.common.rubSymbol}${dict.adsRail.weeklySuffix}`;

  return (
    <>
      {/* Sleek Mobile-Only Compact Promo Card (Wealthsimple Trade Show style) */}
      {!mobileBannerDismissed && primaryOccupied && (
        <section
          className="mosa-mobile-partner-card"
          aria-label={dict.adsRail.headerTitle}
        >
          <div className="mosa-mobile-partner-card__content">
            <div className="mosa-mobile-partner-card__top">
              <Badge variant="yellow" size="sm">
                <Sparkles size={10} />
                {primaryOccupied.badgeText ?? dict.adsRail.headerTitle}
              </Badge>
              <button
                type="button"
                className="mosa-mobile-partner-card__close"
                onClick={() => setMobileBannerDismissed(true)}
                aria-label={t('Dismiss spotlight', 'Скрыть')}
              >
                <X size={14} />
              </button>
            </div>

            <div className="mosa-mobile-partner-card__brand">
              <span>{primaryOccupied.iconEmoji ?? '🌍'}</span>
              <strong>{primaryOccupied.advertiserName}</strong>
            </div>

            {(primaryOccupied.tagline || primaryOccupied.taglineRu) && (
              <p className="mosa-mobile-partner-card__desc">
                {t(primaryOccupied.tagline ?? '', primaryOccupied.taglineRu)}
              </p>
            )}

            <div className="mosa-mobile-partner-card__actions">
              <button
                type="button"
                className="mosa-mobile-partner-card__cta"
                onClick={() => handleOccupiedClick(primaryOccupied)}
              >
                {t('Learn more', 'Подробнее')}
                <ArrowUpRight size={13} />
              </button>
              <button
                type="button"
                className="mosa-mobile-partner-card__link"
                onClick={() => onOpenPartnerModal()}
              >
                {dict.adsRail.advertiseLink}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Desktop / Large Tablet Clean Right Partner Rail */}
      <aside
        className={`mosa-partner-rail${isLoggedIn ? ' mosa-partner-rail--compact' : ''}`}
        aria-label={dict.adsRail.headerTitle}
      >
        <div className="mosa-partner-rail__header">
          <span className="mosa-partner-rail__title">
            <span className="mosa-live-dot" aria-hidden="true" />
            {isLoggedIn
              ? t('Campus Partners', 'Партнёры кампуса')
              : dict.adsRail.headerTitle}
            {!isLoggedIn && (
              <Badge variant="green" size="sm">
                {dict.adsRail.liveTag}
              </Badge>
            )}
          </span>

          <button
            type="button"
            className="mosa-partner-rail__link"
            onClick={() => onOpenPartnerModal()}
          >
            {isLoggedIn ? t('Partner', 'Партнёрство') : dict.adsRail.advertiseLink}
          </button>
        </div>

        {/* Featured Placement */}
        {featuredSlots.length > 0 && (
          <div className="mosa-partner-rail__group">
            <div className="mosa-partner-rail__group-label">{dict.adsRail.poweredBy}</div>
            {featuredSlots.map((slot) =>
              slot.status === 'occupied' && slot.advertiserName ? (
                <button
                  key={slot.id}
                  type="button"
                  className="mosa-partner-featured"
                  onClick={() => handleOccupiedClick(slot)}
                >
                  <div className="mosa-partner-featured__top">
                    <span className="mosa-partner-featured__brand">
                      {slot.iconEmoji && <span>{slot.iconEmoji}</span>}
                      <span>{slot.advertiserName}</span>
                    </span>
                    {slot.badgeText ? (
                      <Badge variant="yellow" size="sm">
                        {slot.badgeText}
                      </Badge>
                    ) : (
                      <ArrowUpRight size={14} color="#f5d96b" />
                    )}
                  </div>
                  {(slot.tagline || slot.taglineRu) && (
                    <p className="mosa-partner-featured__desc">
                      {t(slot.tagline ?? '', slot.taglineRu)}
                    </p>
                  )}
                </button>
              ) : (
                <button
                  key={slot.id}
                  type="button"
                  className="mosa-partner-open-slot"
                  onClick={() => onOpenPartnerModal(slot.slotKey)}
                >
                  <span
                    className="mosa-partner-open-slot__title"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <Plus size={13} />
                    {dict.adsRail.advertiseHere}
                  </span>
                  <span className="mosa-partner-open-slot__meta tabular-nums">
                    {slot.title} · {formatWeekly(slot.priceWeeklyRub)}
                  </span>
                </button>
              ),
            )}
          </div>
        )}

        {/* 2-Column Sponsor Grid */}
        {gridSlots.length > 0 && (
          <div className="mosa-partner-rail__group">
            <div className="mosa-partner-rail__group-label">{dict.adsRail.sponsoredBy}</div>
            <div className="mosa-partner-grid">
              {gridSlots.map((slot) =>
                slot.status === 'occupied' && slot.advertiserName ? (
                  <button
                    key={slot.id}
                    type="button"
                    className="mosa-partner-grid-card"
                    onClick={() => handleOccupiedClick(slot)}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                      }}
                    >
                      <span style={{ fontSize: 16 }}>{slot.iconEmoji ?? '⭐'}</span>
                      <ArrowUpRight size={12} className="mosa-muted" />
                    </div>
                    <div className="mosa-partner-grid-card__name">{slot.advertiserName}</div>
                    {(slot.tagline || slot.taglineRu) && (
                      <div className="mosa-partner-grid-card__sub">
                        {t(slot.tagline ?? '', slot.taglineRu)}
                      </div>
                    )}
                  </button>
                ) : (
                  <button
                    key={slot.id}
                    type="button"
                    className="mosa-partner-open-slot"
                    onClick={() => onOpenPartnerModal(slot.slotKey)}
                  >
                    <span
                      className="mosa-partner-open-slot__title"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      <Plus size={12} />
                      {dict.adsRail.advertiseHere}
                    </span>
                    <span className="mosa-partner-open-slot__meta tabular-nums">
                      {formatWeekly(slot.priceWeeklyRub)}
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>
        )}

        {/* Stack Partner Slots */}
        {stackSlots.length > 0 && (
          <div className="mosa-partner-rail__group">
            <div className="mosa-partner-rail__group-label">{dict.adsRail.campusPartners}</div>
            {stackSlots.map((slot) =>
              slot.status === 'occupied' && slot.advertiserName ? (
                <button
                  key={slot.id}
                  type="button"
                  className="mosa-partner-stack-card"
                  onClick={() => handleOccupiedClick(slot)}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0 }}>
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 8,
                        border: '1px solid var(--border-hairline)',
                        backgroundColor: 'var(--bg-surface-subtle)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 15,
                        flexShrink: 0,
                      }}
                    >
                      {slot.iconEmoji ?? '🏪'}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {slot.advertiserName}
                      </div>
                      {(slot.tagline || slot.taglineRu) && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                          {t(slot.tagline ?? '', slot.taglineRu)}
                        </div>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight
                    size={13}
                    className="mosa-muted"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                </button>
              ) : (
                <button
                  key={slot.id}
                  type="button"
                  className="mosa-partner-open-slot"
                  onClick={() => onOpenPartnerModal(slot.slotKey)}
                >
                  <span
                    className="mosa-partner-open-slot__title"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <Plus size={13} />
                    {dict.adsRail.yourBrandHere}
                  </span>
                  <span className="mosa-partner-open-slot__meta tabular-nums">
                    {dict.adsRail.openSlotHint} · {formatWeekly(slot.priceWeeklyRub)}
                  </span>
                </button>
              ),
            )}
          </div>
        )}

        <div className="mosa-partner-rail__footer">
          {!isLoggedIn && (
            <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>
              {dict.adsRail.footerNote}
            </p>
          )}
          <Button
            variant={isLoggedIn ? 'ghost' : 'secondary'}
            size="sm"
            fullWidth
            onClick={() => onOpenPartnerModal()}
          >
            {isLoggedIn
              ? t('Promote your brand →', 'Стать партнёром →')
              : dict.adsRail.bookSlotCta}
          </Button>
        </div>
      </aside>
    </>
  );
}
