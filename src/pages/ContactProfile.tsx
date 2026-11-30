import React, { useMemo, useState } from 'react';
import { Ban, MessageSquare, Phone, Video } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { conversationService } from '../services/conversationService';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
import { formatLastSeen } from '../utils/chatLogic';

export const ContactProfile: React.FC = () => {
  const { userId: targetUserId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, lang } = useTranslation();
  const currentUserId = useAuthStore((s) => s.userId);

  const [confirmBlock, setConfirmBlock] = useState(false);

  const { data: contact, isLoading } = useQuery({
    queryKey: ['contact', targetUserId],
    queryFn: () => profileService.getProfile(targetUserId!),
    enabled: Boolean(targetUserId),
  });

  const { data: blockedList = [] } = useQuery({
    queryKey: ['blocked-users'],
    queryFn: () => profileService.listBlockedUsers(currentUserId!),
    enabled: Boolean(currentUserId),
  });

  const isBlocked = useMemo(
    () => blockedList.some((b) => b.id === targetUserId),
    [blockedList, targetUserId]
  );

  const handleMessage = async () => {
    if (!currentUserId || !targetUserId) return;
    const conv = await conversationService.openOrCreateDirectConversation(
      currentUserId,
      targetUserId
    );
    navigate(`/chats/${conv.id}`);
  };

  const handleBlockConfirm = async () => {
    if (!currentUserId || !targetUserId) return;
    if (isBlocked) {
      await profileService.unblockUser(currentUserId, targetUserId);
      await queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
      setConfirmBlock(false);
    } else {
      await profileService.blockUser(currentUserId, targetUserId);
      await queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
      setConfirmBlock(false);
      navigate('/chats');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={contact?.full_name || t.chats.contacts} backTo="/chats" />

      <main className="mx-auto w-full max-w-[480px] flex-1 space-y-4 p-4">
        {isLoading || !contact ? (
          <div className="rounded-2xl bg-white p-4 dark:bg-[#111B21]">
            <SkeletonRow count={3} />
          </div>
        ) : (
          <>
            <section className="flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm dark:bg-[#111B21]">
              <Avatar
                name={contact.full_name}
                src={contact.avatar_url}
                size="xl"
                isOnline={contact.is_online}
              />
              <h2 className="mt-4 font-display text-xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
                {contact.full_name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#006D2F] dark:text-[#25D366]">
                {formatLastSeen(contact.is_online, contact.last_seen_at, lang)}
              </p>

              <div className="mt-5 grid w-full grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => void handleMessage()}
                  className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-black/10 text-xs font-medium text-[#006D2F] hover:bg-[#F5F6F6] dark:border-white/10 dark:text-[#25D366] dark:hover:bg-[#202C33]"
                >
                  <MessageSquare className="h-5 w-5" />
                  <span>{t.contactProfile.messageBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/call/${contact.id}?type=voice`)}
                  className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-black/10 text-xs font-medium text-[#006D2F] hover:bg-[#F5F6F6] dark:border-white/10 dark:text-[#25D366] dark:hover:bg-[#202C33]"
                >
                  <Phone className="h-5 w-5" />
                  <span>{t.contactProfile.callBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/call/${contact.id}?type=video`)}
                  className="flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border border-black/10 text-xs font-medium text-[#006D2F] hover:bg-[#F5F6F6] dark:border-white/10 dark:text-[#25D366] dark:hover:bg-[#202C33]"
                >
                  <Video className="h-5 w-5" />
                  <span>{t.contactProfile.videoBtn}</span>
                </button>
              </div>
            </section>

            <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
              <div>
                <p className="text-xs font-semibold text-[#6C7B6B] dark:text-[#8696A0]">
                  {t.contactProfile.aboutSection}
                </p>
                <p className="mt-1 text-sm text-[#1E1B17] dark:text-[#F7F0E7]">{contact.about}</p>
              </div>
              <div className="border-t border-black/5 pt-3 dark:border-white/10">
                <p className="text-xs font-semibold text-[#6C7B6B] dark:text-[#8696A0]">
                  {t.contactProfile.phoneSection}
                </p>
                {contact.phone && (
                  <p dir="ltr" className="mt-1 text-sm text-[#1E1B17] dark:text-[#F7F0E7]">
                    {contact.phone}
                  </p>
                )}
                {contact.email && (
                  <p className="mt-0.5 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
                    {contact.email}
                  </p>
                )}
              </div>
            </section>

            <Button
              variant="destructive"
              fullWidth
              onClick={() => setConfirmBlock(true)}
            >
              <Ban className="h-4 w-4" />
              <span>
                {isBlocked ? t.contactProfile.unblockUser : t.contactProfile.blockUser}{' '}
                {contact.full_name}
              </span>
            </Button>
          </>
        )}
      </main>

      {confirmBlock && contact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
            <h3 className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
              {isBlocked ? t.contactProfile.unblockUser : t.contactProfile.blockUser}{' '}
              {contact.full_name}?
            </h3>
            <p className="mt-2 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
              {t.contactProfile.blockConfirm}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmBlock(false)}>
                {t.common.cancel}
              </Button>
              <Button variant="destructive" onClick={() => void handleBlockConfirm()}>
                {isBlocked ? t.contactProfile.unblockUser : t.contactProfile.blockUser}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
