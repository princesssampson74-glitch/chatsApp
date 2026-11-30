import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import type { TickState } from '../../types/chat';

export const TickIcon: React.FC<{ state: TickState | null }> = ({ state }) => {
  if (!state) return null;
  if (state === 'sent') {
    return (
      <Check
        className="h-3.5 w-3.5 shrink-0 text-[#8696A0]"
        aria-label="Sent"
      />
    );
  }
  if (state === 'delivered') {
    return (
      <CheckCheck
        className="h-3.5 w-3.5 shrink-0 text-[#8696A0]"
        aria-label="Delivered"
      />
    );
  }
  return (
    <CheckCheck
      className="h-3.5 w-3.5 shrink-0 text-[#34B7F1]"
      aria-label="Read"
    />
  );
};
