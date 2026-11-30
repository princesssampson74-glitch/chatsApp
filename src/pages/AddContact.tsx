import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { conversationService } from '../services/conversationService';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';

export const AddContact: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!name.trim() || !identifier.trim()) {
      setError(t.addContact.invalidInput);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const matched = await profileService.lookupContact(identifier.trim(), userId);
      if (!matched) {
        setError(t.addContact.notFound);
        return;
      }
      const conv = await conversationService.openOrCreateDirectConversation(userId, matched.id);
      navigate(`/chats/${conv.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.addContact.notFound);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.addContact.title} backTo="/chats/new" />

      <main className="mx-auto w-full max-w-md flex-1 p-4 md:py-8">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-2xl bg-white p-6 shadow-sm dark:bg-[#111B21]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#075E54]/10 text-[#075E54] dark:bg-[#25D366]/15 dark:text-[#25D366]">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">{t.addContact.subtitle}</p>
          </div>

          <Input
            id="contact-name"
            label={t.addContact.nameLabel}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.addContact.namePlaceholder}
            required
          />

          <Input
            id="contact-identifier"
            label={t.addContact.identifierLabel}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={t.addContact.identifierPlaceholder}
            dir="ltr"
            required
          />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-[#BA1A1A]/30 bg-[#BA1A1A]/10 px-3.5 py-2.5 text-sm font-medium text-[#BA1A1A] dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <Button type="submit" fullWidth loading={loading}>
            {t.addContact.submitBtn}
          </Button>
        </form>
      </main>
    </div>
  );
};
