import React from 'react';

export const SystemChip: React.FC<{ text: string }> = ({ text }) => {
  return (
    <div className="my-2 flex justify-center px-4">
      <span className="rounded-lg bg-white/90 px-3 py-1 text-center text-[11px] font-medium text-[#3C4A3D] shadow-[0_1px_1px_rgba(11,20,26,0.1)] dark:bg-[#1F2C34] dark:text-[#D1D7DB]">
        {text}
      </span>
    </div>
  );
};
