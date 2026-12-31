import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, Sparkles, Store, User } from 'lucide-react';
import { LOCATION_HUBS, type SupportedLanguage } from '@mosa/shared';
import { LANGUAGE_OPTIONS, useI18n } from '@i18n/index.ts';
import { Badge, Button, Input, Modal, Select } from '@ui/index.ts';
import { useAuth } from './AuthContext.tsx';

interface DemoAccountPreset {
  key: 'student' | 'seller' | 'admin';
  email: string;
  password: string;
}

const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  { key: 'student', email: 'student@mosa.local', password: 'MosaStudent!2026' },
  { key: 'seller', email: 'seller.beauty@mosa.local', password: 'MosaSeller!2026' },
  { key: 'admin', email: 'admin@mosa.local', password: 'MosaAdmin!2026' },
];

export function AuthModal() {
  const { dict, lang, t } = useI18n();
  const { isAuthModalOpen, authModalMode, closeAuthModal, login, register } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(authModalMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'customer' | 'seller'>('customer');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(lang);
  const [campusZone, setCampusZone] = useState('Miklukho-Maklaya');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthModalOpen) {
      setMode(authModalMode);
      setPreferredLanguage(lang);
      setError(null);
    }
  }, [isAuthModalOpen, authModalMode, lang]);

  const campusZoneOptions = LOCATION_HUBS.flatMap((hub) =>
    hub.zones.map((zone) => ({
      value: zone,
      label: `${t(hub.name, hub.nameRu)} — ${zone}`,
    })),
  );

  const handleFillDemo = (preset: DemoAccountPreset) => {
    setMode('login');
    setEmail(preset.email);
    setPassword(preset.password);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          preferredLanguage,
          campusZone,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const demoLabelMap = {
    student: dict.auth.demoStudent,
    seller: dict.auth.demoSeller,
    admin: dict.auth.demoAdmin,
  };

  const demoIconMap = {
    student: <User size={13} />,
    seller: <Store size={13} />,
    admin: <ShieldCheck size={13} />,
  };

  return (
    <Modal
      open={isAuthModalOpen}
      onClose={closeAuthModal}
      size="sm"
      title={mode === 'login' ? dict.auth.signInTitle : dict.auth.registerTitle}
      subtitle={mode === 'login' ? dict.auth.signInSubtitle : dict.auth.registerSubtitle}
      closeLabel={dict.actions.close}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            padding: 4,
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <Button
            variant={mode === 'login' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            {dict.auth.signInTab}
          </Button>
          <Button
            variant={mode === 'register' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            {dict.auth.registerTab}
          </Button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <Input
              label={dict.auth.fullName}
              placeholder={dict.auth.fullNamePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          )}

          <Input
            label={dict.auth.email}
            type="email"
            placeholder={dict.auth.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <Input
            label={dict.auth.password}
            type="password"
            placeholder={dict.auth.passwordPlaceholder}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          {mode === 'register' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Select
                  label={dict.auth.role}
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'customer' | 'seller')}
                  options={[
                    { value: 'customer', label: dict.auth.roleCustomer },
                    { value: 'seller', label: dict.auth.roleSeller },
                  ]}
                />
                <Select
                  label={dict.auth.preferredLanguage}
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                  options={LANGUAGE_OPTIONS.map((opt) => ({
                    value: opt.code,
                    label: `${opt.flag} ${opt.nativeLabel} (${opt.short})`,
                  }))}
                />
              </div>

              <Select
                label={dict.auth.campusZone}
                value={campusZone}
                onChange={(e) => setCampusZone(e.target.value)}
                options={campusZoneOptions}
              />
            </>
          )}

          {error && (
            <div
              role="alert"
              style={{
                padding: '9px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--status-red-soft)',
                color: 'var(--status-red)',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
            {mode === 'login' ? dict.auth.submitLogin : dict.auth.submitRegister}
          </Button>
        </form>

        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-dashed)',
            backgroundColor: 'var(--bg-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} />
              {dict.auth.demoAccountsTitle}
            </span>
            <Badge variant="yellow" size="sm">
              {dict.auth.localDemoBadge}
            </Badge>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            {dict.auth.demoAccountsNote}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {DEMO_ACCOUNTS.map((preset) => (
              <Button
                key={preset.key}
                type="button"
                variant="secondary"
                size="sm"
                style={{ flex: '1 1 110px' }}
                leftIcon={demoIconMap[preset.key]}
                onClick={() => handleFillDemo(preset)}
              >
                {demoLabelMap[preset.key]}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
