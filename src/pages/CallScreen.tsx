import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { useTranslation } from '../i18n/useTranslation';
import { callService, useCallStore, type CallType } from '../services/callService';
import { profileService } from '../services/profileService';
import { formatDurationSeconds } from '../utils/chatLogic';

export const CallScreen: React.FC = () => {
  const { userId: targetUserId } = useParams<{ userId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const callTypeParam: CallType = searchParams.get('type') === 'video' ? 'video' : 'voice';
  const isIncomingParam = searchParams.get('incoming') === '1';

  const status = useCallStore((s) => s.status);
  const callType = useCallStore((s) => s.callType);
  const peerUser = useCallStore((s) => s.peerUser);
  const muted = useCallStore((s) => s.muted);
  const speaker = useCallStore((s) => s.speaker);
  const cameraOff = useCallStore((s) => s.cameraOff);
  const elapsedSeconds = useCallStore((s) => s.elapsedSeconds);
  const localStream = useCallStore((s) => s.localStream);
  const remoteStream = useCallStore((s) => s.remoteStream);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const startedRef = useRef(false);

  const { data: fetchedContact } = useQuery({
    queryKey: ['contact', targetUserId],
    queryFn: () => profileService.getProfile(targetUserId!),
    enabled: Boolean(targetUserId),
  });

  useEffect(() => {
    if (!targetUserId || isIncomingParam || startedRef.current) return;
    if (!fetchedContact) return;
    const current = useCallStore.getState();
    if (current.status === 'idle' || current.status === 'ended' || current.status === 'declined') {
      startedRef.current = true;
      void callService.startOutgoingCall(
        {
          id: fetchedContact.id,
          full_name: fetchedContact.full_name,
          avatar_url: fetchedContact.avatar_url,
        },
        callTypeParam
      );
    }
  }, [targetUserId, fetchedContact, callTypeParam, isIncomingParam]);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    return () => {
      if (useCallStore.getState().status !== 'idle') {
        callService.endCall(true);
        callService.resetCallState();
      }
    };
  }, []);

  const displayPeer = peerUser ??
    (fetchedContact
      ? {
          id: fetchedContact.id,
          full_name: fetchedContact.full_name,
          avatar_url: fetchedContact.avatar_url,
        }
      : { id: targetUserId || '', full_name: 'Contact', avatar_url: null });

  const activeType = status === 'idle' ? callTypeParam : callType;
  const isEnded = status === 'ended' || status === 'declined';

  const statusText =
    status === 'connected'
      ? formatDurationSeconds(elapsedSeconds)
      : status === 'declined'
        ? t.calls.declined
        : status === 'ended'
          ? t.calls.ended
          : t.calls.ringing;

  const handleEndOrBack = () => {
    if (!isEnded) {
      callService.endCall(true);
    }
    callService.resetCallState();
    navigate(-1);
  };

  return (
    <div
      data-testid="call-screen"
      data-call-type={activeType}
      data-call-status={status}
      className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-[#0B141A] text-white"
    >
      {/* Video Backdrop when Video Call */}
      {activeType === 'video' && remoteStream && (
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Subtle atmospheric overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-[#075E54]/20 to-black/75" />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-5">
        <button
          type="button"
          onClick={handleEndOrBack}
          aria-label={t.common.back}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-5 w-5 rtl:scale-x-[-1]" />
        </button>
        <span className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-white/90">
          {activeType === 'video' ? t.calls.videoCall : t.calls.voiceCall}
        </span>
        <div className="w-11" />
      </header>

      {/* Center Contact State */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        {(!remoteStream || activeType !== 'video') && (
          <div className="rounded-full ring-4 ring-[#25D366]/30">
            <Avatar
              name={displayPeer.full_name}
              src={displayPeer.avatar_url}
              size="xl"
            />
          </div>
        )}
        <h1 className="mt-5 font-display text-2xl font-bold text-white">
          {displayPeer.full_name}
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#25D366] tabular-nums">
          {statusText}
        </p>

        {isEnded && (
          <div className="mt-6">
            <Button variant="primary" onClick={handleEndOrBack}>
              {t.calls.callEndedBack}
            </Button>
          </div>
        )}
      </main>

      {/* Local PiP Video */}
      {activeType === 'video' && !isEnded && localStream && !cameraOff && (
        <div className="absolute bottom-28 end-4 z-20 h-36 w-24 overflow-hidden rounded-2xl border-2 border-white/30 bg-black shadow-2xl sm:h-44 sm:w-32">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Call Controls Bar */}
      <footer className="relative z-10 pb-8 pt-4">
        <div className="mx-auto flex max-w-md items-center justify-center gap-3 px-4 sm:gap-4">
          <button
            type="button"
            onClick={() => callService.toggleMute()}
            aria-label={muted ? t.calls.unmute : t.calls.mute}
            title={muted ? t.calls.unmute : t.calls.mute}
            className={`flex h-13 w-13 flex-col items-center justify-center rounded-full transition ${
              muted ? 'bg-white text-[#0B141A]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          {activeType === 'video' && (
            <>
              <button
                type="button"
                onClick={() => callService.toggleCamera()}
                aria-label={cameraOff ? t.calls.cameraOn : t.calls.cameraOff}
                title={cameraOff ? t.calls.cameraOn : t.calls.cameraOff}
                className={`flex h-13 w-13 items-center justify-center rounded-full transition ${
                  cameraOff ? 'bg-white text-[#0B141A]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cameraOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={() => void callService.flipCamera()}
                aria-label={t.calls.flipCamera}
                title={t.calls.flipCamera}
                className="flex h-13 w-13 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => callService.toggleSpeaker()}
            aria-label={t.calls.speaker}
            title={t.calls.speaker}
            className={`flex h-13 w-13 items-center justify-center rounded-full transition ${
              speaker ? 'bg-white/25 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            {speaker ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={handleEndOrBack}
            aria-label={t.calls.endCall}
            title={t.calls.endCall}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#BA1A1A] text-white shadow-lg transition hover:bg-red-700"
          >
            <PhoneOff className="h-6 w-6" />
          </button>
        </div>
      </footer>
    </div>
  );
};
