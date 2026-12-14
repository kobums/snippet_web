"use client"

import React, { useState } from 'react';
import { UserBookDto } from '@/types/library';
import { useUIStore } from '@/stores/useUIStore';
import { filterBooksByQuery } from '@/lib/util';
import { BookGridSkeleton } from '@/components/ui/skeleton';

interface BookGridPageProps {
  /** 페이지 제목 (예: "소장한 책") */
  title: string;
  /** 이 페이지의 전체 목록. 제목 아래 권수와 검색 대상이 된다 */
  books: UserBookDto[];
  loading: boolean;
  /** 있으면 헤더에 "추가하기", 빈 화면에 "첫 번째 책을 추가해보세요"를 띄운다 */
  onAdd?: () => void;
  /** 빈 화면 아이콘 (기본: 책) */
  emptyIcon?: React.ReactNode;
  emptyMessage: string;
  /** 검색어가 있는데 결과가 없을 때 문구. 없으면 emptyMessage를 그대로 쓴다 */
  searchEmptyMessage?: string;
  /** 표지 위에 겹쳐 그릴 것 (완독 배지 등) */
  coverOverlay?: React.ReactNode;
  /** 카드 아래쪽(제목·저자 밑) 내용 */
  renderFooter: (book: UserBookDto) => React.ReactNode;
}

/**
 * 서재 하위 페이지(/books/have, wishlist, reading, waiting, completed) 공통 화면:
 * 제목·권수 헤더, 제목/저자 검색, 표지 카드 그리드. 카드 아래쪽만 페이지마다 다르다.
 */
export default function BookGridPage({
  title,
  books,
  loading,
  onAdd,
  emptyIcon,
  emptyMessage,
  searchEmptyMessage,
  coverOverlay,
  renderFooter,
}: BookGridPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { openBookRecord } = useUIStore();

  const filteredBooks = filterBooksByQuery(books, searchQuery);

  return (
    <div className="flex-1 px-4 sm:px-6 md:px-8 py-4 sm:py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-[#f0f0f0]">{title}</h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-[#a0a0a0] mt-1">{books.length}권</p>
        </div>
        {onAdd && (
          <button
            onClick={onAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-xl liquid-button text-sm w-full sm:w-auto justify-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            추가하기
          </button>
        )}
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#666]">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="제목이나 저자로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 text-sm text-gray-800 dark:text-[#d0d0d0] placeholder-gray-400 dark:placeholder-[#666] focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent/40 transition-all"
          />
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <BookGridSkeleton count={6} />
      ) : filteredBooks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 dark:text-[#666]">
          {emptyIcon ?? (
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            </svg>
          )}
          <p className="text-sm">{searchQuery && searchEmptyMessage ? searchEmptyMessage : emptyMessage}</p>
          {onAdd && (
            <button
              onClick={onAdd}
              className="mt-4 text-sm text-accent hover:text-accent/80 transition-colors"
            >
              첫 번째 책을 추가해보세요
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {filteredBooks.map(book => (
            <div
              key={book.id}
              onClick={() => openBookRecord(book)}
              className="liquid-panel p-3 cursor-pointer hover:scale-[1.02] transition-transform group"
            >
              {book.coverUrl ? (
                <div className={`w-full aspect-[2/3] rounded-lg overflow-hidden mb-3 bg-gray-50 dark:bg-white/5${coverOverlay ? ' relative' : ''}`}>
                  <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                  {coverOverlay}
                </div>
              ) : (
                <div className="w-full aspect-[2/3] rounded-lg mb-3 bg-gray-100 dark:bg-white/8 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 dark:text-[#444]">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                  </svg>
                </div>
              )}
              <p className="text-sm font-medium text-gray-900 dark:text-[#f0f0f0] truncate group-hover:text-accent transition-colors">{book.title}</p>
              <p className="text-xs text-gray-500 dark:text-[#a0a0a0] truncate mt-0.5">{book.author}</p>
              {renderFooter(book)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
