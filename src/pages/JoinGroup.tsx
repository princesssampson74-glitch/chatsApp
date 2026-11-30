import React, { useState } from 'react';
import { Users } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { groupService } from '../services/groupService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export const JoinGroup: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const showToast = useToastStore((s) => s.showToast);

  const [joining, setJoining] = useState(false);

  const { data: group, isLoading, error } = useQuery({
    queryKey: ['group-invite', token],
    queryFn: () => groupService.getGroupByInviteToken(token!),
    enabled: Boolean(token),
    retry: false,
  });

  const handleJoin = async () => {
    if (!token) return;
    if (!userId) {
      navigate('/onboarding');
      return;
    }
    setJoining(true);
    try {
      const res = await groupService.joinGroupByInviteToken(token, userId);
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      navigate(res.conversationId ? `/groups/${res.conversationId}` : '/chats', {
        replace: true,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.groups.invalidInviteLink, 'error');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.groups.joinGroupTitle} backTo={userId ? '/chats' : '/onboarding'} />

      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center p-4">
        <div className="w-full rounded-2xl bg-white p-6 text-center shadow-sm dark:bg-[#111B21]">
          {isLoading ? (
            <SkeletonRow count={3} />
          ) : error || !group ? (
            <div className="space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#BA1A1A]/10 text-[#BA1A1A]">
                <Users className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                {t.groups.invalidInviteLink}
              </p>
              <Button fullWidth onClick={() => navigate(userId ? '/chats' : '/onboarding')}>
                {t.common.back}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-4">
              <Avatar name={group.name} src={group.avatar_url} size="xl" isGroup />
              <div>
                <h2 className="font-display text-xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
                  {group.name}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#006D2F] dark:text-[#25D366]">
                  {group.memberCount} {group.memberCount === 1 ? t.common.member : t.common.members}
                </p>
              </div>
              {group.description && (
                <p className="text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">{group.description}</p>
              )}
              <Button fullWidth loading={joining} onClick={() => void handleJoin()}>
                {joining ? t.groups.joiningGroup : userId ? t.groups.joinGroupBtn : t.onboarding.continuePhone}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
