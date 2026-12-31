import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Edit3,
  Eye,
  Inbox,
  LogIn,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  COMMUNITY_STOREFRONTS,
  CUSTOMER_INTENTIONS,
  LAUNCH_12_CATEGORIES,
  LOCATION_HUBS,
  MARKETPLACE_BY_SLUG,
  MARKETPLACES_META,
  MAX_LISTING_PHOTOS,
  type ActionMode,
  type BookingRequest,
  type BookingStatus,
  type CommunitySlug,
  type IntentionSlug,
  type ListingItem,
  type ListingStatus,
  type LocationHubSlug,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import {
  Badge,
  Button,
  Card,
  CredibilityBadge,
  EmptyState,
  Input,
  Select,
  Textarea,
  useToast,
} from '@ui/index.ts';
import { api, type CreateListingPayload } from '@services/api-client.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { ListingCard } from '@modules/listings/ListingCard.tsx';
import { ProductPhotoUploader } from './components/ProductPhotoUploader.tsx';
import './seller.css';

interface SellerDashboardPageProps {
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

const LANGUAGE_OPTIONS = [
  'English',
  'Russian',
  'French',
  'Arabic',
  'Hindi',
  'Chinese',
  'Spanish',
  'Portuguese',
];

const ACTION_MODES: ActionMode[] = [
  'book',
  'order',
  'buy',
  'rent',
  'custom',
  'hire',
  'attend',
  'connect',
];

const STATUS_BADGE: Record<ListingStatus, 'green' | 'yellow' | 'outline' | 'dark'> = {
  approved: 'green',
  pending: 'yellow',
  paused: 'outline',
  rejected: 'dark',
};

const BOOKING_BADGE: Record<BookingStatus, 'yellow' | 'green' | 'dark' | 'outline'> = {
  pending: 'yellow',
  accepted: 'green',
  completed: 'dark',
  cancelled: 'outline',
  no_show: 'outline',
  unfulfilled: 'outline',
};

interface SellerFormState {
  marketplace: MarketplaceSlug;
  categoryGroup: string;
  subcategory: string;
  title: string;
  titleRu: string;
  summary: string;
  summaryRu: string;
  description: string;
  descriptionRu: string;
  priceRub: string;
  priceUnit: string;
  actionMode: ActionMode;
  locationHub: LocationHubSlug;
  locationZone: string;
  languages: string[];
  communities: CommunitySlug[];
  intentions: IntentionSlug[];
  photos: string[];
  launchPriorityCategory: string;
}

function buildDefaultForm(): SellerFormState {
  const firstMkt = MARKETPLACES_META[0];
  const firstCol = firstMkt.columns[0];
  return {
    marketplace: firstMkt.slug,
    categoryGroup: firstCol.groupKey,
    subcategory: firstCol.items[0],
    title: '',
    titleRu: '',
    summary: '',
    summaryRu: '',
    description: '',
    descriptionRu: '',
    priceRub: '1500',
    priceUnit: 'session',
    actionMode: firstMkt.defaultActionMode,
    locationHub: 'rudn',
    locationZone: LOCATION_HUBS[0].zones[0],
    languages: ['English', 'Russian'],
    communities: ['pan-african'],
    intentions: [],
    photos: [],
    launchPriorityCategory: '',
  };
}

export const SellerDashboardPage: React.FC<SellerDashboardPageProps> = ({
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const { showToast } = useToast();
  const { user, openAuthModal, logout, refreshSession } = useAuth();

  const [tab, setTab] = useState<'listings' | 'bookings' | 'create'>('listings');
  const [myListings, setMyListings] = useState<ListingItem[]>([]);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listingSearch, setListingSearch] = useState('');
  const [listingFilter, setListingFilter] = useState<ListingStatus | 'all'>('all');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');
  const [form, setForm] = useState<SellerFormState>(buildDefaultForm);

  const isSellerOrAdmin = user?.role === 'seller' || user?.role === 'admin';

  const loadData = useCallback(async () => {
    if (!isSellerOrAdmin) return;
    setLoading(true);
    try {
      const [mine, incoming] = await Promise.all([
        api.seller.listMine(),
        api.seller.bookings(),
      ]);
      setMyListings(mine);
      setBookings(incoming);
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Failed to load seller data', 'Не удалось загрузить кабинет продавца'),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [isSellerOrAdmin, showToast, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const currentMktMeta = MARKETPLACE_BY_SLUG[form.marketplace];
  const currentColumn =
    currentMktMeta.columns.find((c) => c.groupKey === form.categoryGroup) ??
    currentMktMeta.columns[0];
  const currentHubMeta =
    LOCATION_HUBS.find((h) => h.slug === form.locationHub) ?? LOCATION_HUBS[0];

  const kpis = useMemo(() => {
    const approved = myListings.filter((l) => l.status === 'approved').length;
    const pending = myListings.filter((l) => l.status === 'pending').length;
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
    const withPhotos = myListings.filter((l) => (l.photos?.length ?? 0) > 0).length;
    return {
      approved,
      pending,
      totalBookings: bookings.length,
      pendingBookings,
      withPhotos,
    };
  }, [myListings, bookings]);

  const filteredMyListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return myListings.filter((item) => {
      if (listingFilter !== 'all' && item.status !== listingFilter) return false;
      if (!q) return true;
      return [item.title, item.titleRu, item.subcategory, item.locationZone]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [myListings, listingSearch, listingFilter]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'all') return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  const previewListing: ListingItem = useMemo(
    () => ({
      id: editingId ?? 'preview',
      slug: 'preview',
      sellerId: user?.id ?? 'preview',
      sellerName: user?.name ?? 'Your Studio',
      sellerVerified: Boolean(user?.verifiedSeller),
      sellerCredibilityScore: user?.credibilityScore ?? 100,
      marketplace: form.marketplace,
      categoryGroup: form.categoryGroup,
      subcategory: form.subcategory,
      title: form.title.trim() || t('Your Listing Title', 'Название вашего предложения'),
      titleRu: form.titleRu.trim() || form.title.trim() || 'Название вашего предложения',
      summary:
        form.summary.trim() ||
        t(
          'Add a crisp summary and upload up to 4 product or style photos to stand out.',
          'Добавьте краткое описание и загрузите до 4 фотографий работ или товаров.',
        ),
      summaryRu:
        form.summaryRu.trim() ||
        form.summary.trim() ||
        'Добавьте краткое описание и до 4 фотографий.',
      description: form.description.trim(),
      descriptionRu: form.descriptionRu.trim(),
      priceRub: Math.max(0, Math.round(Number(form.priceRub) || 0)),
      priceUnit: form.priceUnit.trim() || 'session',
      actionMode: form.actionMode,
      locationHub: form.locationHub,
      locationZone: form.locationZone.trim() || currentHubMeta.zones[0],
      languages: form.languages,
      communities: form.communities,
      intentions: form.intentions,
      tags: [],
      photos: form.photos,
      featured: false,
      launchPriorityCategory: form.launchPriorityCategory || null,
      status: 'approved',
      ratingAvg: 5.0,
      ratingCount: 1,
      createdAt: new Date().toISOString(),
    }),
    [editingId, user, form, currentHubMeta, t],
  );

  const handleMarketplaceChange = (nextSlug: MarketplaceSlug) => {
    const mkt = MARKETPLACE_BY_SLUG[nextSlug];
    const col = mkt.columns[0];
    setForm((prev) => ({
      ...prev,
      marketplace: nextSlug,
      categoryGroup: col.groupKey,
      subcategory: col.items[0],
      actionMode: editingId ? prev.actionMode : mkt.defaultActionMode,
    }));
  };

  const handleColumnChange = (groupKey: string) => {
    const col =
      currentMktMeta.columns.find((c) => c.groupKey === groupKey) ??
      currentMktMeta.columns[0];
    setForm((prev) => ({
      ...prev,
      categoryGroup: col.groupKey,
      subcategory: col.items[0],
    }));
  };

  const toggleArrayValue = <T extends string>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const startEdit = (item: ListingItem) => {
    setEditingId(item.id);
    setForm({
      marketplace: item.marketplace,
      categoryGroup: item.categoryGroup,
      subcategory: item.subcategory,
      title: item.title,
      titleRu: item.titleRu,
      summary: item.summary,
      summaryRu: item.summaryRu,
      description: item.description,
      descriptionRu: item.descriptionRu,
      priceRub: String(item.priceRub),
      priceUnit: item.priceUnit,
      actionMode: item.actionMode,
      locationHub: item.locationHub,
      locationZone: item.locationZone,
      languages: item.languages,
      communities: item.communities,
      intentions: item.intentions,
      photos: (item.photos ?? []).slice(0, MAX_LISTING_PHOTOS),
      launchPriorityCategory: item.launchPriorityCategory ?? '',
    });
    setTab('create');
  };

  const resetEditor = () => {
    setEditingId(null);
    setForm(buildDefaultForm());
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim() || !form.description.trim()) {
      showToast({
        title: t(
          'Please fill title, summary, and description',
          'Заполните название, краткое описание и подробности',
        ),
        variant: 'warning',
      });
      return;
    }

    const priceNum = Number(form.priceRub);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      showToast({
        title: t('Enter a valid price in RUB', 'Укажите корректную цену в рублях'),
        variant: 'warning',
      });
      return;
    }

    const payload: CreateListingPayload = {
      marketplace: form.marketplace,
      categoryGroup: form.categoryGroup,
      subcategory: form.subcategory,
      title: form.title.trim(),
      titleRu: form.titleRu.trim() || form.title.trim(),
      summary: form.summary.trim(),
      summaryRu: form.summaryRu.trim() || form.summary.trim(),
      description: form.description.trim(),
      descriptionRu: form.descriptionRu.trim() || form.description.trim(),
      priceRub: Math.round(priceNum),
      priceUnit: form.priceUnit.trim() || 'session',
      actionMode: form.actionMode,
      locationHub: form.locationHub,
      locationZone: form.locationZone.trim() || currentHubMeta.zones[0],
      languages: form.languages.length > 0 ? form.languages : ['English'],
      communities: form.communities,
      intentions: form.intentions,
      photos: form.photos.slice(0, MAX_LISTING_PHOTOS),
      launchPriorityCategory: form.launchPriorityCategory || null,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await api.seller.updateListing(editingId, payload);
        setMyListings((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item)),
        );
        showToast({
          title: t('Listing updated', 'Объявление обновлено'),
          variant: 'success',
        });
      } else {
        const created = await api.seller.createListing(payload);
        setMyListings((prev) => [created, ...prev]);
        showToast({
          title: t(
            'Listing submitted with photos for moderation',
            'Объявление с фото отправлено на модерацию',
          ),
          variant: 'success',
        });
      }
      resetEditor();
      setTab('listings');
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not save listing', 'Ошибка сохранения объявления'),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePause = async (item: ListingItem) => {
    const nextStatus = item.status === 'paused' ? 'pending' : 'paused';
    try {
      const updated = await api.seller.updateListing(item.id, {
        status: nextStatus,
      });
      setMyListings((prev) =>
        prev.map((l) => (l.id === item.id ? updated : l)),
      );
      showToast({
        title:
          nextStatus === 'paused'
            ? t('Listing paused', 'Объявление скрыто')
            : t('Listing resubmitted for review', 'Объявление отправлено на проверку'),
        variant: 'info',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Update failed', 'Ошибка обновления'),
        variant: 'error',
      });
    }
  };

  const handleDeleteListing = async (id: string) => {
    try {
      await api.seller.deleteListing(id);
      setMyListings((prev) => prev.filter((l) => l.id !== id));
      showToast({
        title: t('Listing deleted', 'Объявление удалено'),
        variant: 'info',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not delete listing', 'Не удалось удалить'),
        variant: 'error',
      });
    }
  };

  const handleBookingAction = async (id: string, status: BookingStatus) => {
    try {
      const updated = await api.bookings.updateStatus(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      void refreshSession();
      showToast({
        title: t(`Booking marked ${status}`, `Статус заявки: ${status}`),
        variant: status === 'cancelled' || status === 'no_show' ? 'info' : 'success',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not update booking', 'Ошибка обновления заявки'),
        variant: 'error',
      });
    }
  };

  if (!user) {
    return (
      <div className="mosa-seller-page">
        <Card padding="lg">
          <EmptyState
            icon={<Store size={24} />}
            title={t('Sign in to access Seller Studio', 'Войдите в Кабинет исполнителя')}
            description={t(
              'Publish your skills, home-cooked food, salon services, or dorm items across RUDN & Moscow with up to 4 style photos.',
              'Размещайте услуги, еду, товары или объявления рядом с РУДН с галереей до 4 фото.',
            )}
            action={
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                <Button variant="primary" onClick={() => openAuthModal('login')}>
                  <LogIn size={16} />
                  {t('Sign in', 'Войти')}
                </Button>
                <Button variant="secondary" onClick={() => openAuthModal('register')}>
                  {t('Register as Seller', 'Регистрация продавца')}
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  if (!isSellerOrAdmin) {
    return (
      <div className="mosa-seller-page">
        <Card padding="lg">
          <EmptyState
            icon={<Store size={24} />}
            title={t('Seller account required', 'Требуется аккаунт продавца')}
            description={t(
              `You are signed in as ${user.email} (customer). Register a Seller account to publish listings and upload product photos.`,
              `Вы вошли как покупатель (${user.email}). Зарегистрируйте аккаунт продавца, чтобы публиковать объявления с фото.`,
            )}
            action={
              <Button
                variant="primary"
                onClick={async () => {
                  await logout();
                  openAuthModal('register');
                }}
              >
                {t('Switch & register as Seller', 'Переключиться на регистрацию продавца')}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mosa-seller-page">
      <section className="mosa-seller-hero">
        <div className="mosa-seller-hero__main">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <Badge variant="yellow">
              <Store size={12} />
              {t('Seller Studio', 'Кабинет исполнителя')}
            </Badge>
            {user.verifiedSeller && (
              <Badge variant="green">{t('Verified Provider', 'Проверенный продавец')}</Badge>
            )}
            <CredibilityBadge
              score={user.credibilityScore}
              label={t('Seller Score', 'Рейтинг')}
              size="md"
            />
          </div>
          <h1 className="mosa-seller-title">
            {t(`Welcome back, ${user.name}`, `С возвращением, ${user.name}`)}
          </h1>
          <p className="mosa-seller-subtitle">
            {t(
              'Manage listings, showcase up to 4 product/style photos per offer, and respond quickly to campus orders.',
              'Управляйте объявлениями, загружайте до 4 фотографий работ и отвечайте на заявки студентов.',
            )}
          </p>

          <div className="mosa-seller-reliability-meter">
            <div className="mosa-seller-reliability-meter__head">
              <span>{t('Reliability Standing', 'Индекс надёжности')}</span>
              <strong>{user.credibilityScore} / 100</strong>
            </div>
            <div className="mosa-seller-reliability-track">
              <div
                className="mosa-seller-reliability-fill"
                style={{ width: `${Math.max(4, Math.min(100, user.credibilityScore))}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mosa-seller-hero__actions">
          <Button
            variant="primary"
            onClick={() => {
              resetEditor();
              setTab('create');
            }}
          >
            <Plus size={16} />
            {t('New Listing & Photos', 'Новое объявление + фото')}
          </Button>
        </div>
      </section>

      <div className="mosa-seller-kpis">
        <div className="mosa-seller-kpi">
          <span className="mosa-seller-kpi-label">{t('Approved Live', 'Активные')}</span>
          <span className="mosa-seller-kpi-value">{kpis.approved}</span>
          <span className="mosa-seller-kpi-note">{t('Visible in catalog', 'В каталоге')}</span>
        </div>
        <div className="mosa-seller-kpi">
          <span className="mosa-seller-kpi-label">{t('Pending Review', 'На проверке')}</span>
          <span className="mosa-seller-kpi-value">{kpis.pending}</span>
          <span className="mosa-seller-kpi-note">{t('Awaiting admin OK', 'Ожидают модерации')}</span>
        </div>
        <div className="mosa-seller-kpi">
          <span className="mosa-seller-kpi-label">{t('Needs Response', 'Ждут ответа')}</span>
          <span className="mosa-seller-kpi-value">{kpis.pendingBookings}</span>
          <span className="mosa-seller-kpi-note">
            {kpis.totalBookings} {t('total inquiries', 'всего заявок')}
          </span>
        </div>
        <div className="mosa-seller-kpi">
          <span className="mosa-seller-kpi-label">{t('With Style Photos', 'С галереей фото')}</span>
          <span className="mosa-seller-kpi-value">{kpis.withPhotos}</span>
          <span className="mosa-seller-kpi-note">{t('Max 4 photos each', 'До 4 фото в каждом')}</span>
        </div>
      </div>

      <div className="mosa-seller-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'listings'}
          className={`mosa-seller-tab${tab === 'listings' ? ' is-active' : ''}`}
          onClick={() => setTab('listings')}
        >
          {t('My Listings', 'Мои объявления')} ({myListings.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          className={`mosa-seller-tab${tab === 'bookings' ? ' is-active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          <Inbox size={15} />
          {t('Customer Bookings', 'Входящие заявки')} ({bookings.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'create'}
          className={`mosa-seller-tab${tab === 'create' ? ' is-active' : ''}`}
          onClick={() => setTab('create')}
        >
          <Camera size={15} />
          {editingId
            ? t('Edit Listing & Photos', 'Редактировать + фото')
            : t('Create & Upload Photos', 'Создать + загрузить фото')}
        </button>
      </div>

      {tab === 'create' && (
        <div className="mosa-seller-studio-split">
          <form className="mosa-seller-form-card" onSubmit={handleSubmitListing}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                {editingId
                  ? t('Edit Listing & Photo Gallery', 'Редактирование объявления и фото')
                  : t('Publish New Listing', 'Публикация нового объявления')}
              </h2>
              {editingId && (
                <Button variant="ghost" size="sm" onClick={resetEditor}>
                  {t('Cancel edit', 'Отменить редактирование')}
                </Button>
              )}
            </div>

            <ProductPhotoUploader
              photos={form.photos}
              onChange={(nextPhotos) => setForm((p) => ({ ...p, photos: nextPhotos }))}
            />

            <div className="mosa-seller-form-grid-3">
              <Select
                label={t('Marketplace', 'Маркетплейс')}
                value={form.marketplace}
                onChange={(e) =>
                  handleMarketplaceChange(e.target.value as MarketplaceSlug)
                }
                options={MARKETPLACES_META.map((m) => ({
                  value: m.slug,
                  label: lang === 'ru' ? m.nameRu : m.name,
                }))}
              />

              <Select
                label={t('Category Group', 'Группа категорий')}
                value={form.categoryGroup}
                onChange={(e) => handleColumnChange(e.target.value)}
                options={currentMktMeta.columns.map((c) => ({
                  value: c.groupKey,
                  label: lang === 'ru' ? c.labelRu : c.label,
                }))}
              />

              <Select
                label={t('Subcategory', 'Подкатегория')}
                value={form.subcategory}
                onChange={(e) =>
                  setForm((p) => ({ ...p, subcategory: e.target.value }))
                }
                options={currentColumn.items.map((item) => ({
                  value: item,
                  label: item,
                }))}
              />
            </div>

            <div className="mosa-seller-form-grid">
              <Input
                label={t('Title (EN) *', 'Название (EN) *')}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Knotless Box Braids near RUDN"
                required
              />
              <Input
                label={t('Title (RU)', 'Название (RU)')}
                value={form.titleRu}
                onChange={(e) => setForm((p) => ({ ...p, titleRu: e.target.value }))}
                placeholder="напр. Брейды без узлов у РУДН"
              />
            </div>

            <div className="mosa-seller-form-grid">
              <Input
                label={t('Short Summary (EN) *', 'Кратко (EN) *')}
                value={form.summary}
                onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Fast, gentle braiding in 3 hours — dorm visits available"
                required
              />
              <Input
                label={t('Short Summary (RU)', 'Кратко (RU)')}
                value={form.summaryRu}
                onChange={(e) => setForm((p) => ({ ...p, summaryRu: e.target.value }))}
                placeholder="Аккуратное плетение за 3 часа с выездом в общежитие"
              />
            </div>

            <div className="mosa-seller-form-grid">
              <Textarea
                label={t('Full Description (EN) *', 'Подробное описание (EN) *')}
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                required
              />
              <Textarea
                label={t('Full Description (RU)', 'Подробное описание (RU)')}
                rows={3}
                value={form.descriptionRu}
                onChange={(e) =>
                  setForm((p) => ({ ...p, descriptionRu: e.target.value }))
                }
              />
            </div>

            <div className="mosa-seller-form-grid-3">
              <Input
                label={t('Price (RUB) *', 'Цена (₽) *')}
                type="number"
                min={0}
                value={form.priceRub}
                onChange={(e) => setForm((p) => ({ ...p, priceRub: e.target.value }))}
                required
              />
              <Input
                label={t('Price Unit', 'За единицу')}
                value={form.priceUnit}
                onChange={(e) => setForm((p) => ({ ...p, priceUnit: e.target.value }))}
                placeholder="session / plate / hour / item"
              />
              <Select
                label={t('Action Mode', 'Действие')}
                value={form.actionMode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, actionMode: e.target.value as ActionMode }))
                }
                options={ACTION_MODES.map((m) => ({ value: m, label: m }))}
              />
            </div>

            <div className="mosa-seller-form-grid-3">
              <Select
                label={t('Location Hub', 'Основная локация')}
                value={form.locationHub}
                onChange={(e) => {
                  const hubSlug = e.target.value as LocationHubSlug;
                  const hub =
                    LOCATION_HUBS.find((h) => h.slug === hubSlug) ?? LOCATION_HUBS[0];
                  setForm((p) => ({
                    ...p,
                    locationHub: hubSlug,
                    locationZone: hub.zones[0],
                  }));
                }}
                options={LOCATION_HUBS.map((h) => ({
                  value: h.slug,
                  label: lang === 'ru' ? h.nameRu : h.name,
                }))}
              />
              <Input
                label={t('Campus Zone / Metro', 'Район / Метро')}
                value={form.locationZone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, locationZone: e.target.value }))
                }
                placeholder={currentHubMeta.zones.join(' / ')}
              />
              <Select
                label={t('RUDN Launch 12 Category (optional)', 'Приоритет запуска 12 (опц.)')}
                value={form.launchPriorityCategory}
                onChange={(e) =>
                  setForm((p) => ({ ...p, launchPriorityCategory: e.target.value }))
                }
                options={[
                  { value: '', label: t('None / Standard listing', 'Нет / Обычное объявление') },
                  ...LAUNCH_12_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: `#${c.priority} ${lang === 'ru' ? c.nameRu : c.name}`,
                  })),
                ]}
              />
            </div>

            <div className="mosa-seller-chip-group">
              <span className="mosa-seller-chip-label">{t('Languages Spoken', 'Языки общения')}</span>
              <div className="mosa-seller-chips">
                {LANGUAGE_OPTIONS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={`mosa-seller-chip${form.languages.includes(l) ? ' is-selected' : ''}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        languages: toggleArrayValue(p.languages, l),
                      }))
                    }
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="mosa-seller-chip-group">
              <span className="mosa-seller-chip-label">{t('Cultural Communities Served', 'Сообщества')}</span>
              <div className="mosa-seller-chips">
                {COMMUNITY_STOREFRONTS.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    className={`mosa-seller-chip${form.communities.includes(c.slug) ? ' is-selected' : ''}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        communities: toggleArrayValue(p.communities, c.slug),
                      }))
                    }
                  >
                    {c.flag} {lang === 'ru' ? c.nameRu : c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mosa-seller-chip-group">
              <span className="mosa-seller-chip-label">{t('Matching Customer Intentions', 'Сценарии использования')}</span>
              <div className="mosa-seller-chips">
                {CUSTOMER_INTENTIONS.map((intent) => (
                  <button
                    key={intent.slug}
                    type="button"
                    className={`mosa-seller-chip${form.intentions.includes(intent.slug) ? ' is-selected' : ''}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        intentions: toggleArrayValue(p.intentions, intent.slug),
                      }))
                    }
                  >
                    {intent.emoji} {lang === 'ru' ? intent.labelRu : intent.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  resetEditor();
                  setTab('listings');
                }}
              >
                {t('Cancel', 'Отмена')}
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                {editingId
                  ? t('Save Changes', 'Сохранить изменения')
                  : t('Publish Listing', 'Опубликовать объявление')}
              </Button>
            </div>
          </form>

          <aside className="mosa-seller-preview-pane">
            <div className="mosa-seller-preview-card">
              <div className="mosa-seller-preview-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.84rem' }}>
                  <Sparkles size={14} />
                  {t('Live Card Preview', 'Превью карточки')}
                </span>
                <Badge variant="outline" size="sm">
                  {form.photos.length}/{MAX_LISTING_PHOTOS} {t('photos', 'фото')}
                </Badge>
              </div>
              <ListingCard
                listing={previewListing}
                onOpen={() => {}}
                saved={false}
                onToggleSave={async () => false}
              />
              <p className="mosa-seller-preview-tip">
                {t(
                  'Tip: Cards with 2-4 crisp photos receive higher trust and faster bookings across RUDN & Moscow.',
                  'Совет: карточки с 2–4 чёткими фото получают больше доверия и быстрых заявок.',
                )}
              </p>
            </div>
          </aside>
        </div>
      )}

      {tab === 'listings' && (
        <section className="mosa-seller-list">
          <div className="mosa-seller-toolbar">
            <div style={{ flex: '1 1 240px', maxWidth: 340 }}>
              <Input
                value={listingSearch}
                onChange={(e) => setListingSearch(e.target.value)}
                leftIcon={<Search size={14} />}
                placeholder={t('Filter your listings...', 'Поиск по вашим объявлениям...')}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['all', 'approved', 'pending', 'paused'] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={listingFilter === st ? 'primary' : 'secondary'}
                  onClick={() => setListingFilter(st)}
                >
                  {st}
                </Button>
              ))}
            </div>
          </div>

          {loading ? (
            <Card padding="lg">{t('Loading your listings...', 'Загрузка ваших объявлений...')}</Card>
          ) : filteredMyListings.length > 0 ? (
            filteredMyListings.map((item) => {
              const mkt = MARKETPLACE_BY_SLUG[item.marketplace];
              const itemPhotos = item.photos ?? [];
              return (
                <article key={item.id} className="mosa-seller-row">
                  <div className="mosa-seller-row-thumb-col">
                    {itemPhotos.length > 0 ? (
                      <button
                        type="button"
                        className="mosa-seller-row-thumb-btn"
                        onClick={() => onOpenListing(item)}
                        aria-label={t('Preview gallery', 'Открыть галерею')}
                      >
                        <img src={itemPhotos[0]} alt={item.title} />
                        <span className="mosa-seller-row-photo-pill">
                          <Camera size={10} />
                          {itemPhotos.length}/{MAX_LISTING_PHOTOS}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="mosa-seller-row-thumb-empty"
                        onClick={() => startEdit(item)}
                      >
                        <Camera size={16} />
                        <span>{t('+Photos', '+Фото')}</span>
                      </button>
                    )}
                  </div>

                  <div style={{ flex: '1 1 300px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                      <Badge variant={STATUS_BADGE[item.status]}>{item.status}</Badge>
                      <Badge variant="outline">
                        {lang === 'ru' ? mkt.shortNameRu : mkt.shortName} · {item.subcategory}
                      </Badge>
                      <Badge variant="yellow">
                        {item.priceRub.toLocaleString()} ₽ / {item.priceUnit}
                      </Badge>
                    </div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1.04rem', fontWeight: 700 }}>
                      {lang === 'ru' && item.titleRu ? item.titleRu : item.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {lang === 'ru' && item.summaryRu ? item.summaryRu : item.summary}
                    </p>
                  </div>

                  <div className="mosa-seller-row-actions">
                    <Button variant="ghost" size="sm" onClick={() => onOpenListing(item)}>
                      <Eye size={14} />
                      {t('View', 'Просмотр')}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => startEdit(item)}>
                      <Edit3 size={14} />
                      {t('Edit', 'Изменить')}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleTogglePause(item)}
                    >
                      {item.status === 'paused' ? (
                        <>
                          <PlayCircle size={14} />
                          {t('Resume', 'Возобновить')}
                        </>
                      ) : (
                        <>
                          <PauseCircle size={14} />
                          {t('Pause', 'Пауза')}
                        </>
                      )}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleDeleteListing(item.id)}
                    >
                      <Trash2 size={14} />
                      {t('Delete', 'Удалить')}
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <EmptyState
              title={t('No listings match this filter', 'Объявлений пока нет')}
              description={t(
                'Create a listing with up to 4 photos to appear across MOSA marketplaces and community storefronts.',
                'Создайте объявление и добавьте до 4 фото, чтобы выделиться в каталоге.',
              )}
              action={
                <Button variant="primary" onClick={() => setTab('create')}>
                  <Plus size={15} />
                  {t('Create listing', 'Создать объявление')}
                </Button>
              }
            />
          )}
        </section>
      )}

      {tab === 'bookings' && (
        <section className="mosa-seller-list">
          <div className="mosa-seller-toolbar">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['all', 'pending', 'accepted', 'completed'] as const).map((bf) => (
                <Button
                  key={bf}
                  size="sm"
                  variant={bookingFilter === bf ? 'primary' : 'secondary'}
                  onClick={() => setBookingFilter(bf)}
                >
                  {bf}
                </Button>
              ))}
            </div>
          </div>

          {filteredBookings.length > 0 ? (
            filteredBookings.map((b) => (
              <article key={b.id} className="mosa-seller-row">
                <div style={{ flex: '1 1 360px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Badge variant={BOOKING_BADGE[b.status]}>{b.status}</Badge>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{b.customerName}</span>
                    <CredibilityBadge
                      score={b.customerCredibilityScore}
                      label={t('Buyer', 'Покупатель')}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      · {b.preferredDate} · {b.contactChannel}
                    </span>
                  </div>
                  <strong style={{ display: 'block', marginBottom: 4 }}>{b.listingTitle}</strong>
                  {b.notes && (
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      {b.notes}
                    </p>
                  )}
                </div>

                <div className="mosa-seller-row-actions">
                  {b.status === 'pending' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleBookingAction(b.id, 'accepted')}
                    >
                      <CheckCircle2 size={14} />
                      {t('Accept', 'Принять')}
                    </Button>
                  )}
                  {b.status === 'accepted' && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleBookingAction(b.id, 'completed')}
                      >
                        <CheckCircle2 size={14} />
                        {t('Complete (+2)', 'Завершить (+2)')}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleBookingAction(b.id, 'no_show')}
                      >
                        {t('Buyer No-Show (-12)', 'Неявка (-12)')}
                      </Button>
                    </>
                  )}
                  {(b.status === 'pending' || b.status === 'accepted') && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleBookingAction(b.id, 'cancelled')}
                    >
                      <XCircle size={14} />
                      {t('Cancel (-8)', 'Отменить (-8)')}
                    </Button>
                  )}
                </div>
              </article>
            ))
          ) : (
            <EmptyState
              title={t('No customer bookings in this view', 'Заявок в этом фильтре нет')}
              description={t(
                'Once approved listings go live, incoming bookings from students will appear right here.',
                'Когда ваши объявления будут одобрены, новые заявки клиентов появятся здесь.',
              )}
            />
          )}
        </section>
      )}
    </div>
  );
};
