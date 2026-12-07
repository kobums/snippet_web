"use client"

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { RecordDto, RecordAddRequestDto } from '@/types/record';
import { UserBookDto } from '@/types/library';
import { getRecords, createRecord } from '@/lib/recordApi';
import { getUserBooks } from '@/lib/userBookApi';
import { handleApiError } from '@/lib/errorHandler';
import { formatDate } from '@/lib/util';
import { useUIStore } from '@/stores/useUIStore';
import { useRecordStore } from '@/stores/useRecordStore';
import RecordForm from '@/components/dashboard/record/RecordForm';
import { RecordCardSkeleton } from '@/components/ui/skeleton';
import OcrButton from '@/components/ui/OcrButton';

type RecordType = 'diary' | 'snippet' | 'review';
type SortOption = 'newest' | 'oldest';

/* RecordForm 내부에서 쓰는 RecordTab 타입과 매핑 */
type FormTab = 'diary' | 'underline' | 'review';
const apiTypeToFormTab: Record<RecordType, FormTab> = {
  diary: 'diary',
  snippet: 'underline',
  review: 'review',
};

interface RecordListPageProps {
  type: RecordType;
  title: string;
  description: string;
}

export default function RecordListPage({ type, title, description }: RecordListPageProps) {
  const [records, setRecords] = useState<RecordDto[]>([]);
  const [books, setBooks] = useState<UserBookDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [showSortMenu, setShowSortMenu] = useState(false);

  /* 작성 폼 */
  const [showForm, setShowForm] = useState(false);
  const [formBook, setFormBook] = useState<number | ''>('');
  const [formText, setFormText] = useState('');
  const [formPage, setFormPage] = useState<number | ''>('');
  const [formTag, setFormTag] = useState('');
  const [formPublic, setFormPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { openBookRecord } = useUIStore();
  const recordVersion = useRecordStore(s => s.version);
  const bumpRecords = useRecordStore(s => s.bump);

  // recordVersion이 바뀌어 다시 조회할 때는 받아 오는 동안 스켈레톤을 켠다.
  // 첫 조회는 loading 초깃값이 true라 켤 필요가 없다.
  const [requestedVersion, setRequestedVersion] = useState(recordVersion);
  if (requestedVersion !== recordVersion) {
    setRequestedVersion(recordVersion);
    setLoading(true);
  }

  useEffect(() => {
    Promise.all([getRecords(), getUserBooks()])
      .then(([allRecords, allBooks]) => {
        setRecords(allRecords.filter(r => r.type === type));
        setBooks(allBooks);
      })
      .catch(e => handleApiError(e, '기록을 불러오는데 실패했습니다.'))
      .finally(() => setLoading(false));
    // recordVersion: 다른 화면(책 상세 모달 등)에서 기록이 바뀌면 다시 조회
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordVersion]);

  const handleSubmit = async () => {
    if (!formText.trim()) return;
    if (formBook === '') { alert('책을 선택해 주세요.'); return; }
    const selectedBook = books.find(b => b.bookId === Number(formBook));
    const totalPage = selectedBook?.totalPage;
    if (formPage !== '' && (Number(formPage) < 0 || (totalPage ? Number(formPage) > totalPage : false))) {
      alert(`0~${totalPage}p 사이로 입력해주세요`);
      return;
    }
    setSubmitting(true);
    try {
      const payload: RecordAddRequestDto = {
        type,
        text: formText.trim(),
        tag: formTag.trim() || undefined,
        relatedPage: formPage !== '' ? Number(formPage) : undefined,
        isPublic: type === 'snippet' ? formPublic : false,
      };
      await createRecord(Number(formBook), payload);
      bumpRecords();
      setFormText(''); setFormTag(''); setFormPage(''); setFormPublic(false); setShowForm(false);
      const allRecords = await getRecords();
      setRecords(allRecords.filter(r => r.type === type));
      toast.success('기록이 저장되었습니다!');
    } catch (e) {
      handleApiError(e, '기록 저장에 실패했습니다.', 'alert');
    } finally {
      setSubmitting(false);
    }
  };

  const recordableBooks = books.filter(b => b.status === 'reading' || b.status === 'completed');

  const filteredRecords = [...records]
    .filter(r => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return r.text.toLowerCase().includes(q) || (r.tag ?? '').toLowerCase().includes(q) || r.bookTitle.toLowerCase().includes(q);
    })
    .sort((a, b) => sortOption === 'newest'
      ? new Date(b.createDate).getTime() - new Date(a.createDate).getTime()
      : new Date(a.createDate).getTime() - new Date(b.createDate).getTime()
    );

  return (
    <div className="flex-1 px-4 sm:px-6 md:px-8 py-4 sm:py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-[#f0f0f0]">{title}</h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-[#a0a0a0] mt-1">{description} · {records.length}개</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <OcrButton
            onExtract={(text) => {
              setFormText(prev => prev ? `${prev}\n\n${text}` : text);
              setShowForm(true);
            }}
          />
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl liquid-button text-sm flex-1 sm:flex-none justify-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            새로 작성
          </button>
        </div>
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <div className="relative flex-1">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#666]">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="내용, 태그, 책 제목으로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 text-sm text-gray-800 dark:text-[#d0d0d0] placeholder-gray-400 dark:placeholder-[#666] focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent/40 transition-all"
          />
        </div>
        <div className="relative sm:w-auto">
          <button
            onClick={() => setShowSortMenu(p => !p)}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/60 border border-gray-200 dark:bg-white/5 dark:border-white/8 text-sm text-gray-600 dark:text-[#a0a0a0] hover:bg-white dark:hover:bg-white/10 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="18" x2="8" y2="18"/>
            </svg>
            {sortOption === 'newest' ? '최신순' : '오래된순'}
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
      </div>

      {/* Record Form */}
      {showForm && (
        <div className="mb-6">
          <RecordForm
            formType={apiTypeToFormTab[type]}
            formBook={formBook} setFormBook={setFormBook}
            formText={formText} setFormText={setFormText}
            formPage={formPage} setFormPage={setFormPage}
            formTag={formTag} setFormTag={setFormTag}
            formPublic={formPublic} setFormPublic={setFormPublic}
            submitting={submitting}
            recordableBooks={recordableBooks}
            onSubmit={handleSubmit}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {/* Record List */}
      {loading ? (
        <RecordCardSkeleton count={3} />
      ) : filteredRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 dark:text-[#666]">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14.5 2 14.5 8 20 8"/>
          </svg>
          <p className="text-sm">{searchQuery ? '검색 결과가 없습니다' : '작성된 기록이 없습니다'}</p>
          {!searchQuery && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 text-sm text-accent hover:text-accent/80 transition-colors"
            >
              첫 기록을 작성해보세요
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {filteredRecords.map(record => (
            <div
              key={record.id}
              onClick={() => {
                const found = books.find(b => b.bookId === record.bookId);
                if (found) openBookRecord(found);
              }}
              className="liquid-panel p-4 cursor-pointer hover:scale-[1.01] transition-transform group"
            >
              {/* 헤더 */}
              <div className="flex items-center gap-2 mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 dark:text-[#666] shrink-0">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14.5 2 14.5 8 20 8"/>
                </svg>
                <span className="text-xs font-semibold text-gray-900 dark:text-[#f0f0f0] truncate">
                  {record.tag ? `@${record.tag}` : title}
                </span>
                {record.type === 'snippet' && record.isPublic && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-accent/10 text-accent shrink-0">공개</span>
                )}
                <span className="text-[10px] text-gray-400 dark:text-[#666] ml-auto tabular-nums shrink-0">{formatDate(record.createDate)}</span>
              </div>

              <div className="border-t border-gray-100 dark:border-white/8 pt-3 flex flex-col gap-2">
                {/* 책 제목 */}
                <div className="flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 dark:text-[#666] shrink-0">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                  </svg>
                  <span className="text-xs text-gray-500 dark:text-[#a0a0a0] truncate group-hover:text-accent transition-colors">{record.bookTitle}</span>
                </div>

                {/* 페이지 */}
                <p className="text-xs text-gray-400 dark:text-[#666]">p.{record.relatedPage}</p>

                {/* 본문 */}
                <p className="text-sm text-gray-700 dark:text-[#d0d0d0] leading-relaxed whitespace-pre-wrap line-clamp-4">{record.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
