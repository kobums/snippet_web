"use client"

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { searchBooks } from '@/lib/bookApi';
import { addUserBook } from '@/lib/userBookApi';
import { BookSearchDto } from '@/types/library';
import { getAccountEpoch, useBookStore } from '@/stores/useBookStore';
import { SearchResultSkeleton } from '@/components/ui/skeleton';

interface BookSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  allowedActions?: ('wish' | 'have' | 'borrow')[];
  defaultStatus?: 'none' | 'waiting' | 'reading' | 'completed' | 'dropped';
}

export default function BookSearchModal({ isOpen, onClose, onSuccess, allowedActions, defaultStatus }: BookSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BookSearchDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [savingIsbn, setSavingIsbn] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = React.useRef<HTMLDivElement>(null);

  // Close with Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // 모달이 닫힐 때 검색어와 결과 초기화
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setPage(1);
      setHasMore(true);
      setLoading(false);
    }
  }

  const handleQueryChange = (value: string) => {
    setQuery(value);
    // 새 검색어의 첫 쪽이 올 때까지 더 보기를 막는다. 이전 검색어 결과를 끝까지 내린 상태면
    // 키를 누를 때마다 새 검색어로 이전 검색어의 다음 쪽을 요청했다.
    setHasMore(false);
    // 두 글자 미만이면 검색하지 않으므로 이전 결과와 페이지 상태를 비운다.
    if (value.trim().length < 2) {
      setResults([]);
      setPage(1);
      setHasMore(true);
      // 진행 중이던 검색의 응답은 아래 effect가 버리므로 로딩 표시도 여기서 끈다
      setLoading(false);
    }
  };

  // 검색어가 바뀔 때마다 1씩 오른다. 더 보기 응답이 도착했을 때 그사이 검색어가 바뀌었으면
  // 버린다 (문자열 비교와 달리 A→B→A로 돌아온 경우도 거른다).
  const queryGeneration = useRef(0);
  useEffect(() => {
    queryGeneration.current += 1;
  }, [query]);

  // Debounce search (first page)
  useEffect(() => {
    if (query.trim().length < 2) return;

    // 검색어가 바뀌거나 모달이 닫힌 뒤 늦게 도착한 응답은 버린다
    // (닫힌 뒤 응답이 결과를 채워, 다시 열면 빈 검색어에 이전 결과가 보이던 문제)
    let ignore = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setPage(1);
      try {
        const data = await searchBooks(query, 1);
        if (ignore) return;
        setResults(data);
        setHasMore(data.length === 10); // 10개 미만이면 더 이상 없음
      } catch (error) {
        console.error("Failed to search books:", error);
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 500);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  const loadMoreResults = async () => {
    if (!hasMore || loadingMore) return;

    setLoadingMore(true);
    const requestedQuery = query;
    const gen = queryGeneration.current;
    try {
      const nextPage = page + 1;
      const data = await searchBooks(requestedQuery, nextPage);
      // 그사이 검색어가 바뀌었으면 새 결과 뒤에 이전 검색어의 다음 쪽을 붙이지 않는다
      if (gen !== queryGeneration.current) return;
      setResults((prev) => [...prev, ...data]);
      setPage(nextPage);
      setHasMore(data.length === 10); // 10개 미만이면 더 이상 없음
    } catch (error) {
      console.error("Failed to load more books:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  // Infinite scroll - load more when observer target is visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore && query.trim().length >= 2) {
          loadMoreResults();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, loading, loadingMore, query, page]);

  const handleAddBook = async (
    book: BookSearchDto,
    type: 'wish' | 'borrow' | 'have',
    status: 'none' | 'waiting' | 'reading' | 'completed' | 'dropped' = 'waiting'
  ) => {
    const { addBookLocally, removeBookLocally, updateBookId } = useBookStore.getState();
    // 저장을 기다리는 사이 로그아웃·다른 계정 로그인이 있으면 이전 화면의 콜백과 토스트는 건너뛴다.
    const epoch = getAccountEpoch();

    // 1️⃣ 즉시 UI에 추가 (임시 ID)
    const newBook = {
      bookId: 0, // 임시값
      ...book,
      totalPage: book.totalPage || 0, // null을 0으로 변환
      type,
      status,
      readPage: 0,
      startDate: new Date().toISOString(),
      endDate: new Date().toISOString(),
      createDate: new Date().toISOString()
    };
    const tempId = addBookLocally(newBook);

    // 2️⃣ 모달 즉시 닫기 (사용자 경험 개선)
    onClose();

    try {
      // 3️⃣ 백그라운드 API 호출
      const now = new Date().toISOString();
      const realId = await addUserBook({
        ...book,
        type,
        status,
        readPage: 0,
        startDate: now,
        endDate: now,
        createDate: now,
      });

      if (epoch !== getAccountEpoch()) return;

      // 4️⃣ 성공: 임시 ID → 실제 ID 교체
      updateBookId(tempId, realId);

      // 5️⃣ 성공 콜백 호출 (페이지 목록 갱신)
      onSuccess?.();

      // 6️⃣ 성공 토스트
      toast.success(`"${book.title}" 책이 추가되었습니다`);

    } catch (e) {
      if (epoch !== getAccountEpoch()) return;
      // 6️⃣ 실패: 롤백 + 에러 토스트
      removeBookLocally(tempId);
      toast.error('책 추가에 실패했습니다. 다시 시도해주세요.');
      console.error("Failed to add book", e);
    }
  };

  if (!isOpen) return null;

  const showWish = !allowedActions || allowedActions.includes('wish');
  const showHave = !allowedActions || allowedActions.includes('have');
  const showBorrow = !allowedActions || allowedActions.includes('borrow');
  const effectiveStatus = defaultStatus || 'reading';

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="w-full max-w-md backdrop-blur-xl rounded-3xl overflow-hidden flex flex-col max-h-[80vh] shadow-2xl
            bg-white/95 border border-gray-200
            dark:bg-[#1c1c1e]/95 dark:border-white/10"
          onClick={e => e.stopPropagation()}
        >
          {/* Header & Search Input */}
          <div className="p-4 border-b border-gray-200 dark:border-white/10">
            <div className="flex justify-between items-center mb-4 text-gray-900 dark:text-[#f0f0f0]">
              <h2 className="text-xl font-bold">도서 검색 및 추가</h2>
              <button onClick={onClose} className="p-2 rounded-full transition-colors text-gray-500 hover:bg-gray-100 dark:text-[#a0a0a0] dark:hover:bg-white/8">
                ✕
              </button>
            </div>
            <input
              type="text"
              placeholder="책 제목이나 저자를 입력하세요"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              className="w-full rounded-xl px-4 py-3 transition-all font-light focus:outline-none focus:ring-2
                bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary/40 focus:ring-primary/10
                dark:bg-white/6 dark:border-white/10 dark:text-[#f0f0f0] dark:placeholder-[#666] dark:focus:border-accent/40 dark:focus:ring-accent/10"
              autoFocus
            />
          </div>

          {/* Search Results */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading && <SearchResultSkeleton count={3} />}

            {!loading && query.length > 1 && results.length === 0 && (
              <div className="text-center py-4 text-gray-500 dark:text-[#666]">검색 결과가 없습니다.</div>
            )}

            {results.map((book, index) => (
              <div key={book.isbn || `book-${index}`} className="flex gap-4 p-3 rounded-2xl transition-colors shadow-sm
                bg-white border border-gray-100 hover:bg-gray-50
                dark:bg-white/5 dark:border-white/8 dark:hover:bg-white/8">
                {book.coverUrl ? (
                  <img src={book.coverUrl} alt={book.title} className="w-16 h-24 object-cover rounded-lg shadow-md" />
                ) : (
                  <div className="w-16 h-24 rounded-lg flex items-center justify-center text-xs bg-gray-100 text-gray-400 dark:bg-white/10 dark:text-[#666]">No Image</div>
                )}

                <div className="flex-1 flex flex-col">
                  <h3 className="font-medium line-clamp-2 leading-tight text-gray-900 dark:text-[#f0f0f0]">{book.title}</h3>
                  <p className="text-sm mt-1 text-gray-600 dark:text-[#a0a0a0]">{book.author}</p>
                  <p className="text-xs text-gray-400 dark:text-[#666]">{book.publisher} · {book.pubDate}</p>

                  <div className="mt-auto pt-2 flex gap-2">
                    {showWish && (
                      <button
                        onClick={() => handleAddBook(book, 'wish', 'none')}
                        disabled={savingIsbn === book.isbn}
                        className="flex-1 py-1.5 px-2 bg-pink-50 hover:bg-pink-100 text-pink-600 text-xs rounded-lg transition-colors disabled:opacity-50"
                      >
                        {savingIsbn === book.isbn ? '저장 중...' : '위시리스트'}
                      </button>
                    )}
                    {showHave && (
                      <>
                        <button
                          onClick={() => handleAddBook(book, 'have', 'waiting')}
                          disabled={savingIsbn === book.isbn}
                          className="flex-1 py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs rounded-lg transition-colors disabled:opacity-50"
                        >
                          {savingIsbn === book.isbn ? '저장 중...' : '소장/대기중'}
                        </button>
                        <button
                          onClick={() => handleAddBook(book, 'have', 'reading')}
                          disabled={savingIsbn === book.isbn}
                          className="flex-1 py-1.5 px-2 bg-blue-100 hover:bg-blue-200 text-blue-700 text-xs rounded-lg transition-colors disabled:opacity-50"
                        >
                          {savingIsbn === book.isbn ? '저장 중...' : '소장/읽기시작'}
                        </button>
                      </>
                    )}
                    {showBorrow && (
                      <>
                        <button
                          onClick={() => handleAddBook(book, 'borrow', 'waiting')}
                          disabled={savingIsbn === book.isbn}
                          className="flex-1 py-1.5 px-2 bg-green-50 hover:bg-green-100 text-green-600 text-xs rounded-lg transition-colors disabled:opacity-50"
                        >
                          {savingIsbn === book.isbn ? '저장 중...' : '대여/대기중'}
                        </button>
                        <button
                          onClick={() => handleAddBook(book, 'borrow', 'reading')}
                          disabled={savingIsbn === book.isbn}
                          className="flex-1 py-1.5 px-2 bg-green-100 hover:bg-green-200 text-green-700 text-xs rounded-lg transition-colors disabled:opacity-50"
                        >
                          {savingIsbn === book.isbn ? '저장 중...' : '대여/읽기시작'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Infinite scroll observer target */}
            {!loading && results.length > 0 && (
              <div ref={observerTarget} className="py-2">
                {loadingMore && (
                  <div className="text-center text-sm text-gray-400 dark:text-[#666]">더 많은 책 불러오는 중...</div>
                )}
                {!loadingMore && !hasMore && (
                  <div className="text-center text-sm text-gray-400 dark:text-[#666]">모든 검색 결과를 확인했습니다.</div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
