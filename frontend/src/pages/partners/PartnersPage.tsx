import React, { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Megaphone, Sparkles } from 'lucide-react';
import type { AdPlacement, AdSlot } from '@mosa/shared';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, Input, Select, Textarea, useToast } from '@ui/index.ts';
import { api } from '@services/api-client.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import './partners.css';

interface PlacementTierInfo {
  placement: AdPlacement;
  name: string;
  nameRu: string;
  price: string;
  desc: string;
  descRu: string;
}

const PLACEMENT_TIERS: PlacementTierInfo[] = [
  {
    placement: 'rail_featured',
    name: 'Featured Top Card',
    nameRu: 'Верхняя карточка',
    price: '4,500 ₽/wk',
    desc: 'Pinned at the very top of the desktop partner rail across every MOSA page.',
    descRu: 'Закреплена в самом верху правой панели на всех страницах MOSA.',
  },
  {
    placement: 'rail_grid',
    name: '2-Col Sponsor Grid',
    nameRu: 'Сетка 2 колонки',
    price: '2,500 ₽/wk',
    desc: 'High-visibility square sponsor tiles ideal for campus cafes, salons & shops.',
    descRu: 'Заметные плитки 2×2 — идеально для кафе, салонов и магазинов.',
  },
  {
    placement: 'rail_stack',
    name: 'Sidebar Stack',
    nameRu: 'Стек партнёров',
    price: '1,500 ₽/wk',
    desc: 'Rich horizontal partner cards with badge, emoji mark, and direct CTA.',
    descRu: 'Горизонтальные карточки с бейджем, иконкой и переходом на сайт.',
  },
  {
    placement: 'marketplace_banner',
    name: 'Marketplace Banner',
    nameRu: 'Баннер маркетплейса',
    price: '2,900 ₽/wk',
    desc: 'Targeted placement scoped directly to Beauty, Food, Shop, Services, Events, or Living.',
    descRu: 'Целевое размещение внутри выбранного маркетплейса.',
  },
];

