import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { useToastStore } from '../store/toastStore';

export const OtpVerification: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const phone = searchParams.get('phone') || '';
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.showToast);

  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!phone) {
      navigate('/login/phone', { replace: true });
    }
  }, [phone, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 && index + i < 6; i++) {
        next[index + i] = clean[i] ?? '';
      }
      setDigits(next);
      const focusIdx = Math.min(5, index + clean.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setError('');
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length < 6) {
      setError(t.auth.invalidOtp);
      return;
    }
    setLoading(true);
    setError('');
    try {
      await authService.verifyPhoneOtp(phone, code);
      navigate('/chats', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.invalidOtp);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    try {
      await authService.sendPhoneOtp(phone);
      setCountdown(60);
      showToast(t.auth.demoOtpHint, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Resend failed', 'error');
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FFF8F1] px-4 py-8 md:bg-[#F0F2F5] dark:bg-[#0B141A]">
      <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 md:p-8 dark:border-white/10 dark:bg-[#111B21]">
        <button
          type="button"
          onClick={() => navigate('/login/phone')}
          aria-label={t.common.back}
          className="mb-4 flex h-11 w-11 items-center justify-center rounded-full text-[#3C4A3D] hover:bg-black/5 dark:text-[#D1D7DB] dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-5 w-5 rtl:scale-x-[-1]" />
        </button>

        <h1 className="font-display text-2xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
          {t.auth.otpTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.auth.otpSubtitle}{' '}
          <span dir="ltr" className="font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
            {phone}
          </span>
        </p>

        <form onSubmit={(e) => void handleVerify(e)} className="mt-6 space-y-5">
          <div dir="ltr" className="grid grid-cols-6 gap-2">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-label={`Digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`h-12 w-full rounded-lg border text-center text-lg font-semibold tabular-nums focus:outline-none focus:ring-2 dark:bg-[#202C33] dark:text-[#F7F0E7] ${
                  error
                    ? 'border-[#BA1A1A] focus:ring-[#BA1A1A]/30'
                    : 'border-[#6C7B6B]/35 focus:border-[#006D2F] focus:ring-[#006D2F]/20 dark:border-white/15'
                }`}
              />
            ))}
          </div>

          {error && (
            <p role="alert" className="text-center text-xs font-medium text-[#BA1A1A] dark:text-red-400">
              {error}
            </p>
          )}

          <p className="text-center text-xs text-[#6C7B6B] dark:text-[#8696A0]">
            {t.auth.demoOtpHint}
          </p>

          <Button type="submit" fullWidth loading={loading}>
            {t.auth.verify}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={countdown > 0}
            onClick={() => void handleResend()}
            className="min-h-[44px] text-sm font-medium text-[#006D2F] disabled:text-[#6C7B6B] dark:text-[#25D366]"
          >
            {countdown > 0 ? `${t.auth.resendIn} ${countdown}s` : t.auth.resendNow}
          </button>
        </div>
      </section>
    </main>
  );
};
