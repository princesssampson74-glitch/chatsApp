import React, { useId, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
  locked?: boolean;
  rightSlot?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  locked = false,
  type = 'text',
  rightSlot,
  className = '',
  id,
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword && showPassword ? 'text' : type;

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-xs font-medium text-[#3C4A3D] dark:text-[#D1D7DB]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={effectiveType}
          readOnly={locked || rest.readOnly}
          aria-invalid={Boolean(error)}
          className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B]/70 transition focus:outline-none focus:ring-2 dark:bg-[#202C33] dark:text-[#F7F0E7] dark:placeholder:text-[#8696A0] ${
            error
              ? 'border-[#BA1A1A] focus:ring-[#BA1A1A]/30'
              : 'border-[#6C7B6B]/35 focus:border-[#006D2F] focus:ring-[#006D2F]/20 dark:border-white/15 dark:focus:border-[#25D366]'
          } ${locked ? 'cursor-not-allowed bg-[#F0F2F5] text-[#6C7B6B] dark:bg-[#111B21]' : ''} ${
            isPassword || locked || rightSlot ? 'pe-11' : ''
          } ${className}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute end-1 flex h-10 w-10 items-center justify-center rounded-lg text-[#6C7B6B] hover:text-[#1E1B17] dark:text-[#8696A0] dark:hover:text-white"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
        {!isPassword && locked && (
          <span className="pointer-events-none absolute end-3 text-[#6C7B6B]" aria-hidden="true">
            <Lock className="h-4 w-4" />
          </span>
        )}
        {!isPassword && !locked && rightSlot && (
          <div className="absolute end-2 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-[#BA1A1A] dark:text-red-400">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="text-xs text-[#6C7B6B] dark:text-[#8696A0]">{helperText}</p>
      )}
    </div>
  );
};
