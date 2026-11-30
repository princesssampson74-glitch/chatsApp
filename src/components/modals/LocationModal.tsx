import React, { useMemo, useState } from 'react';
import { ExternalLink, LocateFixed, MapPin, Send, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { LocationPayload } from '../../types/chat';
import { buildGoogleMapsUrl } from '../../utils/chatLogic';
import { Button } from '../ui/Button';

interface LocationModalProps {
  open: boolean;
  onClose: () => void;
  onSend: (payload: LocationPayload) => Promise<void>;
}

const DEFAULT_MAPS_URL = 'https://maps.google.com/';

function extractCoordsFromMapsUrl(url: string): { lat: number; lng: number } | null {
  const match =
    url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ||
    url.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export const LocationModal: React.FC<LocationModalProps> = ({ open, onClose, onSend }) => {
  const { t } = useTranslation();
  const [placeName, setPlaceName] = useState('');
  const [mapsUrl, setMapsUrl] = useState(DEFAULT_MAPS_URL);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [sending, setSending] = useState(false);

  const previewPayload = useMemo<LocationPayload>(() => {
    const parsedFromUrl = extractCoordsFromMapsUrl(mapsUrl);
    const activeCoords = coords ?? parsedFromUrl;
    return {
      ...(activeCoords ? { lat: activeCoords.lat, lng: activeCoords.lng } : {}),
      name: placeName.trim() || 'Google Maps Location',
      url: mapsUrl.trim() || DEFAULT_MAPS_URL,
    };
  }, [coords, mapsUrl, placeName]);

  const resolvedUrl = useMemo(() => buildGoogleMapsUrl(previewPayload), [previewPayload]);

  if (!open) return null;

  const handleUseCurrentLocation = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError(t.conversation.locationGpsError);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setMapsUrl(`https://maps.google.com/?q=${lat},${lng}`);
        if (!placeName.trim()) {
          setPlaceName('My Current Location');
        }
        setLocating(false);
      },
      () => {
        setGpsError(t.conversation.locationGpsError);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlaceChange = (next: string) => {
    setPlaceName(next);
    if (!coords && (mapsUrl === DEFAULT_MAPS_URL || mapsUrl.startsWith('https://maps.google.com/?q='))) {
      setMapsUrl(
        next.trim()
          ? `https://maps.google.com/?q=${encodeURIComponent(next.trim())}`
          : DEFAULT_MAPS_URL
      );
    }
  };

  const handleUrlChange = (next: string) => {
    setMapsUrl(next);
    const parsed = extractCoordsFromMapsUrl(next);
    if (parsed) {
      setCoords(parsed);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await onSend({
        ...previewPayload,
        url: resolvedUrl,
      });
      setPlaceName('');
      setMapsUrl(DEFAULT_MAPS_URL);
      setCoords(null);
      setGpsError('');
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 md:items-center md:p-4"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl md:rounded-2xl dark:bg-[#202C33]"
      >
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-700 dark:bg-[#25D366]/15 dark:text-[#25D366]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="location-modal-title"
              className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
            >
              {t.conversation.locationModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Clean stylized map preview card */}
          <div className="relative overflow-hidden rounded-xl border border-black/10 bg-[#E7F2EC] dark:border-white/10 dark:bg-[#111B21]">
            <svg
              viewBox="0 0 400 130"
              className="h-32 w-full object-cover"
              aria-hidden="true"
            >
              <rect width="400" height="130" className="fill-[#E7F2EC] dark:fill-[#132229]" />
              <path
                d="M0 32 L400 58 M0 96 L400 72 M85 0 L125 130 M265 0 L235 130"
                className="stroke-white/80 dark:stroke-white/10"
                strokeWidth="8"
                fill="none"
              />
              <path
                d="M0 64 L400 64 M185 0 L185 130"
                className="stroke-[#CFE5D9] dark:stroke-white/15"
                strokeWidth="12"
                fill="none"
              />
              <circle cx="200" cy="64" r="22" className="fill-[#006D2F]/15 dark:fill-[#25D366]/20" />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#006D2F] text-white shadow-md dark:bg-[#25D366] dark:text-[#0B141A]">
                <MapPin className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-black/5 bg-white/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1F2C34]/90">
              <span className="truncate font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                {previewPayload.name}
              </span>
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#006D2F] hover:underline dark:text-[#25D366]"
              >
                <span>{t.conversation.openInMaps}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            loading={locating}
            onClick={handleUseCurrentLocation}
          >
            <LocateFixed className="h-4 w-4 text-[#006D2F] dark:text-[#25D366]" aria-hidden="true" />
            <span>
              {locating ? t.conversation.locationFetchingGps : t.conversation.useMyLocation}
            </span>
          </Button>

          {gpsError && (
            <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              {gpsError}
            </p>
          )}

          <div className="space-y-3">
            <div>
              <label
                htmlFor="location-place-input"
                className="mb-1.5 block text-xs font-medium text-[#3C4A3D] dark:text-[#D1D7DB]"
              >
                {t.conversation.locationPlaceLabel}
              </label>
              <input
                id="location-place-input"
                type="text"
                value={placeName}
                onChange={(e) => handlePlaceChange(e.target.value)}
                placeholder={t.conversation.locationSearchPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:border-[#006D2F] focus:outline-none dark:border-white/15 dark:bg-[#111B21] dark:text-[#F7F0E7]"
              />
            </div>

            <div>
              <label
                htmlFor="location-url-input"
                className="mb-1.5 block text-xs font-medium text-[#3C4A3D] dark:text-[#D1D7DB]"
              >
                {t.conversation.locationMapLinkLabel}
              </label>
              <input
                id="location-url-input"
                type="url"
                dir="ltr"
                value={mapsUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder={DEFAULT_MAPS_URL}
                className="min-h-[44px] w-full rounded-xl border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:border-[#006D2F] focus:outline-none dark:border-white/15 dark:bg-[#111B21] dark:text-[#F7F0E7]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-black/10 px-5 py-3.5 dark:border-white/10">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" loading={sending}>
            <Send className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
            <span>{t.conversation.sendLocationBtn}</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
