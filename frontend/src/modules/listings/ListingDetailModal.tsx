import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  CUSTOMER_INTENTIONS,
  MARKETPLACE_BY_SLUG,
  type ListingItem,
  type ReviewItem,
} from '@mosa/shared';
import { api } from '@services/api-client.ts';
import { getMarketplaceTheme, useTheme } from '@themes/index.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, CredibilityBadge, Input, Modal, Select, Textarea, useToast } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import './listings.css';

export interface ListingDetailModalProps {
  listing: ListingItem | null;
  open: boolean;
  onClose: () => void;
}

export function ListingDetailModal({ listing, open, onClose }: ListingDetailModalProps) {
  const { mode } = useTheme();
  const { lang, dict, t } = useI18n();
  const { user, savedIds, toggleSave, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);

  // Booking form state
  const [preferredDate, setPreferredDate] = useState('');
  const [contactChannel, setContactChannel] = useState('Telegram');
  const [notes, setNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSent, setBookingSent] = useState(false);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadReviews = useCallback(async (listingId: string) => {
    setReviewsLoading(true);
    try {
      const items = await api.reviews.list(listingId);
      setReviews(items);
    } catch {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && listing) {
      setSelectedPhotoIdx(0);
      setBookingSent(false);
      setPreferredDate('');
      setNotes('');
      setComment('');
      setRating(5);
      void loadReviews(listing.id);
    }
  }, [open, listing, loadReviews]);

  if (!listing) return null;

  const isSaved = savedIds.includes(listing.id);
  const photos = listing.photos ?? [];
  const safePhotoIdx = selectedPhotoIdx < photos.length ? selectedPhotoIdx : 0;
  const palette = getMarketplaceTheme(listing.marketplace);
  const mpMeta = MARKETPLACE_BY_SLUG[listing.marketplace];
  const softTint = mode === 'dark' ? palette.softTintDark : palette.softTintLight;
  const stripeHex = mode === 'dark' ? palette.stripeHexDark : palette.stripeHexLight;

  const title = t(listing.title, listing.titleRu);
  const description = t(listing.description || listing.summary, listing.descriptionRu || listing.summaryRu);

  const communityChips = listing.communities
    .map((slug) => COMMUNITY_STOREFRONTS.find((c) => c.slug === slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const intentionChips = listing.intentions
    .map((slug) => CUSTOMER_INTENTIONS.find((i) => i.slug === slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const formattedPrice =
    listing.priceRub > 0
      ? `${listing.priceRub.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')} ${dict.common.rubSymbol}`
      : t('Free / Negotiable', 'Бесплатно / По договорённости');

  const handleBookingSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }

    setBookingSubmitting(true);
    try {
      await api.bookings.create({
        listingId: listing.id,
        preferredDate: preferredDate.trim() || 'Flexible',
        contactChannel,
        notes: notes.trim(),
      });
      setBookingSent(true);
      setNotes('');
      showToast({ title: dict.listing.requestSentTitle, variant: 'success' });
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : dict.common.errorGeneric,
        variant: 'error',
      });
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!comment.trim()) return;

    setReviewSubmitting(true);
    try {
      await api.reviews.create({
        listingId: listing.id,
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setRating(5);
      showToast({ title: dict.listing.reviewPosted, variant: 'success' });
      await loadReviews(listing.id);
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : dict.common.errorGeneric,
        variant: 'error',
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      subtitle={`${mpMeta ? t(mpMeta.name, mpMeta.nameRu) : listing.marketplace} · ${listing.subcategory}`}
      closeLabel={dict.actions.close}
    >
      {photos.length > 0 && (
        <div className="mosa-detail-gallery">
          <div className="mosa-detail-gallery__stage">
            <img
              src={photos[safePhotoIdx]}
              alt={`${title} (${safePhotoIdx + 1}/${photos.length})`}
              className="mosa-detail-gallery__hero-img"
            />
            <span className="mosa-detail-gallery__counter">
              <Camera size={12} />
              {safePhotoIdx + 1} / {photos.length}
            </span>
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  className="mosa-detail-gallery__nav mosa-detail-gallery__nav--prev"
                  aria-label={t('Previous photo', 'Предыдущее фото')}
                  onClick={() =>
                    setSelectedPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length)
                  }
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="mosa-detail-gallery__nav mosa-detail-gallery__nav--next"
                  aria-label={t('Next photo', 'Следующее фото')}
                  onClick={() =>
                    setSelectedPhotoIdx((prev) => (prev + 1) % photos.length)
                  }
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="mosa-detail-gallery__thumbs">
              {photos.map((photoSrc, idx) => (
                <button
                  key={`${photoSrc.slice(0, 32)}-${idx}`}
                  type="button"
                  className={`mosa-detail-gallery__thumb${idx === safePhotoIdx ? ' is-active' : ''}`}
                  onClick={() => setSelectedPhotoIdx(idx)}
                  aria-label={t(`Style photo ${idx + 1}`, `Фото ${idx + 1}`)}
                >
                  <img src={photoSrc} alt="" />
                  <span className="mosa-detail-gallery__thumb-badge">#{idx + 1}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        className="mosa-detail-banner"
        style={{
          backgroundColor: softTint,
          backgroundImage: `repeating-linear-gradient(135deg, transparent 0px, transparent 10px, ${stripeHex} 10px, ${stripeHex} 12px)`,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {listing.featured && (
              <Badge variant="yellow" size="md" icon={<Sparkles size={12} />}>
                {dict.listing.featured}
              </Badge>
            )}
            {listing.sellerVerified && (
              <Badge variant="green" size="md" icon={<ShieldCheck size={12} />}>
                {dict.listing.verifiedProvider}: {listing.sellerName}
              </Badge>
            )}
            {!listing.sellerVerified && (
              <Badge variant="default" size="md">
                {dict.listing.provider}: {listing.sellerName}
              </Badge>
            )}
            <CredibilityBadge
              score={listing.sellerCredibilityScore}
              label={t('Reliability', 'Надёжность')}
              size="md"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="tabular-nums" style={{ fontSize: 18, fontWeight: 800 }}>
              {formattedPrice}
              {listing.priceRub > 0 && listing.priceUnit && (
                <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                  {' '}
                  / {listing.priceUnit}
                </span>
              )}
            </span>
            <Button
              variant={isSaved ? 'primary' : 'secondary'}
              size="sm"
              leftIcon={<Heart size={13} fill={isSaved ? 'currentColor' : 'none'} />}
              onClick={() => void toggleSave(listing.id)}
            >
              {isSaved ? dict.actions.saved : dict.actions.save}
            </Button>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-primary)' }}>
          {description}
        </p>

        <div className="mosa-detail-chips">
          <Badge variant="outline" size="sm" icon={<MapPin size={11} />}>
            {listing.locationHub.toUpperCase()} · {listing.locationZone}
          </Badge>
          {listing.languages.length > 0 && (
            <Badge variant="outline" size="sm" icon={<Globe2 size={11} />}>
              {listing.languages.map((l) => l.toUpperCase()).join(', ')}
            </Badge>
          )}
          {communityChips.map((c) => (
            <Badge key={c.slug} variant="default" size="sm">
              {c.flag} {t(c.name, c.nameRu)}
            </Badge>
          ))}
          {intentionChips.map((intent) => (
            <Badge key={intent.slug} variant="default" size="sm">
              {intent.emoji} {t(intent.label, intent.labelRu)}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mosa-detail-grid">
        {/* Booking / Contact Form */}
        <div className="mosa-detail-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>
              {dict.listing.bookOrContact}
            </h3>
            <Badge variant="dark" size="sm">
              {dict.actions[listing.actionMode] ?? dict.actions.open}
            </Badge>
          </div>

          {bookingSent ? (
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-hairline)',
                backgroundColor: 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--status-green)', fontWeight: 700 }}>
                <CheckCircle2 size={18} />
                {dict.listing.requestSentTitle}
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                {dict.listing.requestSentBody}
              </p>
              <Button variant="secondary" size="sm" onClick={() => setBookingSent(false)}>
                {dict.listing.sendRequest}
              </Button>
            </div>
          ) : !user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                {dict.listing.signInToBook}
              </p>
              <Button variant="primary" size="md" onClick={() => openAuthModal('login')}>
                {dict.topbar.signIn}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Input
                label={dict.listing.preferredDate}
                placeholder={dict.listing.preferredDatePlaceholder}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                required
              />

              <Select
                label={dict.listing.contactChannel}
                value={contactChannel}
                onChange={(e) => setContactChannel(e.target.value)}
                options={[
                  { value: 'Telegram', label: 'Telegram' },
                  { value: 'WhatsApp', label: 'WhatsApp' },
                  { value: 'Phone / Call', label: t('Phone / Call', 'Телефон / Звонок') },
                  { value: 'Email', label: 'Email' },
                ]}
              />

              <Textarea
                label={dict.listing.notes}
                placeholder={dict.listing.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                required
              />

              <Button type="submit" variant="primary" size="md" fullWidth loading={bookingSubmitting}>
                {dict.listing.sendRequest}
              </Button>
            </form>
          )}
        </div>

        {/* Reviews List + Form */}
        <div className="mosa-detail-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MessageSquare size={15} />
              {dict.listing.reviews} ({reviews.length})
            </h3>
            {listing.ratingCount > 0 && (
              <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, fontSize: 13 }}>
                <Star size={13} fill="#eab308" color="#eab308" />
                {listing.ratingAvg.toFixed(1)}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
            {reviewsLoading ? (
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{dict.common.loading}</span>
            ) : reviews.length === 0 ? (
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{dict.listing.noReviewsYet}</span>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-hairline)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{rev.authorName}</span>
                    <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 600 }}>
                      <Star size={11} fill="#eab308" color="#eab308" />
                      {rev.rating}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          {user ? (
            <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border-hairline)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {dict.listing.writeReview}
                </span>
                <div className="mosa-star-row" role="radiogroup" aria-label={dict.listing.rating}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="mosa-star-btn"
                      onClick={() => setRating(value)}
                      aria-label={`${value} stars`}
                    >
                      <Star
                        size={15}
                        fill={value <= rating ? '#eab308' : 'none'}
                        color={value <= rating ? '#eab308' : 'var(--text-subtle)'}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <Textarea
                placeholder={dict.listing.commentPlaceholder}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                style={{ minHeight: 62 }}
                required
              />
              <Button type="submit" variant="secondary" size="sm" loading={reviewSubmitting}>
                {dict.listing.submitReview}
              </Button>
            </form>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => openAuthModal('login')}>
              {dict.listing.signInToReview}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
