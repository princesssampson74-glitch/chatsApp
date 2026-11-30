import React, { useState } from 'react';
import { Users } from 'lucide-react';
import { getInitials } from '../../utils/chatLogic';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  isOnline?: boolean;
  isGroup?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-10 w-10 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-[72px] w-[72px] text-xl',
  xl: 'h-24 w-24 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'sm',
  isOnline = false,
  isGroup = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(src) && !imgError;

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
      <div
        className={`${SIZE_CLASSES[size]} flex items-center justify-center overflow-hidden rounded-full bg-[#D1E7DD] font-semibold text-[#006D2F] select-none dark:bg-[#1C3B2F] dark:text-[#6EE7B7]`}
      >
        {showImage ? (
          <img
            src={src!}
            alt={`${name} avatar`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : isGroup ? (
          <Users className={size === 'lg' || size === 'xl' ? 'h-8 w-8' : 'h-5 w-5'} aria-hidden="true" />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {isOnline && !isGroup && (
        <span
          aria-label="Online"
          className="absolute bottom-0 end-0 h-3 w-3 rounded-full border-2 border-white bg-[#25D366] dark:border-[#111B21]"
        />
      )}
    </div>
  );
};
