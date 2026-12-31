import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Megaphone } from 'lucide-react';
import type { AdSlot } from '@mosa/shared';
import { api } from '@services/api-client.ts';
import { useI18n } from '@i18n/index.ts';
import { Badge, Button, Input, Modal, Select, Textarea, useToast } from '@ui/index.ts';
import { useAuth } from '@modules/auth/AuthContext.tsx';

export interface PartnerModalProps {
  open: boolean;
  onClose: () => void;
  initialSlotKey?: string;
  slots?: AdSlot[];
  onSubmitted?: () => void;
}

const DEFAULT_SLOT_OPTIONS = [
  { value: 'featured-rudn-global-hub', label: 'RUDN Global Hub (featured · 4,500 ₽/wk)' },
  { value: 'grid-open-brand-1', label: 'Sponsored Grid Tile #1 (grid-open-brand-1 · 2,500 ₽/wk)' },
  { value: 'grid-open-brand-2', label: 'Sponsored Grid Tile #2 (grid-open-brand-2 · 2,500 ₽/wk)' },
  { value: 'stack-open-1', label: 'Sidebar Partner Slot #1 (stack-open-1 · 1,500 ₽/wk)' },
];

export function PartnerModal({
  open,
  onClose,
  initialSlotKey,
  slots,
  onSubmitted,
}: PartnerModalProps) {
  const { lang, dict, t } = useI18n();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [fetchedSlots, setFetchedSlots] = useState<AdSlot[]>([]);
  const [slotKey, setSlotKey] = useState(initialSlotKey || 'grid-open-brand-1');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [budgetTier, setBudgetTier] = useState('2 weeks');
  const [pitch, setPitch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const availableSlots = slots && slots.length > 0 ? slots : fetchedSlots;

  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    if (initialSlotKey) {
      setSlotKey(initialSlotKey);
    }
    if (user) {
      setContactName((prev) => prev || user.name);
      setContactEmail((prev) => prev || user.email);
    }

    if (!slots || slots.length === 0) {
      void api.ads
        .listSlots()
        .then((res) => setFetchedSlots(res))
        .catch(() => setFetchedSlots([]));
    }
  }, [open, initialSlotKey, slots, user]);

  const slotOptions =
    availableSlots.length > 0
      ? availableSlots.map((slot) => ({
          value: slot.slotKey,
          label: `${slot.title} (${slot.priceWeeklyRub.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')} ${dict.common.rubSymbol}${dict.adsRail.weeklySuffix}) · ${
            slot.status === 'open' ? dict.status.open : dict.status.occupied
          }`,
        }))
      : DEFAULT_SLOT_OPTIONS;

  useEffect(() => {
    if (open && !initialSlotKey && availableSlots.length > 0) {
      const firstOpen = availableSlots.find((s) => s.status === 'open');
      if (firstOpen) {
        setSlotKey(firstOpen.slotKey);
      }
    }
  }, [open, initialSlotKey, availableSlots]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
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
      showToast({ title: dict.advertiseModal.successTitle, variant: 'success' });
      onSubmitted?.();
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : dict.common.errorGeneric,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Megaphone size={18} />
          {dict.advertiseModal.title}
        </span>
      }
      subtitle={dict.advertiseModal.subtitle}
      closeLabel={dict.actions.close}
    >
      {submitted ? (
        <div
          style={{
            padding: 20,
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-hairline)',
            backgroundColor: 'var(--bg-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <Badge variant="green" size="md" icon={<CheckCircle2 size={13} />}>
            {dict.advertiseModal.successTitle}
          </Badge>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {dict.advertiseModal.successBody}
          </p>
          <Button variant="primary" size="md" onClick={onClose}>
            {dict.advertiseModal.done}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Select
            label={dict.advertiseModal.slotSelect}
            value={slotKey}
            onChange={(e) => setSlotKey(e.target.value)}
            options={slotOptions}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Input
              label={dict.advertiseModal.businessName}
              placeholder={dict.advertiseModal.businessNamePlaceholder}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
            />
            <Select
              label={dict.advertiseModal.budgetTier}
              value={budgetTier}
              onChange={(e) => setBudgetTier(e.target.value)}
              options={[
                { value: '1 week trial', label: t('1 week trial', '1 неделя (тест)') },
                { value: '2 weeks', label: t('2 weeks campaign', '2 недели') },
                { value: '1 month campus pack', label: t('1 month campus pack', '1 месяц кампус-пак') },
                { value: 'Semester sponsor', label: t('Semester sponsor', 'Спонсор семестра') },
              ]}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Input
              label={dict.advertiseModal.contactName}
              placeholder={dict.advertiseModal.contactNamePlaceholder}
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
            />
            <Input
              label={dict.advertiseModal.contactEmail}
              type="email"
              placeholder={dict.advertiseModal.contactEmailPlaceholder}
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
            />
          </div>

          <Input
            label={dict.advertiseModal.targetUrl}
            type="url"
            placeholder={dict.advertiseModal.targetUrlPlaceholder}
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            required
          />

          <Textarea
            label={dict.advertiseModal.pitch}
            placeholder={dict.advertiseModal.pitchPlaceholder}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            required
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 4 }}>
            <Button variant="ghost" size="md" onClick={onClose}>
              {dict.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" size="md" loading={submitting}>
              {dict.advertiseModal.submitInquiry}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
