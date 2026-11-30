import React, { useMemo, useRef, useState } from 'react';
import { Camera, Check, Copy, Edit2, Link2, LogOut, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { groupService } from '../services/groupService';
import { messageService } from '../services/messageService';
import { profileService } from '../services/profileService';
import { storageService } from '../services/storageService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export const GroupInfo: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const showToast = useToastStore((s) => s.showToast);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [generatingLink, setGeneratingLink] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const { data: group, isLoading } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => groupService.getGroupDetail(groupId!),
    enabled: Boolean(groupId),
  });

  const { data: msgData } = useQuery({
    queryKey: ['messages', group?.conversation_id],
    queryFn: () => messageService.getMessages(group!.conversation_id),
    enabled: Boolean(group?.conversation_id),
  });

  const { data: allContacts = [] } = useQuery({
    queryKey: ['contacts'],
    queryFn: () => profileService.listContacts(userId!),
    enabled: Boolean(userId && addModalOpen),
  });

  const isAdmin = useMemo(
    () => Boolean(group?.members.some((m) => m.user_id === userId && m.is_admin)),
    [group, userId]
  );

  const sharedMedia = useMemo(
    () =>
      (msgData?.messages ?? []).filter(
        (m) => !m.is_deleted_for_all && m.type === 'image' && m.media_url
      ),
    [msgData]
  );

  const addableContacts = useMemo(() => {
    if (!group) return [];
    const existingIds = new Set(group.members.map((m) => m.user_id));
    return allContacts.filter((c) => !existingIds.has(c.id));
  }, [allContacts, group]);

  const handleSaveName = async () => {
    if (!group || !nameDraft.trim()) return;
    await groupService.updateGroup(group.id, { name: nameDraft.trim() });
    setEditingName(false);
    await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    await queryClient.invalidateQueries({ queryKey: ['conversations'] });
  };

  const handleAvatarChange = async (file: File | undefined) => {
    if (!file || !userId || !group || !isAdmin) return;
    try {
      const uploaded = await storageService.uploadFile('avatars', file, userId);
      await groupService.updateGroup(group.id, { avatar_url: uploaded.url });
      await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleAddMember = async (targetUserId: string) => {
    if (!group) return;
    await groupService.addMembers(group.id, [targetUserId]);
    setAddModalOpen(false);
    await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    await queryClient.invalidateQueries({ queryKey: ['messages', group.conversation_id] });
  };

  const handleToggleAdmin = async (targetUserId: string, nextAdmin: boolean) => {
    if (!group) return;
    await groupService.setMemberAdmin(group.id, targetUserId, nextAdmin);
    await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
  };

  const handleRemoveMember = async (targetUserId: string) => {
    if (!group) return;
    await groupService.removeOrExitMember(group.id, targetUserId);
    if (targetUserId === userId) {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      navigate('/chats', { replace: true });
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['group', groupId] });
  };

  const handleGenerateInviteLink = async () => {
    if (!group) return;
    setGeneratingLink(true);
    try {
      const token = await groupService.getOrCreateInviteToken(group.id);
      const url = `${window.location.origin}/join/${token}`;
      setInviteUrl(url);
      await navigator.clipboard.writeText(url).catch(() => {});
      showToast(t.groups.inviteLinkCopied, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate invite link', 'error');
    } finally {
      setGeneratingLink(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.groups.groupInfoTitle} backTo={group?.conversation_id ? `/groups/${group.conversation_id}` : '/chats'} />

      <main className="mx-auto w-full max-w-xl flex-1 space-y-4 p-4">
        {isLoading || !group ? (
          <div className="rounded-2xl bg-white p-4 dark:bg-[#111B21]">
            <SkeletonRow count={4} />
          </div>
        ) : (
          <>
            {/* Group Header Card */}
            <section className="flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm dark:bg-[#111B21]">
              <div className="relative">
                <Avatar name={group.name} src={group.avatar_url} size="xl" isGroup />
                {isAdmin && (
                  <>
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
                      aria-label="Change group photo"
                      className="absolute bottom-0 end-0 flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md"
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {editingName ? (
                <div className="mt-4 flex w-full max-w-xs items-center gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-lg border border-[#006D2F] px-3 text-sm dark:bg-[#202C33] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveName()}
                    aria-label={t.common.save}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#006D2F] text-white"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
                    {group.name}
                  </h2>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(group.name);
                        setEditingName(true);
                      }}
                      aria-label={t.groups.editGroupName}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}

              <p className="mt-1 text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                {group.members.length} {t.common.members}
              </p>
              {group.description && (
                <p className="mt-3 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
                  {group.description}
                </p>
              )}
            </section>

            {/* Shared Media */}
            <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6C7B6B] dark:text-[#8696A0]">
                {t.groups.sharedMedia}
              </h3>
              {sharedMedia.length === 0 ? (
                <p className="mt-2 text-sm text-[#6C7B6B] dark:text-[#8696A0]">
                  {t.groups.noSharedMedia}
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {sharedMedia.slice(0, 8).map((m) => (
                    <img
                      key={m.id}
                      src={m.media_url!}
                      alt={m.content || t.chats.photoLabel}
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Invite Link */}
            <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#075E54]/10 text-[#075E54] dark:bg-[#25D366]/15 dark:text-[#25D366]">
                    <Link2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                    {t.groups.joinGroupTitle}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  loading={generatingLink}
                  onClick={() => void handleGenerateInviteLink()}
                >
                  {t.groups.inviteLinkBtn}
                </Button>
              </div>

              {inviteUrl && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#FFF8F1] px-3 py-2 dark:border-white/10 dark:bg-[#202C33]">
                  <span dir="ltr" className="min-w-0 flex-1 truncate text-xs text-[#1E1B17] dark:text-[#F7F0E7]">
                    {inviteUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(inviteUrl).catch(() => {});
                      showToast(t.groups.inviteLinkCopied, 'success');
                    }}
                    aria-label={t.groups.copyLink}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-[#006D2F] px-3 text-xs font-semibold text-white dark:bg-[#25D366] dark:text-[#0B141A]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t.groups.copyLink}</span>
                  </button>
                </div>
              )}
            </section>

            {/* Members list */}
            <section className="rounded-2xl bg-white shadow-sm dark:bg-[#111B21]">
              <div className="flex items-center justify-between border-b border-black/5 px-5 py-3.5 dark:border-white/10">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6C7B6B] dark:text-[#8696A0]">
                  {group.members.length} {t.common.members}
                </h3>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#006D2F] hover:bg-[#006D2F]/10 dark:text-[#25D366]"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{t.groups.addMembers}</span>
                  </button>
                )}
              </div>

              <ul className="divide-y divide-black/5 dark:divide-white/5">
                {group.members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        member.user_id !== userId && navigate(`/contacts/${member.user_id}`)
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 text-start"
                    >
                      <Avatar
                        name={member.profile.full_name}
                        src={member.profile.avatar_url}
                        size="sm"
                        isOnline={member.profile.is_online}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                          {member.user_id === userId ? t.common.you : member.profile.full_name}
                        </p>
                        <p className="truncate text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                          {member.profile.about}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {member.is_admin && (
                        <span className="rounded bg-[#D1E7DD] px-2 py-0.5 text-[11px] font-semibold text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]">
                          {t.common.admin}
                        </span>
                      )}
                      {isAdmin && member.user_id !== userId && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleToggleAdmin(member.user_id, !member.is_admin)}
                            aria-label={
                              member.is_admin ? t.groups.removeAdmin : t.groups.makeAdmin
                            }
                            title={member.is_admin ? t.groups.removeAdmin : t.groups.makeAdmin}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[#075E54] hover:bg-black/5 dark:text-[#25D366]"
                          >
                            <Shield className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveMember(member.user_id)}
                            aria-label={t.groups.removeFromGroup}
                            title={t.groups.removeFromGroup}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[#BA1A1A] hover:bg-[#BA1A1A]/10 dark:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Exit group */}
            <Button
              variant="destructive"
              fullWidth
              onClick={() => setConfirmExit(true)}
            >
              <LogOut className="h-4 w-4" />
              <span>{t.conversation.exitGroup}</span>
            </Button>
          </>
        )}
      </main>

      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                {t.groups.addMembers}
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label={t.common.close}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {addableContacts.length === 0 ? (
                <p className="py-4 text-center text-sm text-[#6C7B6B]">{t.chats.noSearchResults}</p>
              ) : (
                addableContacts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void handleAddMember(c.id)}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 py-2 text-start hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                  >
                    <Avatar name={c.full_name} src={c.avatar_url} size="sm" />
                    <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                      {c.full_name}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {confirmExit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
            <p className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.groups.exitConfirm}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmExit(false)}>
                {t.common.cancel}
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirmExit(false);
                  if (userId) void handleRemoveMember(userId);
                }}
              >
                {t.conversation.exitGroup}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