export const PartnersPage: React.FC = () => {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [slots, setSlots] = useState<AdSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotKey, setSlotKey] = useState('grid-open-brand-1');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [budgetTier, setBudgetTier] = useState('2 weeks');
  const [pitch, setPitch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.name);
      setContactEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.ads
      .listSlots()
      .then((res) => {
        if (!active) return;
        setSlots(res);
        const firstOpen = res.find((s) => s.status === 'open');
        if (firstOpen) setSlotKey(firstOpen.slotKey);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBookSlot = (selectedKey: string) => {
    setSlotKey(selectedKey);
    setSubmitted(false);
    const formEl = document.getElementById('mosa-partner-booking-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.ads.submitInquiry({
        slotKey,
        businessName: businessName.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        targetUrl: targetUrl.trim(),
        budgetTier,
        pitch: pitch.trim(),
      });
      setSubmitted(true);
      setBusinessName('');
      setTargetUrl('');
      setPitch('');
      showToast({
        title: t('Sponsor booking request submitted!', 'Заявка на размещение отправлена!'),
        variant: 'success',
      });
    } catch (error) {
      showToast({
        title:
          error instanceof Error
            ? error.message
            : t('Could not submit inquiry', 'Не удалось отправить заявку'),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openSlotsCount = slots.filter((s) => s.status === 'open').length;

  return (
    <div className="mosa-partners-page">
      <section className="mosa-partners-hero">
        <div>
          <Badge variant="yellow" style={{ marginBottom: 10 }}>
            <Megaphone size={12} />
            {t('Campus Sponsor Portal', 'Партнёрский портал MOSA')}
          </Badge>
          <h1 className="mosa-partners-title">
            {t(
              'Reach international students & local Moscow communities directly.',
              'Продвигайте ваш бренд среди студентов и сообществ Москвы.',
            )}
          </h1>
          <p className="mosa-partners-sub">
            {t(
              'Sponsor placements sit cleanly inside MOSA’s right-hand partner rail and marketplace headers around RUDN, Belyaevo, and Moscow.',
              'Нативные партнёрские слоты в правой панели и заголовках маркетплейсов вокруг РУДН, Беляево и всей Москвы.',
            )}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <Badge variant="green" size="md" dot>
            {openSlotsCount} {t('open slots available', 'свободных слотов')}
          </Badge>
          <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
            {slots.length} {t('total placements tracked', 'слотов всего')}
          </span>
        </div>
      </section>

      <section aria-label={t('Partner placement tiers', 'Форматы размещения')}>
        <div className="mosa-partners-tiers">
          {PLACEMENT_TIERS.map((tier) => (
            <article key={tier.placement} className="mosa-partners-tier">
              <div>
                <Badge variant="outline" style={{ marginBottom: 8 }}>
                  {tier.placement}
                </Badge>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800 }}>
                  {lang === 'ru' ? tier.nameRu : tier.name}
                </h2>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {lang === 'ru' ? tier.descRu : tier.desc}
                </p>
              </div>
              <div className="mosa-partners-tier-price">{tier.price}</div>
            </article>
          ))}
        </div>
      </section>

      <div className="mosa-partners-split">
        <section className="mosa-partners-card" aria-labelledby="partner-slots-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 id="partner-slots-heading" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              {t('Live Sponsor Slot Inventory', 'Актуальные партнёрские слоты')}
            </h2>
            <Badge variant="dark">{slots.length}</Badge>
          </div>

          {loading ? (
            <span style={{ color: 'var(--text-muted)' }}>
              {t('Loading sponsor slots...', 'Загрузка слотов...')}
            </span>
          ) : (
            slots.map((slot) => (
              <article
                key={slot.id}
                className={`mosa-partners-slot${slotKey === slot.slotKey ? ' is-selected' : ''}`}
              >
                <div style={{ flex: '1 1 220px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 5 }}>
                    <Badge variant={slot.status === 'open' ? 'green' : 'yellow'}>
                      {slot.status === 'open'
                        ? t('Open', 'Свободен')
                        : t('Occupied', 'Занят')}
                    </Badge>
                    <Badge variant="outline">{slot.placement}</Badge>
                    <Badge variant="dark">{slot.marketplaceScope}</Badge>
                  </div>

                  <strong style={{ display: 'block', fontSize: '0.96rem' }}>
                    {slot.iconEmoji} {slot.title}
                  </strong>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {slot.status === 'occupied' && slot.advertiserName
                      ? `${slot.advertiserName} — ${lang === 'ru' && slot.taglineRu ? slot.taglineRu : slot.tagline ?? ''}`
                      : t('Available for immediate campaign launch', 'Доступен для быстрого запуска')}
                  </span>

                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {slot.priceWeeklyRub.toLocaleString()} ₽/wk · {slot.impressions} {t('views', 'просмотров')} · {slot.clicks} {t('clicks', 'кликов')}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {slot.ctaUrl && slot.status === 'occupied' && (
                    <a
                      href={slot.ctaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mosa-btn mosa-btn--ghost mosa-btn--sm"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                  <Button
                    variant={slot.status === 'open' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleBookSlot(slot.slotKey)}
                  >
                    {slot.status === 'open'
                      ? t('Book slot', 'Забронировать')
                      : t('Join waitlist', 'В лист ожидания')}
                  </Button>
                </div>
              </article>
            ))
          )}
        </section>

        <section
          id="mosa-partner-booking-form"
          className="mosa-partners-card"
          aria-labelledby="partner-form-heading"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} />
            <h2 id="partner-form-heading" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              {t('Sponsor Booking Form', 'Заявка на размещение')}
            </h2>
          </div>

          {submitted ? (
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <Badge variant="green" size="md" icon={<CheckCircle2 size={14} />}>
                {t('Inquiry Received', 'Заявка принята')}
              </Badge>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {t(
                  'Our campus partnerships team will review your target URL and campaign pitch in the Admin Console and contact you shortly.',
                  'Команда MOSA проверит вашу заявку и ссылку в админ-консоли и скоро свяжется с вами.',
                )}
              </p>
              <Button variant="secondary" size="sm" onClick={() => setSubmitted(false)}>
                {t('Book another slot', 'Отправить ещё одну заявку')}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Select
                label={t('Select Placement Slot', 'Выберите слот')}
                value={slotKey}
                onChange={(e) => setSlotKey(e.target.value)}
                options={
                  slots.length > 0
                    ? slots.map((s) => ({
                        value: s.slotKey,
                        label: `${s.title} (${s.priceWeeklyRub.toLocaleString()} ₽/wk · ${s.status})`,
                      }))
                    : [
                        { value: 'featured-rudn-global-hub', label: 'Featured Top Card (4,500 ₽/wk)' },
                        { value: 'grid-open-brand-1', label: '2-Col Sponsor Grid (2,500 ₽/wk)' },
                        { value: 'stack-open-1', label: 'Sidebar Stack (1,500 ₽/wk)' },
                      ]
                }
              />

              <div className="mosa-partners-form-row">
                <Input
                  label={t('Business / Brand Name *', 'Название бренда *')}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Naija Kitchen Moscow"
                  required
                />
                <Select
                  label={t('Campaign Duration', 'Длительность')}
                  value={budgetTier}
                  onChange={(e) => setBudgetTier(e.target.value)}
                  options={[
                    { value: '1 week trial', label: t('1 week trial', '1 неделя (тест)') },
                    { value: '2 weeks', label: t('2 weeks campaign', '2 недели') },
                    { value: '1 month campus pack', label: t('1 month campus pack', '1 месяц') },
                    { value: 'Semester sponsor', label: t('Semester sponsor', 'На семестр') },
                  ]}
                />
              </div>

              <div className="mosa-partners-form-row">
                <Input
                  label={t('Contact Name *', 'Контактное лицо *')}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
                <Input
                  label={t('Contact Email *', 'Email для связи *')}
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                />
              </div>

              <Input
                label={t('Destination URL *', 'Целевая ссылка (URL) *')}
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />

              <Textarea
                label={t('Campaign Pitch / Offer *', 'Текст предложения *')}
                rows={3}
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                placeholder={t(
                  'Describe your student discount, menu, or event...',
                  'Опишите ваше предложение или скидку для студентов...',
                )}
                required
              />

              <Button type="submit" variant="primary" size="lg" loading={submitting}>
                {t('Submit Sponsor Booking', 'Отправить заявку')}
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
