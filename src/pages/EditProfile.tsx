import React, { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { profileService } from '../services/profileService';
import { storageService } from '../services/storageService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export const EditProfile: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const showToast = useToastStore((s) => s.showToast);

  const [name, setName] = useState(profile?.full_name ?? '');
  const [about, setAbout] = useState(profile?.about ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file || !userId) return;
    try {
      const uploaded = await storageService.uploadFile('avatars', file, userId);
      setAvatarUrl(uploaded.url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      setError(t.auth.nameRequired);
      return;
    }
    if (!userId) return;
    setSaving(true);
    try {
      await profileService.updateMyProfile(userId, {
        full_name: name.trim().slice(0, 25),
        about: about.trim().slice(0, 139),
        avatar_url: avatarUrl,
      });
      showToast(t.settings.profileSaved, 'success');
      navigate('/settings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar
        title={t.settings.editProfileTitle}
        backTo="/settings"
        rightSlot={
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="min-h-[40px] rounded-lg px-3 text-sm font-semibold text-[#A7F3D0] hover:bg-white/10 disabled:opacity-50"
          >
            {t.common.save}
          </button>
        }
      />

      <main className="mx-auto w-full max-w-xl flex-1 p-4 md:p-6">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-5 rounded-2xl bg-white p-6 shadow-sm dark:bg-[#111B21]"
        >
          <div className="flex justify-center">
            <div className="relative">
              <Avatar name={name || 'User'} src={avatarUrl} size="xl" />
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleAvatarUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 end-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md"
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>
          </div>

          <Input
            label={t.settings.nameCounter}
            maxLength={25}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            error={error}
            rightSlot={
              <span className="text-[11px] text-[#6C7B6B] tabular-nums">{name.length}/25</span>
            }
          />

          <Input
            label={t.settings.aboutCounter}
            maxLength={139}
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            rightSlot={
              <span className="text-[11px] text-[#6C7B6B] tabular-nums">{about.length}/139</span>
            }
          />

          <Input
            label={t.auth.phoneNumber}
            value={profile?.phone || profile?.email || ''}
            locked
            helperText={t.settings.phoneLocked}
          />

          <Button type="submit" fullWidth loading={saving}>
            {t.common.save}
          </Button>
        </form>
      </main>
    </div>
  );
};
