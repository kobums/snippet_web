"use client"

import React from 'react';
import { useUserBookList } from '@/hooks/useUserBookList';
import BookGridPage from './BookGridPage';

export default function ReadingBooksPage() {
  const { books, loading } = useUserBookList(
    allBooks => allBooks.filter(b => b.status === 'reading'),
    '읽는 중인 책을 불러오는데 실패했습니다.',
  );

  return (
    <BookGridPage
      title="읽는 중"
      books={books}
      loading={loading}
      emptyMessage="읽는 중인 책이 없습니다"
      searchEmptyMessage="검색 결과가 없습니다"
      renderFooter={book => {
        const progressPercent = book.totalPage > 0 ? Math.round((book.readPage / book.totalPage) * 100) : 0;
        return (
          <div className="mt-2">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-medium text-secondary">{progressPercent}%</span>
              <span className="text-[10px] text-gray-400 dark:text-[#666]">{book.readPage}/{book.totalPage || '?'}p</span>
            </div>
            <div className="w-full h-1 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        );
      }}
    />
  );
}
