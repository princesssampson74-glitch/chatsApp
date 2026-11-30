import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { getPasswordStrength, isValidEmail } from '../utils/chatLogic';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) {
      setError(t.auth.nameRequired);
      return;
    }
    if (!isValidEmail(email)) {
      setError(t.auth.invalidCredentials);
      return;
    }
    if (password.length < 6) {
      setError(`${t.auth.passwordStrength}: ${t.auth.weak}`);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.auth.passwordsMismatch);
      return;
    }
    if (!acceptedTerms) {
      setError(t.auth.termsRequired);
      return;
    }

    setLoading(true);
    try {
      const result = await authService.registerWithEmail(fullName.trim(), email, password);
      if (result.token) {
        navigate('/profile/setup', { replace: true });
      } else {
        setSuccess('Account created. Please check your email to confirm your address, then sign in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError('');
    setLoading(true);
    try {
      await authService.signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FFF8F1] px-4 py-8 md:bg-[#F0F2F5] dark:bg-[#0B141A]">
      <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 md:p-8 dark:border-white/10 dark:bg-[#111B21]">
        <button
          type="button"
          onClick={() => navigate('/login/email')}
          aria-label={t.common.back}
          className="mb-4 flex h-11 w-11 items-center justify-center rounded-full text-[#3C4A3D] hover:bg-black/5 dark:text-[#D1D7DB] dark:hover:bg-white/10"
        >
          <ArrowLeft className="h-5 w-5 rtl:scale-x-[-1]" />
        </button>

        <h1 className="font-display text-2xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
          {t.auth.registerTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.auth.registerSubtitle}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          <Input
            label={t.auth.fullNameLabel}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Sara Tariq"
          />
          <Input
            label={t.auth.emailLabel}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sara@example.com"
          />

          <div className="space-y-1.5">
            <Input
              label={t.auth.passwordLabel}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {password && (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${
                        strength.score >= level
                          ? strength.score >= 3
                            ? 'bg-[#25D366]'
                            : strength.score === 2
                              ? 'bg-amber-500'
                              : 'bg-[#BA1A1A]'
                          : 'bg-[#E9EDEF] dark:bg-[#202C33]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#6C7B6B] dark:text-[#8696A0]">
                  {t.auth.passwordStrength}: {t.auth[strength.labelKey]}
                </p>
              </div>
            )}
          </div>

          <Input
            label={t.auth.confirmPasswordLabel}
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
          />

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs text-[#3C4A3D] dark:text-[#D1D7DB]">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="h-4 w-4 accent-[#006D2F]"
            />
            <span>{t.auth.termsAccept}</span>
          </label>

          {success && <p role="status" className="text-xs font-medium text-[#006D2F]">{success}</p>}

          {error && (
            <p role="alert" className="text-xs font-medium text-[#BA1A1A] dark:text-red-400">
              {error}
            </p>
          )}

          <Button type="submit" fullWidth loading={loading}>
            {t.auth.signUpBtn}
          </Button>
        </form>

        <div className="mt-4">
          <button type="button" onClick={() => void handleGoogleSignup()} disabled={loading} className="flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#6C7B6B]/35 bg-white px-4 text-sm font-semibold text-[#1E1B17] hover:bg-black/5 disabled:opacity-60 dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]">
            <span aria-hidden="true" className="text-base font-bold">G</span>
            Sign up with Google
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.auth.haveAccount}{' '}
          <Link
            to="/login/email"
            className="font-semibold text-[#006D2F] hover:underline dark:text-[#25D366]"
          >
            {t.auth.loginBtn}
          </Link>
        </p>
      </section>
    </main>
  );
};
