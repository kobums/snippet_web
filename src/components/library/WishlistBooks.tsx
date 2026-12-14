"use client"

import React from 'react';
import { UserBookDto } from '@/types/library';
import { useBookStore } from '@/stores/useBookStore';
import { useUIStore } from '@/stores/useUIStore';
import { patchUserBook } from '@/lib/userBookApi';
import PanelToolbar from '@/components/ui/PanelToolbar';
import { LibraryCardSkeleton } from '@/components/ui/skeleton';
import { BookIcon, PlusIcon, ShelfIcon } from '@/components/ui/icons';

interface WishlistBooksProps {
  books: UserBookDto[];
  loading: boolean;
}

export default function WishlistBooks({ books, loading }: WishlistBooksProps) {
  const { updateBookLocally, loadDashboard } = useBookStore();
  const { openBookRecord, openSearchModal } = useUIStore();

  return (
    <div className="liquid-panel p-5">
      <h3 className="text-gray-900 dark:text-[#f0f0f0] font-medium mb-4 flex items-center gap-2">
        <span className="text-lg">갖고 싶은 책</span>
      </h3>

      <PanelToolbar
        expandUrl="/books/wishlist"
        onNew={() => openSearchModal({ allowedActions: ['wish'], defaultStatus: 'waiting', onSuccess: loadDashboard })}
      />

      <div className="space-y-3">
        {loading ? (
          <LibraryCardSkeleton count={2} />
        ) : books.length === 0 ? (
          <div className="text-xs text-gray-400 dark:text-[#666] py-4 text-center">갖고 싶은 책이 없습니다.</div>
        ) : (
          books.map(book => (
            <div
              key={book.id}
              onClick={() => openBookRecord(book)}
              className="bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 rounded-2xl overflow-hidden cursor-pointer hover:bg-white dark:hover:bg-white/10 transition-colors group shadow-sm"
            >
              {book.coverUrl && (
                <div className="w-full flex justify-center py-4 px-6 bg-gray-50/50 dark:bg-white/2">
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="h-40 object-contain rounded-md shadow-lg group-hover:scale-[1.02] transition-transform"
                  />
                </div>
              )}
              <div className="px-4 py-3 space-y-2">
                <p className="text-sm text-gray-900 dark:text-[#f0f0f0] font-medium leading-snug group-hover:text-accent transition-colors">
                  {book.title}
                </p>
                <div className="flex flex-col gap-1.5">
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      await patchUserBook(book.id, { type: 'have', status: 'reading' });
                      updateBookLocally(book.id, { type: 'have', status: 'reading' });
                    }}
                    className="flex items-center gap-1.5 text-[11px] text-info/80 hover:text-info transition-colors"
                  >
                    <ShelfIcon size={12} />
                    소장/읽기시작
                  </button>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      await patchUserBook(book.id, { type: 'borrow', status: 'reading' });
                      updateBookLocally(book.id, { type: 'borrow', status: 'reading' });
                    }}
                    className="flex items-center gap-1.5 text-[11px] text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    <BookIcon size={12} />
                    대여/읽기시작
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <button
        onClick={() => openSearchModal({ allowedActions: ['wish'], defaultStatus: 'waiting', onSuccess: loadDashboard })}
        className="mt-3 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-[#666] hover:text-gray-600 dark:hover:text-[#a0a0a0] transition-colors px-3 py-2 w-full"
      >
        <PlusIcon size={14} />
        새 페이지
      </button>
    </div>
  );
}
