"use client"

import React, { useRef, useEffect } from 'react';
import { BookIcon, ChevronDownIcon, CloseIcon, CollapseIcon, ExpandIcon, PenIcon, PlusIcon, SearchIcon, SortIcon, StarIcon } from '@/components/ui/icons';

type RecordTab = 'diary' | 'underline' | 'review';
type SortOption = 'newest' | 'oldest';

const tabConfig: { key: RecordTab; label: string; icon: React.ReactNode }[] = [
  {
    key: 'diary',
    label: '이달의 일기',
    icon: <BookIcon size={14} />
  },
  {
    key: 'underline',
    label: '이달의 밑줄',
    icon: <PenIcon size={14} />
  },
  {
    key: 'review',
    label: '이달의 리뷰',
    icon: <StarIcon size={14} />
  },
];

export { tabConfig };
export type { RecordTab, SortOption };

interface RecordToolbarProps {
  activeTab: RecordTab;
  setActiveTab: (tab: RecordTab) => void;
  sortOption: SortOption;
  setSortOption: (opt: SortOption) => void;
  showSearch: boolean;
  setShowSearch: (v: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isExpanded: boolean;
  setIsExpanded: (v: boolean) => void;
  onOpenForm: (tab?: RecordTab) => void;
}

export default function RecordToolbar({
  activeTab, setActiveTab,
  sortOption, setSortOption,
  showSearch, setShowSearch,
  searchQuery, setSearchQuery,
  isExpanded, setIsExpanded,
  onOpenForm,
}: RecordToolbarProps) {
  const [showSortMenu, setShowSortMenu] = React.useState(false);
  const [showNewMenu, setShowNewMenu] = React.useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (showSearch) searchRef.current?.focus(); }, [showSearch]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) setShowSortMenu(false);
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) setShowNewMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <>
      {/* 툴바 */}
      <div className="flex items-center justify-between mb-5 shrink-0 gap-3 flex-wrap">
        {/* 탭 필터 */}
        <div className="flex items-center gap-1.5">
          {tabConfig.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === tab.key
                  ? 'liquid-badge text-gray-900 dark:text-[#f0f0f0] shadow-sm'
                  : 'text-gray-500 dark:text-[#a0a0a0] hover:text-gray-800 dark:hover:text-[#d0d0d0] hover:bg-white/50 border border-transparent'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* 우측 아이콘 */}
        <div className="flex items-center gap-2">
          {/* 정렬 */}
          <div className="relative" ref={sortMenuRef}>
            <button onClick={() => setShowSortMenu(p => !p)}
              className="p-2 rounded-lg text-gray-500 dark:text-[#a0a0a0] hover:text-gray-900 dark:hover:text-[#f0f0f0] hover:bg-white/50 transition-all" title="정렬">
              <SortIcon />
            </button>
            {showSortMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white/95 backdrop-blur-xl border border-gray-200 dark:bg-[#1c1c1e]/95 dark:border-white/10 rounded-xl p-1 min-w-[120px] z-50 shadow-xl">
                {([['newest', '최신순'], ['oldest', '오래된순']] as const).map(([key, label]) => (
                  <button key={key} onClick={() => { setSortOption(key); setShowSortMenu(false); }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${sortOption === key ? 'bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-[#f0f0f0] font-medium' : 'text-gray-600 dark:text-[#a0a0a0] hover:bg-gray-50 dark:hover:bg-white/6'}`}
                  >{label}</button>
                ))}
              </div>
            )}
          </div>

          {/* 검색 */}
          <button onClick={() => { setShowSearch(!showSearch); if (showSearch) setSearchQuery(''); }}
            className={`p-2 rounded-lg transition-all ${showSearch ? 'bg-white/70 text-gray-900 dark:bg-white/12 dark:text-[#f0f0f0] shadow-sm' : 'text-gray-500 dark:text-[#a0a0a0] hover:text-gray-900 dark:hover:text-[#f0f0f0] hover:bg-white/50 dark:hover:bg-white/8'}`} title="검색">
            <SearchIcon />
          </button>

          {/* 확장 */}
          <button onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-lg text-gray-500 dark:text-[#a0a0a0] hover:text-gray-900 dark:hover:text-[#f0f0f0] hover:bg-white/50 transition-all" title={isExpanded ? '축소' : '확장'}>
            {isExpanded
              ? <CollapseIcon />
              : <ExpandIcon />
            }
          </button>

          {/* 새로 만들기 */}
          <div className="flex items-stretch ml-1" ref={newMenuRef}>
            <button onClick={() => onOpenForm()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-l-lg bg-blue-500/20 text-blue-500 hover:bg-blue-500/30 text-xs font-medium transition-all border border-blue-500/20 border-r-0">
              <PlusIcon size={14} />
              새로 만들기
            </button>
            <div className="relative">
              <button onClick={() => setShowNewMenu(p => !p)}
                className="px-2 py-1.5 rounded-r-lg bg-blue-500/20 text-blue-500 hover:bg-blue-500/30 text-xs font-medium transition-all border border-blue-500/20 h-full">
                <ChevronDownIcon size={12} strokeWidth={2.5} />
              </button>
              {showNewMenu && (
                <div className="absolute right-0 top-full mt-1 bg-white/95 backdrop-blur-xl border border-gray-200 dark:bg-[#1c1c1e]/95 dark:border-white/10 rounded-xl p-1 min-w-[140px] z-50 shadow-xl">
                  {tabConfig.map(opt => (
                    <button key={opt.key} onClick={() => { onOpenForm(opt.key); setShowNewMenu(false); }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-gray-600 dark:text-[#a0a0a0] hover:bg-gray-50 dark:hover:bg-white/6 hover:text-gray-900 dark:hover:text-[#f0f0f0] transition-colors flex items-center gap-2">
                      <span className="opacity-70 scale-90">{opt.icon}</span>{opt.label.replace('이달의 ', '')} 작성
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 검색창 */}
      {showSearch && (
        <div className="mb-4 shrink-0">
          <div className="flex items-center gap-2 bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 rounded-xl px-3 py-2 shadow-sm focus-within:border-blue-400 transition-all">
            <SearchIcon size={14} className="text-gray-400 dark:text-[#666] shrink-0" />
            <input ref={searchRef} type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="기록 내용 검색..." className="flex-1 text-sm bg-transparent outline-none text-gray-700 dark:text-[#d0d0d0] placeholder-gray-400 dark:placeholder-[#666]" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-gray-400 dark:text-[#666] hover:text-gray-600 dark:hover:text-[#a0a0a0] transition-colors">
                <CloseIcon size={14} />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
