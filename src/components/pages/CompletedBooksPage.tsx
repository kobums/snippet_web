"use client"

import React from 'react';
import { UserBookDto } from '@/types/library';
import { useUserBookList } from '@/hooks/useUserBookList';
import BookGridPage from './BookGridPage';

/** 완독한 책만, 완독일 기준 최신순 */
function selectCompleted(allBooks: UserBookDto[]): UserBookDto[] {
  const completed = allBooks.filter(b => b.status === 'completed');
  completed.sort((a, b) => {
    const dateA = a.endDate ? new Date(a.endDate).getTime() : 0;
    const dateB = b.endDate ? new Date(b.endDate).getTime() : 0;
    return dateB - dateA;
  });
  return completed;
}

export default function CompletedBooksPage() {
  const { books, loading } = useUserBookList(selectCompleted, '완독한 책을 불러오는데 실패했습니다.');

  return (
    <BookGridPage
      title="완독"
      books={books}
      loading={loading}
      emptyMessage="완독한 책이 없습니다"
      searchEmptyMessage="검색 결과가 없습니다"
      coverOverlay={
        <div className="absolute inset-0 bg-secondary/10 flex items-end justify-end p-1.5">
          <span className="text-[10px] font-bold text-white bg-secondary px-1.5 py-0.5 rounded">완독</span>
        </div>
      }
      renderFooter={book => book.endDate && (
        <p className="text-[10px] text-gray-400 dark:text-[#666] mt-1.5">
          {new Date(book.endDate).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' })}
        </p>
      )}
    />
  );
}
