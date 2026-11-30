import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#006D2F] text-white hover:bg-[#005825] active:scale-[0.99] dark:bg-[#25D366] dark:text-[#0B141A] dark:hover:bg-[#1EC05B]',
  secondary:
    'border border-[#6C7B6B]/40 bg-white text-[#1E1B17] hover:bg-[#F5F6F6] dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7] dark:hover:bg-[#2A3942]',
  ghost:
    'bg-transparent text-[#006D2F] hover:bg-[#006D2F]/10 dark:text-[#25D366] dark:hover:bg-[#25D366]/10',
  destructive:
    'bg-[#BA1A1A]/10 text-[#BA1A1A] hover:bg-[#BA1A1A]/20 dark:bg-red-500/15 dark:text-red-400 dark:hover:bg-red-500/25',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006D2F] disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
};
