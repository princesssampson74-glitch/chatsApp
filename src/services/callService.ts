import { create } from 'zustand';
import { isSupabaseActive, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

export type CallType = 'voice' | 'video';
export type CallStatus = 'idle' | 'ringing' | 'connected' | 'ended' | 'declined';

export interface CallPeer {
  id: string;
  full_name: string;
  avatar_url: string | null;
}

export interface CallSignalPayload {
  kind: 'offer' | 'answer' | 'ice' | 'decline' | 'hangup';
  callId: string;
  callType: CallType;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

interface CallState {
  status: CallStatus;
  direction: 'outgoing' | 'incoming' | null;
  callId: string | null;
  callType: CallType;
  peerUser: CallPeer | null;
  muted: boolean;
  speaker: boolean;
  cameraOff: boolean;
  facingMode: 'user' | 'environment';
  elapsedSeconds: number;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  incomingOffer: RTCSessionDescriptionInit | null;
}

const initialState: CallState = {
  status: 'idle',
  direction: null,
  callId: null,
  callType: 'voice',
  peerUser: null,
  muted: false,
  speaker: true,
  cameraOff: false,
  facingMode: 'user',
  elapsedSeconds: 0,
  localStream: null,
  remoteStream: null,
  incomingOffer: null,
};

export const useCallStore = create<CallState>(() => ({ ...initialState }));

type SignalSender = (targetUserId: string, signal: CallSignalPayload) => void;
let customSignalSender: SignalSender | null = null;
let peerConnection: RTCPeerConnection | null = null;
let timerInterval: number | null = null;
let pendingIceCandidates: RTCIceCandidateInit[] = [];

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function registerCallSignalSender(sender: SignalSender | null) {
  customSignalSender = sender;
}

function dispatchSignal(targetUserId: string, signal: CallSignalPayload) {
  if (customSignalSender) {
    customSignalSender(targetUserId, signal);
    return;
  }
  if (isSupabaseActive() && supabase) {
    const auth = useAuthStore.getState();
    const channel = supabase.channel('call_signal');
    void channel.send({
      type: 'broadcast',
      event: 'call:signal',
      payload: {
        targetUserId,
        fromUserId: auth.userId,
        fromName: auth.profile?.full_name || 'User',
        fromAvatar: auth.profile?.avatar_url ?? null,
        signal,
      },
    });
  }
}

function stopTimer() {
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  stopTimer();
  useCallStore.setState({ elapsedSeconds: 0 });
  timerInterval = window.setInterval(() => {
    useCallStore.setState((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
  }, 1000);
}

function stopStreamsAndPeer() {
  stopTimer();
  pendingIceCandidates = [];
  const { localStream } = useCallStore.getState();
  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
  }
  if (peerConnection) {
    peerConnection.onicecandidate = null;
    peerConnection.ontrack = null;
    peerConnection.onconnectionstatechange = null;
    peerConnection.close();
    peerConnection = null;
  }
}

async function acquireMedia(callType: CallType, facingMode: 'user' | 'environment'): Promise<MediaStream | null> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === 'video' ? { facingMode } : false,
    });
  } catch {
    if (callType === 'video') {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch {
        return null;
      }
    }
    return null;
  }
}

function createPeerConnection(targetUserId: string, callId: string, callType: CallType): RTCPeerConnection {
  const pc = new RTCPeerConnection(RTC_CONFIG);

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      dispatchSignal(targetUserId, {
        kind: 'ice',
        callId,
        callType,
        candidate: event.candidate.toJSON(),
      });
    }
  };

  pc.ontrack = (event) => {
    const [stream] = event.streams;
    if (stream) {
      useCallStore.setState({ remoteStream: stream, status: 'connected' });
      startTimer();
    }
  };

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'connected') {
      useCallStore.setState({ status: 'connected' });
      if (timerInterval === null) startTimer();
    } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
      const curr = useCallStore.getState();
      if (curr.callId === callId && curr.status === 'connected') {
        callService.endCall(false);
      }
    }
  };

  return pc;
}

