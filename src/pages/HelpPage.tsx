import React, { useState } from 'react';
import { ChevronDown, Mail } from 'lucide-react';
import { AppBar } from '../components/layout/AppBar';
import { useTranslation } from '../i18n/useTranslation';

export const HelpPage: React.FC = () => {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.help.title} backTo="/settings" />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4 pb-8">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-[#111B21]">
          <div className="border-b border-black/5 px-5 py-3.5 dark:border-white/10">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#006D2F] dark:text-[#25D366]">
              {t.help.faqTitle}
            </h2>
          </div>

          <div className="divide-y divide-black/5 dark:divide-white/5">
            {t.help.faqs.map((item, idx) => {
              const expanded = openIndex === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenIndex(expanded ? null : idx)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3 text-start hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]"
                  >
                    <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6C7B6B] transition-transform dark:text-[#8696A0] ${
                        expanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <div className="bg-[#FFF8F1]/60 px-5 pb-4 pt-1 text-sm leading-relaxed text-[#3C4A3D] dark:bg-[#0B141A]/50 dark:text-[#D1D7DB]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
          <h2 className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
            {t.help.contactSupport}
          </h2>
          <p className="mt-1 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
            {t.help.contactSupportDesc}
          </p>
          <a
            href="mailto:support@verdant.app?subject=Verdant%20Messenger%20Support"
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#006D2F] px-4 text-sm font-semibold text-white transition hover:bg-[#075E54] dark:bg-[#25D366] dark:text-[#0B141A]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{t.help.supportEmailBtn}</span>
          </a>
        </section>
      </main>
    </div>
  );
};
