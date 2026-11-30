import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
}) => {
  return (
    <div
      className={`flex min-h-[42px] items-center gap-2 rounded-full bg-[#F0F2F5] px-3.5 dark:bg-[#202C33] ${className}`}
    >
      <Search className="h-4 w-4 shrink-0 text-[#6C7B6B] dark:text-[#8696A0]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent py-2 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:outline-none dark:text-[#F7F0E7] dark:placeholder:text-[#8696A0]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
