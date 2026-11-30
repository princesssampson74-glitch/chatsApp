import React, { useState } from 'react';
import { KeyRound, Mail, Phone, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { getPasswordStrength, isValidEmail } from '../utils/chatLogic';

export const AccountSettings: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const showToast = useToastStore((s) => s.showToast);

  // Phone change
  const [newPhone, setNewPhone] = useState(profile?.phone || '');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [phoneLoading, setPhoneLoading] = useState(false);

  // Email change
  const [newEmail, setNewEmail] = useState(profile?.email || '');
  const [emailLoading, setEmailLoading] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Delete account modal
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const strength = getPasswordStrength(newPassword);

  const handleSendPhoneOtp = async () => {
    const clean = newPhone.replace(/\s+/g, '');
    if (!/^\+?\d{10,15}$/.test(clean)) {
      showToast(t.auth.invalidPhone, 'error');
      return;
    }
    setPhoneLoading(true);
    try {
      await authService.sendPhoneChangeOtp(clean);
      setOtpSent(true);
      showToast(t.auth.demoOtpHint, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send OTP', 'error');
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneLoading(true);
    try {
      await authService.updatePhone(newPhone, otpCode.trim());
      setOtpSent(false);
      setOtpCode('');
      showToast(t.accountSettings.phoneUpdated, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.invalidOtp, 'error');
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newEmail)) {
      showToast(t.auth.emailLabel, 'error');
      return;
    }
    setEmailLoading(true);
    try {
      await authService.updateEmail(newEmail);
      showToast(t.accountSettings.emailUpdated, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Email update failed', 'error');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast(t.accountSettings.newPassword, 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast(t.auth.passwordsMismatch, 'error');
      return;
    }
    setPasswordLoading(true);
    try {
      await authService.updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(t.accountSettings.passwordUpdated, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password update failed', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!userId) return;
    setDeleting(true);
    try {
      await authService.deleteAccount(userId);
      setConfirmDelete(false);
      navigate('/onboarding', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete account', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.accountSettings.title} backTo="/settings" />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4 pb-8">
        {/* Change Phone */}
        <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
          <div className="flex items-center gap-2.5 text-[#075E54] dark:text-[#25D366]">
            <Phone className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold">{t.accountSettings.changePhone}</h2>
          </div>
          <form onSubmit={(e) => void handleVerifyPhone(e)} className="mt-3 space-y-3">
            <Input
              id="acc-phone"
              label={t.accountSettings.newPhoneLabel}
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+923001234567"
              dir="ltr"
            />
            {otpSent && (
              <Input
                id="acc-otp"
                label={t.accountSettings.otpCodeLabel}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                dir="ltr"
              />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                loading={phoneLoading && !otpSent}
                onClick={() => void handleSendPhoneOtp()}
              >
                {t.accountSettings.sendOtp}
              </Button>
              {otpSent && (
                <Button type="submit" loading={phoneLoading}>
                  {t.accountSettings.verifyPhoneBtn}
                </Button>
              )}
            </div>
          </form>
        </section>

        {/* Change Email */}
        <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
          <div className="flex items-center gap-2.5 text-[#075E54] dark:text-[#25D366]">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold">{t.accountSettings.changeEmail}</h2>
          </div>
          <form onSubmit={(e) => void handleUpdateEmail(e)} className="mt-3 space-y-3">
            <Input
              id="acc-email"
              type="email"
              label={t.accountSettings.newEmailLabel}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
            />
            <Button type="submit" loading={emailLoading}>
              {t.accountSettings.updateEmailBtn}
            </Button>
          </form>
        </section>

        {/* Change Password */}
        <section className="rounded-2xl bg-white p-5 shadow-sm dark:bg-[#111B21]">
          <div className="flex items-center gap-2.5 text-[#075E54] dark:text-[#25D366]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold">{t.accountSettings.changePassword}</h2>
          </div>
          <form onSubmit={(e) => void handleUpdatePassword(e)} className="mt-3 space-y-3">
            <Input
              id="acc-cur-pass"
              type="password"
              label={t.accountSettings.currentPassword}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              id="acc-new-pass"
              type="password"
              label={t.accountSettings.newPassword}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            {newPassword && (
              <p className="text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                {t.auth.passwordStrength}: {t.auth[strength.labelKey]}
              </p>
            )}
            <Input
              id="acc-confirm-pass"
              type="password"
              label={t.accountSettings.confirmPassword}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button type="submit" loading={passwordLoading}>
              {t.accountSettings.updatePasswordBtn}
            </Button>
          </form>
        </section>

        {/* Delete Account */}
        <section className="rounded-2xl border border-[#BA1A1A]/20 bg-white p-5 shadow-sm dark:border-red-500/20 dark:bg-[#111B21]">
          <h2 className="font-display text-sm font-semibold text-[#BA1A1A] dark:text-red-400">
            {t.accountSettings.deleteAccount}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6C7B6B] dark:text-[#8696A0]">
            {t.accountSettings.deleteWarning}
          </p>
          <div className="mt-4">
            <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" />
              <span>{t.accountSettings.deleteConfirmBtn}</span>
            </Button>
          </div>
        </section>
      </main>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
            <h3 className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.accountSettings.deleteAccount}?
            </h3>
            <p className="mt-2 text-sm text-[#3C4A3D] dark:text-[#D1D7DB]">
              {t.accountSettings.deleteWarning}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                {t.common.cancel}
              </Button>
              <Button
                variant="destructive"
                loading={deleting}
                onClick={() => void handleDeleteAccount()}
              >
                {t.common.delete}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
