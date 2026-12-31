import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, CalendarCheck, LogIn, RefreshCw, XCircle } from 'lucide-react';
import {
  MARKETPLACE_BY_SLUG,
  type BookingRequest,
  type BookingStatus,
  type ListingItem,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, Card, CredibilityBadge, EmptyState, useToast } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import './saved.css';

interface SavedAndBookingsPageProps {
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

const BOOKING_STATUS_BADGE: Record<BookingStatus, 'yellow' | 'green' | 'dark' | 'outline'> = {
  pending: 'yellow',
  accepted: 'green',
  completed: 'dark',
  cancelled: 'outline',
  no_show: 'outline',
  unfulfilled: 'outline',
};

export const SavedAndBookingsPage: React.FC<SavedAndBookingsPageProps> = ({
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const { showToast } = useToast();
  const { user, savedListings, openAuthModal, refreshSession } = useAuth();
  const [activeTab, setActiveTab] = useState<'saved' | 'bookings'>('saved');
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    setLoadingBookings(true);
    try {
      const list = await api.bookings.listMine();
      setBookings(list);
    } catch {
      setBookings([]);
    } finally {
      setLoadingBookings(false);
    }
  }, [user]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleUpdateBooking = async (
    bookingId: string,
    status: 'cancelled' | 'unfulfilled',
  ) => {
    setBusyBookingId(bookingId);
    try {
      const updated = await api.bookings.updateStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item)),
      );
      await Promise.all([loadBookings(), refreshSession()]);
      showToast({
        title:
          status === 'cancelled'
            ? t('Booking cancelled (credibility score updated)', 'Бронирование отменено (рейтинг надёжности обновлён)')
            : t('Non-delivery reported', 'Жалоба на невыполнение отправлена'),
        variant: 'info',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not update booking', 'Не удалось обновить бронирование'),
        variant: 'error',
      });
    } finally {
      setBusyBookingId(null);
    }
  };

  if (!user) {
    return (
      <div className="mosa-saved-page">
        <Card padding="lg">
          <EmptyState
            icon={<Bookmark size={24} />}
            title={t('Sign in to view your saved list & bookings', 'Войдите, чтобы увидеть сохранённое и заявки')}
            description={t(
              'Save providers across all 6 marketplaces, send booking requests, and track statuses from your campus account.',
              'Сохраняйте мастеров и товары, отправляйте заявки на бронирование и отслеживайте статусы в личном кабинете.',
            )}
            action={
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                <Button variant="primary" onClick={() => openAuthModal('login')}>
                  <LogIn size={16} />
                  {t('Sign in', 'Войти')}
                </Button>
                <Button variant="secondary" onClick={() => openAuthModal('register')}>
                  {t('Create account', 'Создать аккаунт')}
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mosa-saved-page">
      <section className="mosa-saved-hero">
        <div>
          <h1 className="mosa-saved-title">
            {t('My List & Bookings', 'Моё сохранённое и заявки')}
          </h1>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}>
            {t(
              `Signed in as ${user.name} (${user.campusZone})`,
              `Вы вошли как ${user.name} (${user.campusZone})`,
            )}
          </p>
        </div>

        <div className="mosa-saved-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'saved'}
            className={`mosa-saved-tab${activeTab === 'saved' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('saved')}
          >
            <Bookmark size={15} />
            {t('My Saved List', 'Сохранённое')} ({savedListings.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            className={`mosa-saved-tab${activeTab === 'bookings' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            <CalendarCheck size={15} />
            {t('My Bookings & Inquiries', 'Мои заявки')} ({bookings.length})
          </button>
        </div>
      </section>

      {activeTab === 'saved' ? (
        savedListings.length > 0 ? (
          <div className="mosa-saved-grid">
            {savedListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onOpen={onOpenListing}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('Your saved list is empty', 'В сохранённом пока пусто')}
            description={t(
              'Bookmark services, foods, shops, and events while browsing so you can compare and book later.',
              'Добавляйте услуги, блюда, товары и события в закладки, чтобы вернуться к ним позже.',
            )}
            action={
              <Button variant="primary" onClick={() => navigate('/')}>
                {t('Explore marketplaces', 'Перейти к маркетплейсам')}
              </Button>
            }
          />
        )
      ) : (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <CredibilityBadge score={user.credibilityScore} label={t('Profile Score', 'Ваш рейтинг')} size="md" />
              <Button variant="ghost" size="sm" onClick={() => navigate('/profile')}>
                {t('View Credibility History & Profile →', 'История рейтинга и Профиль →')}
              </Button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div className="mosa-saved-status-filter">
              {(['all', 'pending', 'accepted', 'completed', 'cancelled', 'no_show', 'unfulfilled'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    className={`mosa-saved-filter-pill${statusFilter === st ? ' is-active' : ''}`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st === 'all' ? t('All statuses', 'Все статусы') : st}
                  </button>
                ),
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              loading={loadingBookings}
              onClick={() => void loadBookings()}
            >
              <RefreshCw size={14} />
              {t('Refresh', 'Обновить')}
            </Button>
          </div>

          {filteredBookings.length > 0 ? (
            <div className="mosa-saved-bookings-list">
              {filteredBookings.map((booking) => {
                const mktMeta = MARKETPLACE_BY_SLUG[booking.marketplace];
                const canCancel =
                  booking.status === 'pending' || booking.status === 'accepted';
                return (
                  <article key={booking.id} className="mosa-saved-booking-card">
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                        <Badge variant={BOOKING_STATUS_BADGE[booking.status]}>
                          {booking.status}
                        </Badge>
                        <Badge variant="outline">
                          {lang === 'ru' ? mktMeta.shortNameRu : mktMeta.shortName}
                        </Badge>
                        <CredibilityBadge
                          score={booking.sellerCredibilityScore}
                          label={booking.sellerName}
                        />
                      </div>

                      <h3 style={{ margin: '8px 0 4px', fontSize: '1.05rem', fontWeight: 700 }}>
                        <button
                          type="button"
                          onClick={async () => {
                            const match = savedListings.find((l) => l.id === booking.listingId);
                            if (match) {
                              onOpenListing(match);
                              return;
                            }
                            try {
                              const fetched = await api.listings.get(booking.listingId);
                              onOpenListing(fetched);
                            } catch {
                              // Ignore if listing unavailable
                            }
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            color: 'var(--text-primary)',
                            textDecoration: 'underline',
                            textUnderlineOffset: 3,
                          }}
                        >
                          {booking.listingTitle}
                        </button>
                      </h3>

                      {booking.notes && (
                        <p style={{ margin: '4px 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                          {booking.notes}
                        </p>
                      )}

                      <div className="mosa-saved-booking-meta">
                        <span>
                          {t('Preferred date:', 'Дата:')} <strong>{booking.preferredDate}</strong>
                        </span>
                        <span>
                          {t('Contact:', 'Контакт:')} <strong>{booking.contactChannel}</strong>
                        </span>
                        <span>
                          {t('Created:', 'Создано:')}{' '}
                          {new Date(booking.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {canCancel && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={busyBookingId === booking.id}
                          onClick={() => void handleUpdateBooking(booking.id, 'cancelled')}
                        >
                          <XCircle size={14} />
                          {booking.status === 'accepted'
                            ? t('Cancel (-10 score)', 'Отменить (-10)')
                            : t('Cancel (-5 score)', 'Отменить (-5)')}
                        </Button>
                        {booking.status === 'accepted' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={busyBookingId === booking.id}
                            onClick={() => void handleUpdateBooking(booking.id, 'unfulfilled')}
                          >
                            {t("Seller didn't deliver (-15)", 'Не выполнено (-15 продавцу)')}
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title={t('No bookings yet', 'Заявок пока нет')}
              description={t(
                'Open any listing and click Book / Order / Hire to send a direct request to the provider.',
                'Откройте любое предложение и отправьте заявку исполнителю.',
              )}
              action={
                <Button variant="primary" onClick={() => navigate('/beauty')}>
                  {t('Browse providers', 'Найти исполнителя')}
                </Button>
              }
            />
          )}
        </section>
      )}
    </div>
  );
};
