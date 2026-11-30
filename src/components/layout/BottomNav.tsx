import React from 'react';
import { MessageSquare, Settings, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from '../../i18n/useTranslation';

export const BottomNav: React.FC<{ unreadTotal?: number; className?: string }> = ({
  unreadTotal = 0,
  className = '',
}) => {
  const { t } = useTranslation();

  const items = [
    {
      to: '/chats',
      label: t.chats.title,
      icon: MessageSquare,
      badge: unreadTotal,
    },
    {
      to: '/chats/new',
      label: t.chats.contacts,
      icon: Users,
      badge: 0,
    },
    {
      to: '/settings',
      label: t.chats.settings,
      icon: Settings,
      badge: 0,
    },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className={`sticky bottom-0 z-30 grid h-16 shrink-0 grid-cols-3 border-t border-[#E9EDEF] bg-white dark:border-white/10 dark:bg-[#1F2C34] ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/chats'}
            className={({ isActive }) =>
              `relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#075E54] dark:text-[#25D366]'
                  : 'text-[#6C7B6B] hover:text-[#1E1B17] dark:text-[#8696A0] dark:hover:text-[#F7F0E7]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#D1E7DD] dark:bg-[#006D2F]/40' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.badge > 0 && (
                    <span className="absolute -top-0.5 end-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#25D366] px-1 text-[10px] font-bold text-white tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
