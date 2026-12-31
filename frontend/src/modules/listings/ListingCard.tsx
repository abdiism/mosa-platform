import { useState } from 'react';
import { ArrowRight, Camera, Heart, MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { MARKETPLACE_BY_SLUG, type ListingItem, type MarketplaceSlug } from '@mosa/shared';
import { getMarketplaceTheme, useTheme } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, CredibilityBadge } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import './listings.css';

const MARKETPLACE_EMOJI: Record<MarketplaceSlug, string> = {
  beauty: '💇🏾‍♀️',
  food: '🍛',
  shop: '🧵',
  services: '💻',
  events: '🎉',
  living: '🛬',
};

export interface ListingCardProps {
  listing: ListingItem;
  onOpen: (listing: ListingItem) => void;
  saved?: boolean;
  onToggleSave?: (listingId: string) => void | Promise<boolean>;
  accentColor?: string;
  compact?: boolean;
  className?: string;
}

export function ListingCard({
  listing,
  onOpen,
  saved: controlledSaved,
  onToggleSave,
  accentColor,
  compact = false,
  className = '',
}: ListingCardProps) {
  const { mode } = useTheme();
  const { lang, dict, t } = useI18n();
  const { savedIds, toggleSave } = useAuth();
  const { getDistanceKmToZone } = useUserLocation();
  const distanceKm = getDistanceKmToZone(listing.locationHub, listing.locationZone);

  const isSaved = controlledSaved ?? savedIds.includes(listing.id);
  const handleToggleSave = (id: string) => (onToggleSave ? onToggleSave(id) : toggleSave(id));
  const palette = getMarketplaceTheme(listing.marketplace);
  const marketplaceMeta = MARKETPLACE_BY_SLUG[listing.marketplace];

  const softTint = mode === 'dark' ? palette.softTintDark : palette.softTintLight;
  const stripeHex = mode === 'dark' ? palette.stripeHexDark : palette.stripeHexLight;
  const badgeBg = mode === 'dark' ? palette.badgeBgDark : palette.badgeBgLight;
  const badgeText = mode === 'dark' ? palette.badgeTextDark : palette.badgeTextLight;

  const photos = listing.photos ?? [];
  const hasPhotos = photos.length > 0;
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const safePhotoIndex = activePhotoIndex < photos.length ? activePhotoIndex : 0;

  const headerStyle = hasPhotos
    ? {
        borderTop: accentColor ? `2px solid ${accentColor}` : undefined,
      }
    : {
        backgroundColor: softTint,
        backgroundImage: `repeating-linear-gradient(135deg, transparent 0px, transparent 10px, ${stripeHex} 10px, ${stripeHex} 12px)`,
        borderTop: accentColor ? `2px solid ${accentColor}` : undefined,
      };

  const title = t(listing.title, listing.titleRu);
  const summary = t(listing.summary, listing.summaryRu);
  const formattedPrice =
    listing.priceRub > 0
      ? `${listing.priceRub.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')} ${dict.common.rubSymbol}`
      : t('Free / Negotiable', 'Бесплатно / По договорённости');

  const actionLabel = dict.actions[listing.actionMode] ?? dict.actions.open;

  return (
    <article
      className={`mosa-listing-card ${compact ? 'mosa-listing-card--compact' : ''} ${hasPhotos ? 'mosa-listing-card--with-photo' : ''} ${className}`.trim()}
    >
      <div className="mosa-listing-card__header" style={headerStyle}>
        {hasPhotos && (
          <>
            <img
              src={photos[safePhotoIndex]}
              alt={title}
              className="mosa-listing-card__cover-img"
              loading="lazy"
              onClick={() => onOpen(listing)}
            />
            <div className="mosa-listing-card__photo-scrim" aria-hidden="true" />
          </>
        )}

        <div className="mosa-listing-card__top-row">
          <div className="mosa-listing-card__pills">
            <span
              className="mosa-badge mosa-badge--sm"
              style={{ backgroundColor: badgeBg, color: badgeText }}
            >
              {listing.subcategory || (marketplaceMeta ? t(marketplaceMeta.shortName, marketplaceMeta.shortNameRu) : listing.marketplace)}
            </span>
            {listing.featured && (
              <Badge variant="yellow" size="sm" icon={<Sparkles size={10} />}>
                {dict.listing.featured}
              </Badge>
            )}
            {listing.sellerVerified && !listing.featured && (
              <Badge variant="green" size="sm" icon={<ShieldCheck size={10} />}>
                {dict.listing.verified}
              </Badge>
            )}
          </div>

          <button
            type="button"
            className={`mosa-listing-card__save-btn ${isSaved ? 'mosa-listing-card__save-btn--saved' : ''}`}
            onClick={(event) => {
              event.stopPropagation();
              void handleToggleSave(listing.id);
            }}
            aria-label={isSaved ? dict.actions.saved : dict.actions.save}
            aria-pressed={isSaved}
          >
            <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="mosa-listing-card__bottom-row">
          {hasPhotos ? (
            <div className="mosa-listing-card__photo-controls">
              <span className="mosa-listing-card__photo-count">
                <Camera size={11} />
                {safePhotoIndex + 1}/{photos.length}
              </span>
              {photos.length > 1 && (
                <div className="mosa-listing-card__photo-dots" role="tablist" aria-label={t('Preview photos', 'Фотографии')}>
                  {photos.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`mosa-listing-card__photo-dot${idx === safePhotoIndex ? ' is-active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhotoIndex(idx);
                      }}
                      aria-label={`Photo ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mosa-listing-card__icon-tile" aria-hidden="true">
              {MARKETPLACE_EMOJI[listing.marketplace] ?? '✨'}
            </div>
          )}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <CredibilityBadge score={listing.sellerCredibilityScore} />
            {listing.sellerVerified && listing.featured && (
              <Badge variant="dark" size="sm" icon={<ShieldCheck size={10} />}>
                {dict.listing.verified}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="mosa-listing-card__body">
        <h3
          className="mosa-listing-card__title"
          onClick={() => onOpen(listing)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen(listing);
            }
          }}
        >
          {title}
        </h3>

        <p className="mosa-listing-card__summary">{summary}</p>

        <div className="mosa-listing-card__meta">
          <span className="mosa-listing-card__meta-item">
            <MapPin size={12} />
            {listing.locationZone || listing.locationHub.toUpperCase()} · {distanceKm} km
          </span>

          {listing.languages.length > 0 && (
            <span className="mosa-listing-card__meta-item">
              · {listing.languages.slice(0, 3).map((l) => l.toUpperCase()).join(' / ')}
            </span>
          )}

          {listing.ratingCount > 0 && (
            <span className="mosa-listing-card__meta-item tabular-nums" style={{ marginLeft: 'auto', color: 'var(--text-primary)', fontWeight: 600 }}>
              <Star size={12} fill="#eab308" color="#eab308" />
              {listing.ratingAvg.toFixed(1)}
              <span style={{ color: 'var(--text-subtle)', fontWeight: 400 }}>
                ({listing.ratingCount})
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="mosa-listing-card__footer">
        <div className="mosa-listing-card__price">
          <span className="mosa-listing-card__price-value tabular-nums">{formattedPrice}</span>
          {listing.priceRub > 0 && listing.priceUnit && (
            <span className="mosa-listing-card__price-unit">/ {listing.priceUnit}</span>
          )}
        </div>

        <Button
          variant="secondary"
          size="sm"
          rightIcon={<ArrowRight size={13} />}
          onClick={() => onOpen(listing)}
        >
          {actionLabel}
        </Button>
      </div>
    </article>
  );
}
