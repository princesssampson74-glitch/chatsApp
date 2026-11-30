import React from 'react';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  variant?: 'chats' | 'messages' | 'search';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  subtitle,
  action,
  variant = 'chats',
}) => {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#D1E7DD]/65 dark:bg-[#202C33]">
        <svg viewBox="0 0 80 80" className="h-14 w-14" fill="none" aria-hidden="true">
          {variant === 'messages' ? (
            <>
              <rect x="10" y="16" width="44" height="28" rx="10" fill="#075E54" />
              <rect x="26" y="34" width="44" height="28" rx="10" fill="#25D366" />
              <path d="M36 46H58M36 52H50" stroke="#FFF8F1" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="40" cy="40" r="28" fill="#075E54" opacity="0.14" />
              <path
                d="M22 54L26 42C22.4 37.2 21.8 30.8 25 25.4C29 18.6 37.8 16 45.4 18.8C54.2 22 58.6 31.8 55.4 40.6C52.4 48.8 43.2 53.4 34.8 50.8L22 54Z"
                fill="#006D2F"
              />
              <circle cx="34" cy="34" r="2.5" fill="#FFF8F1" />
              <circle cx="41" cy="34" r="2.5" fill="#FFF8F1" />
              <circle cx="48" cy="34" r="2.5" fill="#FFF8F1" />
            </>
          )}
        </svg>
      </div>
      <h3 className="font-display text-lg font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-xs text-sm text-[#3C4A3D] dark:text-[#8696A0]">{subtitle}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
