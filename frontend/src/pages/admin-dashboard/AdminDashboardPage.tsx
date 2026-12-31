import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import {
  LAUNCH_12_CATEGORIES,
  MARKETPLACE_BY_SLUG,
  MARKETPLACES_META,
  TOTAL_LAUNCH_PROVIDER_TARGET,
  type AdInquiry,
  type AdSlot,
  type AdSlotStatus,
  type ListingItem,
  type ListingStatus,
  type MarketplaceSlug,
} from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  useToast,
} from '@ui/index.ts';
import {
  api,
  type AdminOverviewResponse,
  type AuditLogEntry,
} from '@services/api-client.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import './admin.css';

interface AdminDashboardPageProps {
  navigate: (path: string) => void;
  onOpenListing: (listing: ListingItem) => void;
}

type AdminTab = 'overview' | 'moderation' | 'ads' | 'audit';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  navigate,
  onOpenListing,
}) => {
  const { lang, t } = useI18n();
  const { showToast } = useToast();
  const { user, openAuthModal } = useAuth();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<ListingStatus | 'all'>('pending');
  const [inquiries, setInquiries] = useState<AdInquiry[]>([]);
  const [adSlots, setAdSlots] = useState<AdSlot[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [editingSlot, setEditingSlot] = useState<AdSlot | null>(null);
  const [slotForm, setSlotForm] = useState({
    status: 'open' as AdSlotStatus,
    advertiserName: '',
    tagline: '',
    taglineRu: '',
    badgeText: '',
    ctaUrl: '',
    iconEmoji: '',
    accentHex: '#141413',
    marketplaceScope: 'all' as MarketplaceSlug | 'all',
    priceWeeklyRub: '3500',
  });

  const isAdmin = user?.role === 'admin';

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, allListings, inq, slots, logs] = await Promise.all([
        api.admin.overview(),
        api.admin.listings(),
        api.admin.adInquiries(),
        api.ads.listSlots(),
        api.admin.auditLogs(),
      ]);
      setOverview(ov);
      setListings(allListings);
      setInquiries(inq);
      setAdSlots(slots);
      setAuditLogs(logs);
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Failed to load admin console', 'Ошибка загрузки консоли администратора'),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const launchProgress = useMemo(() => {
    const approved = listings.filter((l) => l.status === 'approved');
    const map = new Map<string, number>();
    for (const c of LAUNCH_12_CATEGORIES) map.set(c.id, 0);
    for (const item of approved) {
      if (item.launchPriorityCategory && map.has(item.launchPriorityCategory)) {
        map.set(
          item.launchPriorityCategory,
          (map.get(item.launchPriorityCategory) ?? 0) + 1,
        );
      }
    }
    const total = Array.from(map.values()).reduce((sum, n) => sum + n, 0);
    return { map, total };
  }, [listings]);

  const filteredModeration = useMemo(() => {
    if (statusFilter === 'all') return listings;
    return listings.filter((l) => l.status === statusFilter);
  }, [listings, statusFilter]);

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((entry) =>
      [
        entry.action,
        entry.actorEmail ?? '',
        entry.actorRole,
        entry.targetType,
        entry.targetId,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [auditLogs, auditSearch]);

  const handleModerate = async (
    id: string,
    status: ListingStatus,
    featured?: boolean,
  ) => {
    try {
      const updated = await api.admin.moderateListing(id, { status, featured });
      setListings((prev) => prev.map((l) => (l.id === id ? updated : l)));
      showToast({
        title: t(`Listing updated (${status})`, `Статус обновлён: ${status}`),
        variant: status === 'approved' ? 'success' : 'info',
      });
      void api.admin.overview().then(setOverview).catch(() => {});
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Moderation action failed', 'Ошибка модерации'),
        variant: 'error',
      });
    }
  };

  const handleInquiryStatus = async (
    id: string,
    status: 'approved' | 'rejected',
  ) => {
    try {
      const updated = await api.admin.updateAdInquiry(id, status);
      setInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
      showToast({
        title: t(`Inquiry ${status}`, `Заявка ${status}`),
        variant: status === 'approved' ? 'success' : 'info',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not update inquiry', 'Не удалось обновить заявку'),
        variant: 'error',
      });
    }
  };

  const openSlotEditor = (slot: AdSlot) => {
    setEditingSlot(slot);
    setSlotForm({
      status: slot.status,
      advertiserName: slot.advertiserName ?? '',
      tagline: slot.tagline ?? '',
      taglineRu: slot.taglineRu ?? '',
      badgeText: slot.badgeText ?? '',
      ctaUrl: slot.ctaUrl ?? '',
      iconEmoji: slot.iconEmoji ?? '✨',
      accentHex: slot.accentHex ?? '#141413',
      marketplaceScope: slot.marketplaceScope,
      priceWeeklyRub: String(slot.priceWeeklyRub),
    });
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;
    try {
      const updated = await api.admin.updateAdSlot(editingSlot.slotKey, {
        status: slotForm.status,
        advertiserName: slotForm.advertiserName.trim() || null,
        tagline: slotForm.tagline.trim() || null,
        taglineRu: slotForm.taglineRu.trim() || null,
        badgeText: slotForm.badgeText.trim() || null,
        ctaUrl: slotForm.ctaUrl.trim() || null,
        iconEmoji: slotForm.iconEmoji.trim() || null,
        accentHex: slotForm.accentHex.trim() || null,
        marketplaceScope: slotForm.marketplaceScope,
        priceWeeklyRub: Number(slotForm.priceWeeklyRub) || editingSlot.priceWeeklyRub,
      });
      setAdSlots((prev) =>
        prev.map((s) => (s.slotKey === updated.slotKey ? updated : s)),
      );
      setEditingSlot(null);
      showToast({
        title: t('Ad slot updated', 'Рекламный слот обновлён'),
        variant: 'success',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Failed to update ad slot', 'Ошибка обновления слота'),
        variant: 'error',
      });
    }
  };

  if (!user) {
    return (
      <div className="mosa-admin-page">
        <Card padding="lg">
          <EmptyState
            icon={<ShieldCheck size={24} />}
            title={t('Admin authentication required', 'Требуется авторизация администратора')}
            description={t(
              'Sign in with an administrator account to access listing moderation, sponsor slots, and security audit logs.',
              'Войдите под аккаунтом администратора для доступа к модерации, рекламным слотам и журналу безопасности.',
            )}
            action={
              <Button variant="primary" onClick={() => openAuthModal('login')}>
                {t('Sign in as Admin', 'Войти')}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mosa-admin-page">
        <Card padding="lg">
          <EmptyState
            icon={<ShieldAlert size={24} />}
            title={t('Restricted — Admin role required', 'Доступ ограничен — требуются права администратора')}
            description={t(
              `Current role "${user.role}" does not have permission to view the moderation and security console.`,
              `Текущая роль «${user.role}» не имеет доступа к консоли безопасности и модерации.`,
            )}
            action={
              <Button variant="secondary" onClick={() => navigate('/')}>
                {t('Back to home', 'На главную')}
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mosa-admin-page">
      <section className="mosa-admin-hero">
        <div>
          <Badge variant="yellow" style={{ marginBottom: 8 }}>
            <ShieldCheck size={12} />
            {t('Security & Moderation Console', 'Консоль безопасности и модерации')}
          </Badge>
          <h1 className="mosa-admin-title">
            {t('MOSA Admin Control Center', 'Панель управления MOSA')}
          </h1>
        </div>

        <Button variant="secondary" loading={loading} onClick={() => void loadAll()}>
          <RefreshCw size={15} />
          {t('Refresh data', 'Обновить')}
        </Button>
      </section>

      <div className="mosa-admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'overview'}
          className={`mosa-admin-tab${tab === 'overview' ? ' is-active' : ''}`}
          onClick={() => setTab('overview')}
        >
          {t('Overview & Launch 12', 'Обзор и Запуск 12')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'moderation'}
          className={`mosa-admin-tab${tab === 'moderation' ? ' is-active' : ''}`}
          onClick={() => setTab('moderation')}
        >
          {t('Moderation Queue', 'Очередь модерации')} ({overview?.pendingListings ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ads'}
          className={`mosa-admin-tab${tab === 'ads' ? ' is-active' : ''}`}
          onClick={() => setTab('ads')}
        >
          <Megaphone size={14} />
          {t('Ads & Sponsors', 'Реклама и спонсоры')} ({inquiries.filter((i) => i.status === 'new').length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'audit'}
          className={`mosa-admin-tab${tab === 'audit' ? ' is-active' : ''}`}
          onClick={() => setTab('audit')}
        >
          {t('Security Audit Logs', 'Журнал безопасности')} ({auditLogs.length})
        </button>
      </div>

      {tab === 'overview' && (
        <>
          <div className="mosa-admin-kpis">
            <div className="mosa-admin-kpi">
              <span className="mosa-admin-kpi-label">{t('Pending Review', 'На проверке')}</span>
              <span className="mosa-admin-kpi-val">{overview?.pendingListings ?? 0}</span>
            </div>
            <div className="mosa-admin-kpi">
              <span className="mosa-admin-kpi-label">{t('Approved Listings', 'Одобрено')}</span>
              <span className="mosa-admin-kpi-val">{overview?.approvedListings ?? 0}</span>
            </div>
            <div className="mosa-admin-kpi">
              <span className="mosa-admin-kpi-label">{t('Users / Bookings', 'Польз. / Заявки')}</span>
              <span className="mosa-admin-kpi-val">
                {overview?.totalUsers ?? 0} / {overview?.totalBookings ?? 0}
              </span>
            </div>
            <div className="mosa-admin-kpi">
              <span className="mosa-admin-kpi-label">{t('Ad Clicks / New Inquiries', 'Клики / Заявки рекламы')}</span>
              <span className="mosa-admin-kpi-val">
                {adSlots.reduce((sum, s) => sum + s.clicks, 0)} / {overview?.newAdInquiries ?? 0}
              </span>
            </div>
          </div>

          <section className="mosa-admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                {t('RUDN 12-Category Launch Progress', 'Прогресс запуска 12 категорий РУДН')}
              </h2>
              <Badge variant="dark" size="md">
                {launchProgress.total} / {TOTAL_LAUNCH_PROVIDER_TARGET}
              </Badge>
            </div>

            <div className="mosa-admin-launch-grid">
              {LAUNCH_12_CATEGORIES.map((cat) => {
                const count = launchProgress.map.get(cat.id) ?? 0;
                const pct = Math.min(100, Math.round((count / cat.targetProviders) * 100));
                return (
                  <div key={cat.id} className="mosa-admin-launch-tile">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700 }}>
                      <span>#{cat.priority} {lang === 'ru' ? cat.nameRu : cat.name}</span>
                      <span>{count}/{cat.targetProviders}</span>
                    </div>
                    <div className="mosa-admin-bar-track">
                      <div className="mosa-admin-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === 'moderation' && (
        <section className="mosa-admin-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(['pending', 'approved', 'rejected', 'paused', 'all'] as const).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? 'primary' : 'secondary'}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </Button>
            ))}
          </div>

          {filteredModeration.length > 0 ? (
            filteredModeration.map((item) => {
              const mkt = MARKETPLACE_BY_SLUG[item.marketplace];
              return (
                <article key={item.id} className="mosa-admin-row">
                  <div style={{ flex: '1 1 340px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                      <Badge variant={item.status === 'approved' ? 'green' : item.status === 'pending' ? 'yellow' : 'outline'}>
                        {item.status}
                      </Badge>
                      {item.featured && <Badge variant="dark">Featured</Badge>}
                      <Badge variant="outline">
                        {lang === 'ru' ? mkt.shortNameRu : mkt.shortName} · {item.subcategory}
                      </Badge>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenListing(item)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontWeight: 700,
                        fontSize: '1rem',
                        color: 'var(--text-primary)',
                        textAlign: 'left',
                      }}
                    >
                      {item.title}
                    </button>

                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {item.sellerName} · {item.priceRub.toLocaleString()} ₽ · {item.locationZone}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleModerate(item.id, 'approved', item.featured)}
                    >
                      <CheckCircle2 size={14} />
                      {t('Approve', 'Одобрить')}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleModerate(item.id, item.status, !item.featured)}
                    >
                      <Star size={14} />
                      {item.featured ? t('Unfeature', 'Убрать из топ') : t('Feature', 'В топ')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleModerate(item.id, 'rejected', false)}
                    >
                      <XCircle size={14} />
                      {t('Reject', 'Отклонить')}
                    </Button>
                  </div>
                </article>
              );
            })
          ) : (
            <EmptyState
              title={t('No listings in this queue', 'В этой очереди пусто')}
              description={t('Switch status filter above to review other listings.', 'Выберите другой фильтр статуса выше.')}
            />
          )}
        </section>
      )}

      {tab === 'ads' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="mosa-admin-card">
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              {t('Incoming Sponsor Inquiries', 'Входящие заявки рекламодателей')} ({inquiries.length})
            </h2>
            {inquiries.length > 0 ? (
              inquiries.map((inq) => (
                <article key={inq.id} className="mosa-admin-row">
                  <div style={{ flex: '1 1 340px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                      <Badge variant={inq.status === 'approved' ? 'green' : inq.status === 'new' ? 'yellow' : 'outline'}>
                        {inq.status}
                      </Badge>
                      <Badge variant="dark">{inq.slotKey}</Badge>
                      <Badge variant="outline">{inq.budgetTier}</Badge>
                    </div>
                    <strong>{inq.businessName}</strong> · {inq.contactName} ({inq.contactEmail})
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {inq.pitch}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {inq.status !== 'approved' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleInquiryStatus(inq.id, 'approved')}
                      >
                        {t('Approve', 'Одобрить')}
                      </Button>
                    )}
                    {inq.status !== 'rejected' && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => void handleInquiryStatus(inq.id, 'rejected')}
                      >
                        {t('Reject', 'Отклонить')}
                      </Button>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <EmptyState title={t('No ad inquiries yet', 'Заявок на рекламу пока нет')} />
            )}
          </section>

          <section className="mosa-admin-card">
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              {t('Live Right-Rail & Banner Ad Slots', 'Управление рекламными слотами')}
            </h2>
            {adSlots.map((slot) => (
              <article key={slot.id} className="mosa-admin-row">
                <div style={{ flex: '1 1 340px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 4 }}>
                    <Badge variant={slot.status === 'occupied' ? 'green' : 'yellow'}>
                      {slot.status}
                    </Badge>
                    <Badge variant="outline">{slot.placement}</Badge>
                    <Badge variant="dark">{slot.slotKey}</Badge>
                  </div>
                  <strong>
                    {slot.iconEmoji} {slot.title} — {slot.advertiserName ?? t('Open Slot', 'Свободно')}
                  </strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {slot.priceWeeklyRub.toLocaleString()} ₽/wk · {slot.impressions} imp · {slot.clicks} clicks
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openSlotEditor(slot)}>
                  <Edit3 size={14} />
                  {t('Edit slot', 'Редактировать')}
                </Button>
              </article>
            ))}
          </section>
        </div>
      )}

      {tab === 'audit' && (
        <section className="mosa-admin-card">
          <div style={{ maxWidth: 340 }}>
            <Input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder={t('Filter logs by action, actor, target...', 'Фильтр по действию, пользователю...')}
            />
          </div>

          <div className="mosa-admin-table-wrap">
            <table className="mosa-admin-table">
              <thead>
                <tr>
                  <th>{t('Timestamp', 'Время')}</th>
                  <th>{t('Actor', 'Пользователь')}</th>
                  <th>{t('Action', 'Действие')}</th>
                  <th>{t('Target', 'Объект')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="mosa-mono">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td>
                      {log.actorEmail ?? log.actorId}{' '}
                      <Badge variant="outline">{log.actorRole}</Badge>
                    </td>
                    <td>
                      <Badge variant="dark">{log.action}</Badge>
                    </td>
                    <td className="mosa-mono">
                      {log.targetType}:{log.targetId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={Boolean(editingSlot)}
        onClose={() => setEditingSlot(null)}
        title={
          editingSlot
            ? `${t('Edit Ad Slot', 'Редактировать слот')}: ${editingSlot.slotKey}`
            : ''
        }
        size="lg"
      >
        <form onSubmit={handleSaveSlot} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="mosa-admin-slot-form">
            <Select
              label={t('Status', 'Статус')}
              value={slotForm.status}
              onChange={(e) =>
                setSlotForm((p) => ({ ...p, status: e.target.value as AdSlotStatus }))
              }
              options={[
                { value: 'occupied', label: 'occupied' },
                { value: 'open', label: 'open' },
              ]}
            />
            <Select
              label={t('Scope', 'Область')}
              value={slotForm.marketplaceScope}
              onChange={(e) =>
                setSlotForm((p) => ({
                  ...p,
                  marketplaceScope: e.target.value as MarketplaceSlug | 'all',
                }))
              }
              options={[
                { value: 'all', label: 'all' },
                ...MARKETPLACES_META.map((m) => ({ value: m.slug, label: m.name })),
              ]}
            />
            <Input
              label={t('Advertiser Name', 'Рекламодатель')}
              value={slotForm.advertiserName}
              onChange={(e) =>
                setSlotForm((p) => ({ ...p, advertiserName: e.target.value }))
              }
            />
            <Input
              label={t('Weekly Price (RUB)', 'Цена в неделю (₽)')}
              type="number"
              value={slotForm.priceWeeklyRub}
              onChange={(e) =>
                setSlotForm((p) => ({ ...p, priceWeeklyRub: e.target.value }))
              }
            />
            <Input
              label={t('Tagline (EN)', 'Слоган (EN)')}
              value={slotForm.tagline}
              onChange={(e) => setSlotForm((p) => ({ ...p, tagline: e.target.value }))}
            />
            <Input
              label={t('Tagline (RU)', 'Слоган (RU)')}
              value={slotForm.taglineRu}
              onChange={(e) => setSlotForm((p) => ({ ...p, taglineRu: e.target.value }))}
            />
            <Input
              label={t('Badge Text', 'Текст бейджа')}
              value={slotForm.badgeText}
              onChange={(e) => setSlotForm((p) => ({ ...p, badgeText: e.target.value }))}
            />
            <Input
              label={t('Target URL (https://...)', 'Ссылка (https://...)')}
              value={slotForm.ctaUrl}
              placeholder="https://example.com"
              onChange={(e) => setSlotForm((p) => ({ ...p, ctaUrl: e.target.value }))}
            />
            <Input
              label={t('Icon Emoji', 'Эмодзи')}
              value={slotForm.iconEmoji}
              onChange={(e) => setSlotForm((p) => ({ ...p, iconEmoji: e.target.value }))}
            />
            <Input
              label={t('Accent Hex', 'Цвет (#HEX)')}
              value={slotForm.accentHex}
              onChange={(e) => setSlotForm((p) => ({ ...p, accentHex: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="secondary" onClick={() => setEditingSlot(null)}>
              {t('Cancel', 'Отмена')}
            </Button>
            <Button type="submit" variant="primary">
              {t('Save Slot', 'Сохранить слот')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
