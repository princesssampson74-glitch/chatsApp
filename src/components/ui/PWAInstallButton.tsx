import React, { useState } from 'react';
import { Download, ExternalLink, Laptop, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useTranslation } from '../../i18n/useTranslation';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'card' }> = ({
  variant = 'card',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const { t, lang } = useTranslation();

  if (isInstalled) return null;

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={t.common.installApp}
        title={t.common.installApp}
        className={
          variant === 'header'
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25 whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#006D2F]/30 bg-[#E7F5ED]/60 px-4 py-2.5 text-sm font-medium text-[#006D2F] transition hover:bg-[#D1E7DD]/70 dark:border-[#25D366]/35 dark:bg-[#006D2F]/20 dark:text-[#6EE7B7] dark:hover:bg-[#006D2F]/35'
        }
      >
        {isIOS ? (
          <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isIOS ? t.common.installIos : t.common.installApp}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#202C33]">
            <div className="flex items-center justify-between">
              <h3
                id="pwa-install-title"
                className="font-display text-lg font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
              >
                {t.common.installApp}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.common.close}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isInIframe ? (
              <div className="mt-3 space-y-4">
                <p className="text-sm leading-relaxed text-[#3C4A3D] dark:text-[#D1D7DB]">
                  {lang === 'ur'
                    ? 'پری ویو فریم کے اندر براؤزر ایپ انسٹال پاپ اپ کی اجازت نہیں دیتا۔ ایپ کو موبائل یا کمپیوٹر پر ڈائریکٹ انسٹال کرنے کے لیے نیچے بٹن سے نئی ٹیب میں کھولیں:'
                    : 'Your browser blocks app installation inside an embedded preview frame. Open the app in its own browser tab to install CHATS APP directly:'}
                </p>
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowGuide(false)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#006D2F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#075E54] dark:bg-[#25D366] dark:text-[#0B141A]"
                >
                  <span>{lang === 'ur' ? 'انسٹال کرنے کے لیے نئی ٹیب میں کھولیں' : 'Open Website to Install App'}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <div className="mt-3 space-y-3 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
                {isIOS ? (
                  <div className="flex items-start gap-3 rounded-xl bg-[#F0F2F5] p-3 dark:bg-[#111B21]">
                    <Share className="mt-0.5 h-5 w-5 shrink-0 text-[#006D2F] dark:text-[#25D366]" />
                    <div>
                      <p className="font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                        iPhone / iPad (Safari)
                      </p>
                      <p className="text-xs leading-relaxed">
                        {lang === 'ur' ? (
                          <>
                            سفاری کے نیچے <strong>Share</strong> بٹن پر ٹیپ کریں اور{' '}
                            <strong>Add to Home Screen</strong> منتخب کریں۔
                          </>
                        ) : (
                          <>
                            Tap the <strong>Share</strong> button in Safari&apos;s toolbar and choose{' '}
                            <strong>Add to Home Screen</strong>.
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-3 rounded-xl bg-[#F0F2F5] p-3 dark:bg-[#111B21]">
                      <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#006D2F] dark:text-[#25D366]" />
                      <div>
                        <p className="font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                          Android (Chrome)
                        </p>
                        <p className="text-xs leading-relaxed">
                          {lang === 'ur' ? (
                            <>
                              اوپر دائیں طرف براؤزر مینو <strong>⋮</strong> کھولیں اور{' '}
                              <strong>Install app</strong> یا <strong>Add to Home screen</strong> پر ٹیپ کریں۔
                            </>
                          ) : (
                            <>
                              Tap the browser menu <strong>⋮</strong> at the top right, then select{' '}
                              <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl bg-[#F0F2F5] p-3 dark:bg-[#111B21]">
                      <Laptop className="mt-0.5 h-5 w-5 shrink-0 text-[#006D2F] dark:text-[#25D366]" />
                      <div>
                        <p className="font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                          Desktop (Chrome / Edge)
                        </p>
                        <p className="text-xs leading-relaxed">
                          {lang === 'ur' ? (
                            <>
                              ایڈریس بار میں موجود <strong>Install</strong> آئیکن پر کلک کریں (یا مینو{' '}
                              <strong>⋮ → Install CHATS APP</strong> منتخب کریں)۔
                            </>
                          ) : (
                            <>
                              Click the <strong>Install</strong> icon in the address bar (or open browser menu{' '}
                              <strong>⋮ → Install CHATS APP</strong>).
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 min-h-[42px] w-full rounded-lg border border-black/10 py-2 text-sm font-medium text-[#1E1B17] hover:bg-black/5 dark:border-white/15 dark:text-[#F7F0E7]"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
