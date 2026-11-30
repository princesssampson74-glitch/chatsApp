import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { PendingMediaItem } from '../../types/chat';
import { Button } from '../ui/Button';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (item: PendingMediaItem) => void;
  onFallbackDeviceUpload: () => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  open,
  onClose,
  onCapture,
  onFallbackDeviceUpload,
}) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setCameraError(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(true);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (active) setCameraError(true);
      }
    };

    void startCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  if (!open) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const name = `camera-${Date.now()}.jpg`;
        const file = new File([blob], name, { type: 'image/jpeg' });
        onCapture({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          type: 'image',
          name,
          size: file.size,
          mimeType: 'image/jpeg',
          caption: '',
        });
        onClose();
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.cameraModal.title}
      className="fixed inset-0 z-50 flex flex-col bg-[#0B141A] text-white"
    >
      <div className="flex h-14 items-center justify-between px-4">
        <span className="font-display text-base font-semibold">{t.cameraModal.title}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center p-4">
        {cameraError ? (
          <div className="max-w-sm space-y-4 rounded-2xl bg-[#1F2C34] p-6 text-center">
            <Camera className="mx-auto h-10 w-10 text-[#25D366]" aria-hidden="true" />
            <p className="text-sm text-white/85">{t.cameraModal.cameraUnavailable}</p>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                onClose();
                onFallbackDeviceUpload();
              }}
            >
              <Upload className="h-4 w-4" />
              <span>{t.cameraModal.fallbackUpload}</span>
            </Button>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-[70vh] w-full max-w-lg rounded-2xl bg-black object-cover shadow-xl"
          />
        )}
      </div>

      {!cameraError && (
        <div className="flex items-center justify-center gap-6 pb-8 pt-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onFallbackDeviceUpload();
            }}
            aria-label={t.cameraModal.fallbackUpload}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <Upload className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleCapture}
            aria-label={t.cameraModal.capture}
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[#25D366] text-white shadow-lg hover:bg-[#1EC05B]"
          >
            <Camera className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  );
};
