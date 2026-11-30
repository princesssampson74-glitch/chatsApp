import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { profileService } from '../services/profileService';
import { storageService } from '../services/storageService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export const ProfileSetup: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const showToast = useToastStore((s) => s.showToast);

  const [name, setName] = useState(profile?.full_name || '');
  const [about, setAbout] = useState(profile?.about || t.auth.defaultAbout);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url ?? null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file || !userId) return;
    try {
      const uploaded = await storageService.uploadFile('avatars', file, userId);
      setAvatarUrl(uploaded.url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.auth.nameRequired);
      return;
    }
    if (!userId) return;
    setSaving(true);
    try {
      await profileService.updateMyProfile(userId, {
        full_name: name.trim().slice(0, 25),
        about: about.trim().slice(0, 139) || t.auth.defaultAbout,
        avatar_url: avatarUrl,
      });
      navigate('/chats', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FFF8F1] px-4 py-8 md:bg-[#F0F2F5] dark:bg-[#0B141A]">
      <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 md:p-8 dark:border-white/10 dark:bg-[#111B21]">
        <h1 className="font-display text-2xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
          {t.auth.profileSetupTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.auth.profileSetupSubtitle}
        </p>

        <div className="mt-6 flex justify-center">
          <div className="relative">
            <Avatar name={name || 'User'} src={avatarUrl} size="xl" />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleAvatarChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Choose profile photo"
              className="absolute bottom-0 end-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md hover:bg-[#1EC05B]"
            >
              <Camera className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="mt-6 space-y-4">
          <Input
            label={t.auth.nameLabel}
            maxLength={25}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            error={error}
          />
          <Input
            label={t.auth.aboutLabel}
            maxLength={139}
            value={about}
            onChange={(e) => setAbout(e.target.value)}
          />

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate('/chats', { replace: true })}
            >
              {t.common.skip}
            </Button>
            <Button type="submit" fullWidth loading={saving}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </section>
    </main>
  );
};
