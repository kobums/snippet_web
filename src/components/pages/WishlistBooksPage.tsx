"use client"

import React from 'react';
import { UserBookDto } from '@/types/library';
import { patchUserBook } from '@/lib/userBookApi';
import { useUIStore } from '@/stores/useUIStore';
import { useUserBookList } from '@/hooks/useUserBookList';
import { handleApiError } from '@/lib/errorHandler';
import BookGridPage from './BookGridPage';

export default function WishlistBooksPage() {
  const { openSearchModal } = useUIStore();
  const { books, setBooks, loading, loadBooks } = useUserBookList(
    allBooks => allBooks.filter(b => b.type === 'wish'),
    '갖고 싶은 책을 불러오는데 실패했습니다.',
  );

  const handleConvert = async (e: React.MouseEvent, book: UserBookDto, type: 'have' | 'borrow') => {
    e.stopPropagation();
    try {
      await patchUserBook(book.id, { type, status: 'reading' });
      setBooks(prev => prev.filter(b => b.id !== book.id));
    } catch (err) {
      handleApiError(err, '변경에 실패했습니다.');
    }
  };

  return (
    <BookGridPage
      title="갖고 싶은 책"
      books={books}
      loading={loading}
      onAdd={() => openSearchModal({ allowedActions: ['wish'], defaultStatus: 'waiting', onSuccess: loadBooks })}
      emptyIcon={
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50">
          <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
        </svg>
      }
      emptyMessage="갖고 싶은 책이 없습니다"
      renderFooter={book => (
        <div className="flex flex-col gap-1.5 mt-2">
          <button
            onClick={(e) => handleConvert(e, book, 'have')}
            className="w-full text-[11px] font-medium py-1.5 rounded-lg bg-secondary/10 text-secondary hover:bg-secondary/20 transition-colors"
          >
            소장/읽기시작
          </button>
          <button
            onClick={(e) => handleConvert(e, book, 'borrow')}
            className="w-full text-[11px] font-medium py-1.5 rounded-lg bg-amber-100 text-amber-600 hover:bg-amber-200 transition-colors"
          >
            대여/읽기시작
          </button>
        </div>
      )}
    />
  );
}
