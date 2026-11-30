import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { isValidPhone } from '../utils/chatLogic';

const COUNTRY_CODES = [
  { code: '+92', label: 'PK +92' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+966', label: 'SA +966' },
  { code: '+91', label: 'IN +91' },
];

export const PhoneLogin: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [countryCode, setCountryCode] = useState('+92');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidPhone(countryCode, phone)) {
      setError(t.auth.invalidPhone);
      return;
    }

    const fullPhone = `${countryCode}${phone.replace(/\D/g, '')}`;
    setLoading(true);
    try {
      await authService.sendPhoneOtp(fullPhone);
      navigate(`/login/otp?phone=${encodeURIComponent(fullPhone)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.invalidPhone);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FFF8F1] px-4 py-8 md:bg-[#F0F2F5] dark:bg-[#0B141A]">
      <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 md:p-8 dark:border-white/10 dark:bg-[#111B21]">
        <button
          type="button"
          onClick={() => navigate('/onboarding')}
          aria-label={t.common.back}
          className="mb-4 flex h-11 w-11 items-center justify-center rounded-full text-[#3C4A3D] hover:bg-black/5 dark:text-[#D1D7DB] dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-5 w-5 rtl:scale-x-[-1]" />
        </button>

        <h1 className="font-display text-2xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
          {t.auth.phoneTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#3C4A3D] dark:text-[#8696A0]">{t.auth.phoneSubtitle}</p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5" noValidate>
          <div className="flex items-start gap-2.5">
            <div className="w-28 shrink-0 space-y-1.5">
              <label
                htmlFor="country-code"
                className="block text-xs font-medium text-[#3C4A3D] dark:text-[#D1D7DB]"
              >
                {t.auth.countryCode}
              </label>
              <select
                id="country-code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#6C7B6B]/35 bg-white px-2.5 text-sm text-[#1E1B17] focus:border-[#006D2F] focus:outline-none dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <Input
                label={t.auth.phoneNumber}
                type="tel"
                inputMode="numeric"
                placeholder="300 1234567"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError('');
                }}
                error={error}
              />
            </div>
          </div>

          <Button type="submit" fullWidth loading={loading}>
            {t.common.next}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/login/email"
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#006D2F] hover:underline dark:text-[#25D366]"
          >
            {t.auth.loginWithEmail}
          </Link>
        </div>
      </section>
    </main>
  );
};
