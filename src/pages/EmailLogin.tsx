import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { useToastStore } from '../store/toastStore';
import { isValidEmail } from '../utils/chatLogic';

export const EmailLogin: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.showToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email) || !password) {
      setError(t.auth.invalidCredentials);
      return;
    }

    setLoading(true);
    try {
      const result = await authService.loginWithEmail(email, password);
      navigate(result.isNewUser ? '/profile/setup' : '/chats', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.invalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!isValidEmail(email)) {
      setError(t.auth.emailLabel);
      return;
    }
    try {
      await authService.resetPassword(email);
      showToast(t.auth.resetSent, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send reset link', 'error');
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
          {t.auth.emailTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#3C4A3D] dark:text-[#8696A0]">{t.auth.emailSubtitle}</p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          <Input
            label={t.auth.emailLabel}
            type="email"
            autoComplete="email"
            placeholder="ayesha@verdant.app"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label={t.auth.passwordLabel}
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => void handleForgotPassword()}
              className="min-h-[40px] text-xs font-medium text-[#006D2F] hover:underline dark:text-[#25D366]"
            >
              {t.auth.forgotPassword}
            </button>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#BA1A1A] dark:text-red-400">
              {error}
            </p>
          )}

          <Button type="submit" fullWidth loading={loading}>
            {t.auth.loginBtn}
          </Button>
        </form>

        <div className="mt-4">
          <button type="button" onClick={() => void handleGoogleLogin()} disabled={loading} className="flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#6C7B6B]/35 bg-white px-4 text-sm font-semibold text-[#1E1B17] hover:bg-black/5 disabled:opacity-60 dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]">
            <span aria-hidden="true" className="text-base font-bold">G</span>
            Continue with Google
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.auth.noAccount}{' '}
          <Link
            to="/register"
            className="font-semibold text-[#006D2F] hover:underline dark:text-[#25D366]"
          >
            {t.auth.registerLink}
          </Link>
        </p>
      </section>
    </main>
  );
};
