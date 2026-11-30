import React from 'react';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/useTranslation';
import { callService, useCallStore } from '../../services/callService';
import { Avatar } from '../ui/Avatar';

export const IncomingCallModal: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const status = useCallStore((s) => s.status);
  const direction = useCallStore((s) => s.direction);
  const callType = useCallStore((s) => s.callType);
  const peerUser = useCallStore((s) => s.peerUser);

  if (
    status !== 'ringing' ||
    direction !== 'incoming' ||
    !peerUser ||
    location.pathname.startsWith('/call/')
  ) {
    return null;
  }

  const handleAccept = async () => {
    await callService.acceptIncomingCall();
    navigate(`/call/${peerUser.id}?type=${callType}&incoming=1`);
  };

  const handleDecline = () => {
    callService.declineCall();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={callType === 'video' ? t.calls.incomingVideo : t.calls.incomingVoice}
      className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-2xl border border-white/10 bg-[#1F2C34] p-4 text-white shadow-2xl"
    >
      <div className="flex items-center gap-3.5">
        <Avatar name={peerUser.full_name} src={peerUser.avatar_url} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold">{peerUser.full_name}</p>
          <p className="text-xs text-[#25D366]">
            {callType === 'video' ? t.calls.incomingVideo : t.calls.incomingVoice}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleDecline}
          aria-label={t.calls.decline}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#BA1A1A] px-4 text-sm font-semibold text-white hover:bg-red-700"
        >
          <PhoneOff className="h-4 w-4" />
          <span>{t.calls.decline}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleAccept()}
          aria-label={t.calls.accept}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-semibold text-[#0B141A] hover:bg-[#1EC05B]"
        >
          {callType === 'video' ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
          <span>{t.calls.accept}</span>
        </button>
      </div>
    </div>
  );
};
