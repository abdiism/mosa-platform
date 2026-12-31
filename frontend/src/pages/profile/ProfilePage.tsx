import React, { useEffect, useState, type FormEvent } from 'react';
import {
  Bookmark,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { LOCATION_HUBS, type CredibilityEvent, type SupportedLanguage } from '@mosa/shared';
import { LANGUAGE_OPTIONS, useI18n } from '@i18n/index.ts';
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
import { api } from '@services/api-client.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';
import { useUserLocation } from '@modules/location/LocationContext.tsx';
import './profile.css';

interface ProfilePageProps {
  navigate: (path: string) => void;
}

const AVATAR_PRESETS = [
  { id: 'scholar', src: '/avatars/scholar.svg', label: 'MOSA Gold' },
  { id: 'creator', src: '/avatars/creator.svg', label: 'Rose Studio' },
  { id: 'chef', src: '/avatars/chef.svg', label: 'Spice Warm' },
  { id: 'campus', src: '/avatars/campus.svg', label: 'Campus Mint' },
];

const SPOKEN_LANGS = ['English', 'Russian', 'French', 'Arabic', 'Chinese', 'Spanish', 'Hindi', 'Portuguese'];

export const ProfilePage: React.FC<ProfilePageProps> = ({ navigate }) => {
  const { lang, setLang, t } = useI18n();
  const { user, openAuthModal, logout, refreshSession } = useAuth();
  const { userLocation, setLocationModalOpen } = useUserLocation();
  const { showToast } = useToast();

  const [credScore, setCredScore] = useState(user?.credibilityScore ?? 100);
  const [events, setEvents] = useState<CredibilityEvent[]>([]);
  const [loadingCred, setLoadingCred] = useState(false);

  const [name, setName] = useState(user?.name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [campusZone, setCampusZone] = useState(user?.campusZone ?? 'RUDN Campus');
  const [avatarUrl, setAvatarUrl] = useState<string>(user?.avatarUrl ?? '/avatars/scholar.svg');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(
    user?.preferredLanguage ?? lang,
  );
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(
    user?.languagesSpoken ?? ['English'],
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setBio(user.bio ?? '');
    setCampusZone(user.campusZone);
    setAvatarUrl(user.avatarUrl ?? '/avatars/scholar.svg');
    setPreferredLanguage(user.preferredLanguage);
    setLanguagesSpoken(user.languagesSpoken ?? ['English']);
    setCredScore(user.credibilityScore);

    let active = true;
    setLoadingCred(true);
    api.credibility
      .me()
      .then((res) => {
        if (!active) return;
        setCredScore(res.score);
        setEvents(res.events);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingCred(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const toggleLanguage = (item: string) => {
    setLanguagesSpoken((prev) =>
      prev.includes(item)
        ? prev.length > 1
          ? prev.filter((x) => x !== item)
          : prev
        : [...prev, item],
    );
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await api.auth.updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        campusZone,
        preferredLanguage,
        languagesSpoken,
        avatarUrl: avatarUrl.trim() || null,
      });
      setLang(preferredLanguage);
      await refreshSession();
      showToast({
        title: t('Profile updated', 'Профиль обновлён'),
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : t('Failed to save profile', 'Ошибка сохранения'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="mosa-profile-page">
        <Card padding="lg">
          <EmptyState
            icon={<UserIcon size={24} />}
            title={t('Sign in to view your Profile & Credibility', 'Войдите, чтобы открыть Профиль и рейтинг доверия')}
            description={t(
              'Customize your photo, bio, spoken languages, and track your 0–100 reliability score across bookings.',
              'Настройте фото, описание профиля, языки общения и отслеживайте свой рейтинг доверия от 0 до 100.',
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

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const campusZones = LOCATION_HUBS.flatMap((h) => h.zones).map((z) => ({ value: z, label: z }));

  return (
    <div className="mosa-profile-page">
      {/* Profile Identity Header */}
      <section className="mosa-profile-hero">
        <div className="mosa-profile-identity">
          <div className="mosa-profile-avatar-wrap">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.name}
                className="mosa-profile-avatar-img"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Badge variant="dark">{user.role.toUpperCase()}</Badge>
              {user.verifiedSeller && (
                <Badge variant="green">{t('Verified Seller', 'Проверенный продавец')}</Badge>
              )}
              <CredibilityBadge score={credScore} label={t('Credibility', 'Рейтинг')} size="md" />
            </div>

            <h1 className="mosa-profile-name">{user.name}</h1>
            <p className="mosa-profile-bio">
              {user.bio ||
                t(
                  'No bio added yet — share your campus, skills, or what you are looking for in Moscow.',
                  'Описание пока не заполнено — расскажите о своём кампусе, навыках или интересах в Москве.',
                )}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>📍 {user.campusZone}</span>
              <span>🚇 {userLocation.label}</span>
              <span>🗣️ {(user.languagesSpoken ?? ['English']).join(' · ')}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button variant="secondary" size="sm" onClick={() => setLocationModalOpen(true)}>
            <MapPin size={14} />
            {t('My Moscow Location', 'Моё метро')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/saved')}>
            <Bookmark size={14} />
            {t('Bookmarks & Orders', 'Закладки и заказы')}
          </Button>
          {(user.role === 'seller' || user.role === 'admin') && (
            <Button variant="primary" size="sm" onClick={() => navigate('/seller')}>
              <Store size={14} />
              {t('Seller Studio', 'Кабинет продавца')}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            <LogOut size={14} />
            {t('Sign out', 'Выйти')}
          </Button>
        </div>
      </section>

      <div className="mosa-profile-grid">
        {/* Left: Credibility Score & History */}
        <section className="mosa-profile-card" aria-labelledby="profile-cred-heading">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} />
            <h2 id="profile-cred-heading" style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
              {t('Credibility & Trust Score', 'Рейтинг доверия и надёжности')}
            </h2>
          </div>

          <div className="mosa-profile-score-box">
            <div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>
                {t('CURRENT RELIABILITY INDEX', 'ИНДЕКС НАДЁЖНОСТИ')}
              </div>
              <div className="mosa-profile-score-num tabular-nums">
                {credScore} <span style={{ fontSize: '1rem', color: '#94a3b8' }}>/ 100</span>
              </div>
            </div>
            <CredibilityBadge score={credScore} size="md" />
          </div>

          <div className="mosa-profile-rules">
            <div className="mosa-profile-rule">
              <span>{t('Completed order', 'Завершённый заказ')}</span>
              <strong style={{ color: 'var(--status-green)' }}>+2</strong>
            </div>
            <div className="mosa-profile-rule">
              <span>{t('Cancel pending', 'Отмена до принятия')}</span>
              <strong style={{ color: 'var(--status-amber)' }}>-5</strong>
            </div>
            <div className="mosa-profile-rule">
              <span>{t('Cancel accepted', 'Отмена после принятия')}</span>
              <strong style={{ color: 'var(--status-red)' }}>-10</strong>
            </div>
            <div className="mosa-profile-rule">
              <span>{t('No-show / Unfulfilled', 'Неявка / Невыполнение')}</span>
              <strong style={{ color: 'var(--status-red)' }}>-12 / -15</strong>
            </div>
          </div>

          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem', marginBottom: 8 }}>
              {t('Recent Credibility Events', 'История изменений рейтинга')}
            </strong>
            {loadingCred ? (
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {t('Loading history...', 'Загрузка истории...')}
              </span>
            ) : events.length > 0 ? (
              <div className="mosa-profile-events">
                {events.map((ev) => (
                  <div key={ev.id} className="mosa-profile-event-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>{ev.reason}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {new Date(ev.createdAt).toLocaleString()} · {ev.scoreBefore} → {ev.scoreAfter}
                      </div>
                    </div>
                    <Badge variant={ev.delta >= 0 ? 'green' : 'yellow'}>
                      {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {t(
                  'Clean record at 100/100. Completed orders and cancellations appear here automatically.',
                  'Идеальная история 100/100. Все завершённые заказы и отмены будут отображаться здесь.',
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: Edit Profile Photo, Bio, Languages & Zone */}
        <section className="mosa-profile-card" aria-labelledby="profile-edit-heading">
          <h2 id="profile-edit-heading" style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
            {t('Edit Profile Details', 'Редактировать профиль')}
          </h2>

          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div>
              <span style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
                {t('Choose avatar or paste safe image URL', 'Выберите аватар или вставьте ссылку на фото')}
              </span>
              <div className="mosa-profile-avatar-picks">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`mosa-profile-avatar-pick${avatarUrl === preset.src ? ' is-selected' : ''}`}
                    onClick={() => setAvatarUrl(preset.src)}
                    title={preset.label}
                  >
                    <img src={preset.src} alt={preset.label} />
                  </button>
                ))}
              </div>
            </div>

            <Input
              label={t('Profile image URL (optional)', 'Ссылка на фото профиля (необязательно)')}
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="/avatars/scholar.svg or https://..."
            />

            <Input
              label={t('Display name', 'Имя')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Textarea
              label={t('Bio', 'О себе')}
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t(
                'Tell students or providers about yourself (faculty, specialties, availability)...',
                'Расскажите о себе (факультет, интересы, специализация)...',
              )}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Select
                label={t('Campus / City Zone', 'Зона кампуса / метро')}
                value={campusZone}
                onChange={(e) => setCampusZone(e.target.value)}
                options={campusZones}
              />
              <Select
                label={t('App Language', 'Язык интерфейса')}
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                options={LANGUAGE_OPTIONS.map((opt) => ({
                  value: opt.code,
                  label: `${opt.flag} ${opt.nativeLabel}`,
                }))}
              />
            </div>

            <div>
              <span style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
                {t('Languages spoken', 'Языки общения')}
              </span>
              <div className="mosa-profile-langs">
                {SPOKEN_LANGS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={`mosa-profile-lang-chip${languagesSpoken.includes(l) ? ' is-selected' : ''}`}
                    onClick={() => toggleLanguage(l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" variant="primary" size="md" loading={saving}>
              {t('Save Profile Changes', 'Сохранить изменения')}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
};
