import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Camera, Check, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { SearchBar } from '../components/ui/SearchBar';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { groupService } from '../services/groupService';
import { profileService } from '../services/profileService';
import { storageService } from '../services/storageService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export const CreateGroup: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2>(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupAvatar, setGroupAvatar] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: () => profileService.listContacts(userId!),
    enabled: Boolean(userId),
  });

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? contacts.filter((c) => c.full_name.toLowerCase().includes(q))
      : contacts;
  }, [contacts, query]);

  const selectedProfiles = useMemo(
    () => contacts.filter((c) => selectedIds.includes(c.id)),
    [contacts, selectedIds]
  );

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file || !userId) return;
    try {
      const uploaded = await storageService.uploadFile('avatars', file, userId);
      setGroupAvatar(uploaded.url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !groupName.trim() || selectedIds.length === 0) return;
    setCreating(true);
    try {
      const { conversation } = await groupService.createGroup({
        name: groupName.trim(),
        description: groupDesc.trim(),
        avatar_url: groupAvatar,
        memberIds: selectedIds,
        creatorId: userId,
      });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      navigate(`/groups/${conversation.id}`, { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create group', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar
        onBack={() => (step === 2 ? setStep(1) : navigate('/chats/new'))}
        title={t.groups.createTitle}
        subtitle={
          step === 1
            ? `${selectedIds.length} ${t.groups.selectedCount}`
            : t.groups.groupDetailsTitle
        }
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-0 md:flex-row md:p-6">
        {step === 1 ? (
          <>
            <div className="flex flex-1 flex-col overflow-hidden bg-white shadow-sm md:rounded-2xl md:border md:border-black/5 dark:border-white/10 dark:bg-[#111B21]">
              <div className="border-b border-black/5 p-3 dark:border-white/10">
                <SearchBar
                  value={query}
                  onChange={setQuery}
                  placeholder={t.chats.searchPlaceholder}
                />
              </div>

              {selectedProfiles.length > 0 && (
                <div className="flex gap-2 overflow-x-auto border-b border-black/5 px-4 py-2.5 md:hidden dark:border-white/10">
                  {selectedProfiles.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D1E7DD] px-2.5 py-1 text-xs font-medium text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]"
                    >
                      <span>{member.full_name.split(' ')[0]}</span>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex-1 overflow-y-auto">
                {isLoading ? (
                  <SkeletonRow count={5} />
                ) : (
                  <ul className="divide-y divide-black/5 dark:divide-white/5">
                    {filteredContacts.map((contact) => {
                      const checked = selectedIds.includes(contact.id);
                      return (
                        <li key={contact.id}>
                          <button
                            type="button"
                            onClick={() => toggleMember(contact.id)}
                            className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar
                                name={contact.full_name}
                                src={contact.avatar_url}
                                size="md"
                                isOnline={contact.is_online}
                              />
                              <div className="min-w-0">
                                <p className="truncate font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                                  {contact.full_name}
                                </p>
                                <p className="truncate text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                                  {contact.about}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                                checked
                                  ? 'border-[#006D2F] bg-[#006D2F] text-white dark:border-[#25D366] dark:bg-[#25D366] dark:text-[#0B141A]'
                                  : 'border-[#6C7B6B]/40'
                              }`}
                            >
                              {checked && <Check className="h-4 w-4" />}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Desktop selected members summary panel */}
            <div className="hidden w-72 shrink-0 flex-col justify-between rounded-2xl border border-black/5 bg-white p-5 shadow-sm md:flex dark:border-white/10 dark:bg-[#111B21]">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                  {t.groups.selectMembers} ({selectedProfiles.length})
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedProfiles.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMember(m.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#D1E7DD] px-3 py-1 text-xs font-medium text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]"
                    >
                      <span>{m.full_name}</span>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
              <Button
                fullWidth
                disabled={selectedIds.length === 0}
                onClick={() => setStep(2)}
              >
                <span>{t.common.next}</span>
                <ArrowRight className="h-4 w-4 rtl:scale-x-[-1]" />
              </Button>
            </div>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                aria-label={t.common.next}
                className="fixed bottom-6 end-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg md:hidden"
              >
                <ArrowRight className="h-6 w-6 rtl:scale-x-[-1]" />
              </button>
            )}
          </>
        ) : (
          <section className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 dark:border-white/10 dark:bg-[#111B21]">
            <div className="flex justify-center">
              <div className="relative">
                <Avatar name={groupName || 'Group'} src={groupAvatar} size="xl" isGroup />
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
                  aria-label="Choose group photo"
                  className="absolute bottom-0 end-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md"
                >
                  <Camera className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={(e) => void handleCreate(e)} className="mt-6 space-y-4">
              <Input
                label={t.groups.groupNamePlaceholder}
                maxLength={50}
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Lahore Product Team"
              />
              <Input
                label={t.groups.groupDescPlaceholder}
                maxLength={139}
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="Design & engineering sync"
              />
              <Button
                type="submit"
                fullWidth
                loading={creating}
                disabled={!groupName.trim()}
              >
                {t.groups.createBtn}
              </Button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};
