import React from 'react';
import { CloseIcon, SearchIcon } from '@/components/ui/icons';

interface BookSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function BookSearchInput({ value, onChange, placeholder = "책, 저자 검색..." }: BookSearchInputProps) {
  return (
    <div className="shrink-0">
      <div className="flex items-center gap-2 bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 rounded-xl px-3 py-2 shadow-sm focus-within:border-accent/50 transition-all">
        <SearchIcon size={14} className="text-gray-400 dark:text-[#666] shrink-0" />
        <input 
          type="text" 
          value={value} 
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder} 
          className="flex-1 text-sm bg-transparent outline-none text-gray-700 dark:text-[#d0d0d0] placeholder-gray-400 dark:placeholder-[#666]" 
        />
        {value && (
          <button onClick={() => onChange('')} className="text-gray-400 dark:text-[#666] hover:text-gray-600 dark:hover:text-[#a0a0a0] transition-colors">
            <CloseIcon size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
