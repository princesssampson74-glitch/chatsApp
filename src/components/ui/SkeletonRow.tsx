import React from 'react';

export const SkeletonRow: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="divide-y divide-black/5 dark:divide-white/5" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-3 px-4 py-3 animate-pulse">
          <div className="h-12 w-12 shrink-0 rounded-full bg-[#E9EDEF] dark:bg-[#202C33]" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-32 rounded bg-[#E9EDEF] dark:bg-[#202C33]" />
              <div className="h-3 w-12 rounded bg-[#E9EDEF] dark:bg-[#202C33]" />
            </div>
            <div className="h-3 w-48 rounded bg-[#F0F2F5] dark:bg-[#1A252C]" />
          </div>
        </div>
      ))}
    </div>
  );
};
