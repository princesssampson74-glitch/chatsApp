import React from 'react';
import { ChevronRight } from 'lucide-react';

interface SettingsListItemProps {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  value?: string;
  onClick?: () => void;
  destructive?: boolean;
  rightElement?: React.ReactNode;
}

export const SettingsListItem: React.FC<SettingsListItemProps> = ({
  icon,
  label,
  subtitle,
  value,
  onClick,
  destructive = false,
  rightElement,
}) => {
  const content = (
    <div className="flex min-h-[56px] w-full items-center gap-4 px-4 py-3 text-start">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          destructive
            ? 'bg-[#BA1A1A]/10 text-[#BA1A1A] dark:bg-red-500/15 dark:text-red-400'
            : 'bg-[#075E54]/10 text-[#075E54] dark:bg-[#25D366]/15 dark:text-[#25D366]'
        }`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium ${
            destructive
              ? 'text-[#BA1A1A] dark:text-red-400'
              : 'text-[#1E1B17] dark:text-[#F7F0E7]'
          }`}
        >
          {label}
        </p>
        {subtitle && (
          <p className="truncate text-xs text-[#6C7B6B] dark:text-[#8696A0]">{subtitle}</p>
        )}
      </div>
      {value && (
        <span className="shrink-0 text-xs font-medium text-[#6C7B6B] dark:text-[#8696A0]">
          {value}
        </span>
      )}
      {rightElement ?? (
        onClick && !destructive ? (
          <ChevronRight
            className="h-4 w-4 shrink-0 text-[#6C7B6B] rtl:scale-x-[-1] dark:text-[#8696A0]"
            aria-hidden="true"
          />
        ) : null
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full transition-colors hover:bg-[#F5F6F6] focus-visible:outline-2 focus-visible:outline-[#006D2F] dark:hover:bg-[#202C33]"
      >
        {content}
      </button>
    );
  }

  return <div>{content}</div>;
};
