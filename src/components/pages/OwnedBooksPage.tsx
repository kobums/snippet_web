"use client"

import React from 'react';
import { useUIStore } from '@/stores/useUIStore';
import { useUserBookList } from '@/hooks/useUserBookList';
import { BOOK_PAGE_STATUS_LABELS } from '@/lib/constants';
import BookGridPage from './BookGridPage';

export default function OwnedBooksPage() {
  const { openSearchModal } = useUIStore();
  const { books, loading, loadBooks } = useUserBookList(
    allBooks => allBooks.filter(b => b.type === 'have'),
    '소장한 책을 불러오는데 실패했습니다.',
  );

  return (
    <BookGridPage
      title="소장한 책"
      books={books}
      loading={loading}
      onAdd={() => openSearchModal({ allowedActions: ['have'], defaultStatus: 'reading', onSuccess: loadBooks })}
      emptyMessage="소장한 책이 없습니다"
      renderFooter={book => {
        const statusInfo = BOOK_PAGE_STATUS_LABELS[book.status] || BOOK_PAGE_STATUS_LABELS.none;
        const progressPercent = book.totalPage > 0 ? Math.round((book.readPage / book.totalPage) * 100) : 0;
        return (
          <div className="flex items-center gap-2 mt-2">
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${statusInfo.color}`}>
              {statusInfo.text}
            </span>
            {book.status === 'reading' && (
              <span className="text-[10px] text-gray-400 dark:text-[#666]">{progressPercent}%</span>
            )}
          </div>
        );
      }}
    />
  );
}
