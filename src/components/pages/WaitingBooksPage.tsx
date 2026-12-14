"use client"

import React from 'react';
import { useUserBookList } from '@/hooks/useUserBookList';
import BookGridPage from './BookGridPage';

export default function WaitingBooksPage() {
  const { books, loading } = useUserBookList(
    allBooks => allBooks.filter(b => b.status === 'waiting'),
    '읽을 예정인 책을 불러오는데 실패했습니다.',
  );

  return (
    <BookGridPage
      title="읽을 예정"
      books={books}
      loading={loading}
      emptyMessage="읽을 예정인 책이 없습니다"
      searchEmptyMessage="검색 결과가 없습니다"
      renderFooter={() => (
        <span className="inline-block mt-2 text-[10px] font-medium px-2 py-0.5 rounded-md bg-warning/15 text-amber-700">대기중</span>
      )}
    />
  );
}