export const callService = {
  async startOutgoingCall(peer: CallPeer, callType: CallType): Promise<void> {
    stopStreamsAndPeer();
    const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    useCallStore.setState({
      ...initialState,
      status: 'ringing',
      direction: 'outgoing',
      callId,
      callType,
      peerUser: peer,
      cameraOff: callType !== 'video',
    });

    const localStream = await acquireMedia(callType, 'user');
    if (useCallStore.getState().callId !== callId) {
      localStream?.getTracks().forEach((t) => t.stop());
      return;
    }

    useCallStore.setState({ localStream });

    if (typeof RTCPeerConnection !== 'undefined') {
      const pc = createPeerConnection(peer.id, callId, callType);
      peerConnection = pc;

      if (localStream) {
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      } else {
        pc.addTransceiver('audio', { direction: 'recvonly' });
        if (callType === 'video') {
          pc.addTransceiver('video', { direction: 'recvonly' });
        }
      }

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      dispatchSignal(peer.id, {
        kind: 'offer',
        callId,
        callType,
        sdp: offer,
      });
    }
  },

  async acceptIncomingCall(): Promise<void> {
    const state = useCallStore.getState();
    if (!state.peerUser || !state.callId || state.direction !== 'incoming') return;

    const { peerUser, callId, callType, incomingOffer } = state;
    const localStream = await acquireMedia(callType, 'user');
    useCallStore.setState({
      localStream,
      status: 'connected',
      cameraOff: callType !== 'video',
    });
    startTimer();

    if (typeof RTCPeerConnection !== 'undefined' && incomingOffer) {
      const pc = createPeerConnection(peerUser.id, callId, callType);
      peerConnection = pc;

      if (localStream) {
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      }
      await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
      for (const candidate of pendingIceCandidates) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceCandidates = [];
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      dispatchSignal(peerUser.id, {
        kind: 'answer',
        callId,
        callType,
        sdp: answer,
      });
    }
  },

  declineCall(): void {
    const state = useCallStore.getState();
    if (state.peerUser && state.callId) {
      dispatchSignal(state.peerUser.id, {
        kind: 'decline',
        callId: state.callId,
        callType: state.callType,
      });
    }
    stopStreamsAndPeer();
    useCallStore.setState({ ...initialState });
  },

  endCall(notifyPeer: boolean = true): void {
    const state = useCallStore.getState();
    if (notifyPeer && state.peerUser && state.callId) {
      dispatchSignal(state.peerUser.id, {
        kind: 'hangup',
        callId: state.callId,
        callType: state.callType,
      });
    }
    stopStreamsAndPeer();
    useCallStore.setState({
      status: 'ended',
      localStream: null,
      remoteStream: null,
    });
  },

  resetCallState(): void {
    stopStreamsAndPeer();
    useCallStore.setState({ ...initialState });
  },

  toggleMute(): void {
    const state = useCallStore.getState();
    const nextMuted = !state.muted;
    state.localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    useCallStore.setState({ muted: nextMuted });
  },

  toggleSpeaker(): void {
    useCallStore.setState((s) => ({ speaker: !s.speaker }));
  },

  toggleCamera(): void {
    const state = useCallStore.getState();
    const nextOff = !state.cameraOff;
    state.localStream?.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    useCallStore.setState({ cameraOff: nextOff });
  },

  async flipCamera(): Promise<void> {
    const state = useCallStore.getState();
    if (state.callType !== 'video') return;
    const nextFacing = state.facingMode === 'user' ? 'environment' : 'user';
    useCallStore.setState({ facingMode: nextFacing });

    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: nextFacing },
      });
      const newTrack = nextStream.getVideoTracks()[0];
      if (!newTrack) return;

      const oldStream = useCallStore.getState().localStream;
      if (oldStream) {
        oldStream.getVideoTracks().forEach((t) => {
          t.stop();
          oldStream.removeTrack(t);
        });
        oldStream.addTrack(newTrack);
      }

      if (peerConnection) {
        const sender = peerConnection.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          await sender.replaceTrack(newTrack);
        }
      }
      useCallStore.setState({
        localStream: oldStream ?? nextStream,
        cameraOff: false,
      });
    } catch {
      // Camera flip unsupported on single-cam device
    }
  },

  async handleIncomingSignal(payload: {
    fromUserId: string;
    fromName: string;
    fromAvatar: string | null;
    signal: CallSignalPayload;
  }): Promise<void> {
    const { fromUserId, fromName, fromAvatar, signal } = payload;
    const state = useCallStore.getState();

    if (signal.kind === 'offer') {
      if (state.status === 'ringing' || state.status === 'connected') {
        // Busy: decline incoming overlap
        dispatchSignal(fromUserId, {
          kind: 'decline',
          callId: signal.callId,
          callType: signal.callType,
        });
        return;
      }
      pendingIceCandidates = [];
      useCallStore.setState({
        ...initialState,
        status: 'ringing',
        direction: 'incoming',
        callId: signal.callId,
        callType: signal.callType,
        peerUser: { id: fromUserId, full_name: fromName, avatar_url: fromAvatar },
        incomingOffer: signal.sdp ?? null,
      });
      return;
    }

    if (state.callId !== signal.callId) return;

    if (signal.kind === 'answer' && signal.sdp && peerConnection) {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      for (const candidate of pendingIceCandidates) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceCandidates = [];
      useCallStore.setState({ status: 'connected' });
      if (timerInterval === null) startTimer();
    } else if (signal.kind === 'ice' && signal.candidate) {
      if (peerConnection && peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
      } else {
        pendingIceCandidates.push(signal.candidate);
      }
    } else if (signal.kind === 'decline') {
      stopStreamsAndPeer();
      useCallStore.setState({ status: 'declined', localStream: null, remoteStream: null });
    } else if (signal.kind === 'hangup') {
      stopStreamsAndPeer();
      useCallStore.setState({ status: 'ended', localStream: null, remoteStream: null });
    }
  },
};
