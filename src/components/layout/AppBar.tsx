import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface AppBarProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  backTo?: string;
  onBack?: () => void;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  onTitleClick?: () => void;
  hideBackOnDesktop?: boolean;
}

export const AppBar: React.FC<AppBarProps> = ({
  title,
  subtitle,
  backTo,
  onBack,
  leftSlot,
  rightSlot,
  onTitleClick,
  hideBackOnDesktop = false,
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backTo) {
      navigate(backTo);
      return;
    }
    navigate(-1);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 bg-[#075E54] px-2 text-white shadow-[0_1px_4px_rgba(0,0,0,0.14)] md:h-16 md:px-4 dark:bg-[#1F2C34]">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {(backTo !== undefined || onBack !== undefined) && (
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white ${
              hideBackOnDesktop ? 'md:hidden' : ''
            }`}
          >
            <ArrowLeft className="h-5 w-5 rtl:scale-x-[-1]" aria-hidden="true" />
          </button>
        )}
        {leftSlot}
        {onTitleClick ? (
          <button
            type="button"
            onClick={onTitleClick}
            className="flex min-w-0 flex-1 flex-col items-start rounded-lg px-2 py-1 text-start hover:bg-white/10"
          >
            <span className="w-full truncate font-display text-base font-semibold leading-tight">
              {title}
            </span>
            {subtitle && (
              <span className="w-full truncate text-xs text-white/80">{subtitle}</span>
            )}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 flex-col px-2">
            <h1 className="truncate font-display text-lg font-semibold leading-tight">{title}</h1>
            {subtitle && (
              <p className="truncate text-xs text-white/80">{subtitle}</p>
            )}
          </div>
        )}
      </div>
      {rightSlot && <div className="flex shrink-0 items-center gap-1">{rightSlot}</div>}
    </header>
  );
};
