"use client"

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { UserBookDto } from '@/types/library';
import { RecordDto, RecordAddRequestDto } from '@/types/record';
import { ReadingSessionDto } from '@/types/readingSession';
import { createRecord, getMonthlyRecords } from '@/lib/recordApi';
import { getAllSessions } from '@/lib/readingSessionApi';
import { handleApiError } from '@/lib/errorHandler';
import { useBookStore } from '@/stores/useBookStore';
import { useRecordStore } from '@/stores/useRecordStore';
import PanelToolbar, { TabItem, SortItem, NewMenuItem } from '@/components/ui/PanelToolbar';
import RecordForm from './record/RecordForm';
import RecordList from './record/RecordList';
import BookRecordModal from '@/components/modal/BookRecordModal';
import SessionDetailModal from '@/components/modal/SessionDetailModal';

type RecordTab = 'diary' | 'underline' | 'review';
type AllTab = RecordTab | 'session';
type SortOption = 'newest' | 'oldest';

const recordTabs: TabItem<AllTab>[] = [
  {
    key: 'diary',
    label: '이달의 일기',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  },
  {
    key: 'underline',
    label: '이달의 밑줄',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a3 3 0 1 1 1.32-1.32L7 12V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v8l2.34 5.68a3 3 0 1 1-1.32 1.32L12 14Z"/></svg>,
  },
  {
    key: 'review',
    label: '이달의 리뷰',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  },
  {
    key: 'session',
    label: '이달의 세션',
    icon: <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  },
];

const sortOpts: SortItem<SortOption>[] = [
  { key: 'newest', label: '최신순' },
  { key: 'oldest', label: '오래된순' },
];

const newMenuItems: NewMenuItem[] = recordTabs
  .filter(t => t.key !== 'session')
  .map(t => ({
    key: t.key,
    label: t.label.replace('이달의 ', '') + ' 작성',
    icon: t.icon,
  }));

/* 탭 → API type 매핑 */
const tabToApiType: Record<RecordTab, RecordAddRequestDto['type']> = {
  diary: 'diary',
  underline: 'snippet',
  review: 'review',
};

/* 탭 → 전용 페이지 URL */
const tabToUrl: Record<AllTab, string> = {
  diary: '/record/diary',
  underline: '/record/snippet',
  review: '/record/review',
  session: '/record/session',
};

interface BookRecordPanelProps {
  books: UserBookDto[];
}

export default function BookRecordPanel({ books }: BookRecordPanelProps) {
  const [activeTab, setActiveTab] = useState<AllTab>('diary');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  /* 기록 작성 폼 상태 */
  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState<RecordTab>('diary');
  const [formBook, setFormBook] = useState<number | ''>('');
  const [formText, setFormText] = useState('');
  const [formPage, setFormPage] = useState<number | ''>('');
  const [formTag, setFormTag] = useState('');
  const [formPublic, setFormPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /* 기록 목록 상태 */
  const [records, setRecords] = useState<RecordDto[]>([]);
  const [recordLoading, setRecordLoading] = useState(false);

  /* 세션 목록 상태 */
  const [sessions, setSessions] = useState<ReadingSessionDto[]>([]);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<ReadingSessionDto | null>(null);

  /* 모달 상태 */
  // 고른 책의 id만 들고, 모달에는 목록의 최신 데이터를 넘긴다.
  // (스냅샷을 넘기면 모달에서 저장한 값이 모달의 책 데이터에 반영되지 않아, 같은 값을 다시
  //  입력하면 "바뀐 게 없다"는 비교가 옛값 기준으로 돌았다.)
  const [modalBookId, setModalBookId] = useState<number | null>(null);
  const modalBook = modalBookId == null ? null : books.find(b => b.id === modalBookId) ?? null;

  const { selectedYear, selectedMonth } = useBookStore();
  const recordVersion = useRecordStore(s => s.version);
  const bumpRecords = useRecordStore(s => s.bump);

  const isSessionTab = activeTab === 'session';

  /* 조회 조건이 바뀌면(첫 렌더 포함 — 초깃값 null) 받아 오는 동안 로딩 표시를 켠다.
     조건은 아래 두 effect의 의존성과 같고, 조회 자체는 effect가 한다. */
  const recordQueryKey = `${activeTab}|${selectedYear}|${selectedMonth}|${recordVersion}`;
  const [requestedRecordKey, setRequestedRecordKey] = useState<string | null>(null);
  if (requestedRecordKey !== recordQueryKey) {
    setRequestedRecordKey(recordQueryKey);
    if (!isSessionTab) setRecordLoading(true);
  }

  const sessionQueryKey = `${activeTab}|${selectedYear}|${selectedMonth}`;
  const [requestedSessionKey, setRequestedSessionKey] = useState<string | null>(null);
  if (requestedSessionKey !== sessionQueryKey) {
    setRequestedSessionKey(sessionQueryKey);
    if (isSessionTab) setSessionLoading(true);
  }

  /* 기록 탭: 월별 기록 로딩 */
  useEffect(() => {
    if (isSessionTab) return;
    // 탭·월이 바뀐 뒤 늦게 도착한 이전 응답은 버린다
    let ignore = false;
    getMonthlyRecords(tabToApiType[activeTab as RecordTab], selectedYear, selectedMonth)
      .then(data => { if (!ignore) setRecords(data); })
      .catch(e => { if (!ignore) handleApiError(e, '기록 불러오기 실패'); })
      .finally(() => { if (!ignore) setRecordLoading(false); });
    return () => { ignore = true; };
    // recordVersion: 책 상세 모달 등 다른 화면에서 기록이 바뀌면 다시 조회
  }, [activeTab, selectedYear, selectedMonth, recordVersion]);

  /* 세션 탭: 전체 조회 후 월 필터 */
  useEffect(() => {
    if (!isSessionTab) return;
    let ignore = false;
    getAllSessions()
      .then(all => {
        if (ignore) return;
        setSessions(all.filter(s => {
          const d = new Date(s.sessionDate);
          return d.getFullYear() === selectedYear && d.getMonth() + 1 === selectedMonth;
        }));
      })
      .catch(e => { if (!ignore) handleApiError(e, '세션 불러오기 실패'); })
      .finally(() => { if (!ignore) setSessionLoading(false); });
    return () => { ignore = true; };
  }, [activeTab, selectedYear, selectedMonth]);

  const openForm = (tab: RecordTab = activeTab as RecordTab) => {
    setFormType(tab);
    setActiveTab(tab);
    setShowForm(true);
  };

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
        type: tabToApiType[formType],
        text: formText.trim(),
        tag: formTag.trim() || undefined,
        relatedPage: formPage !== '' ? Number(formPage) : undefined,
        isPublic: tabToApiType[formType] === 'snippet' ? formPublic : false,
      };
      await createRecord(Number(formBook), payload);
      // 목록은 bumpRecords로 바뀐 recordVersion을 보고 위 effect가 다시 받아 온다.
      // (여기서 또 받으면 같은 목록을 두 번 조회하고, 그 응답은 탭·월이 바뀐 뒤에도 목록을 덮었다.
      //  그 조회가 실패하면 저장은 됐는데 저장 실패 알림이 떴다.)
      bumpRecords();
      setFormText(''); setFormTag(''); setFormPage(''); setFormPublic(false); setShowForm(false);
      toast.success('기록이 저장되었습니다!');
    } catch (e) {
      handleApiError(e, '기록 저장에 실패했습니다.', 'alert');
    } finally {
      setSubmitting(false);
    }
  };

  const recordableBooks = books.filter(b => b.status === 'reading' || b.status === 'completed');

  const displayRecords = [...records]
    .filter(r => !searchQuery || r.text.includes(searchQuery) || (r.tag ?? '').includes(searchQuery))
    .sort((a, b) => sortOption === 'newest'
      ? new Date(b.createDate).getTime() - new Date(a.createDate).getTime()
      : new Date(a.createDate).getTime() - new Date(b.createDate).getTime()
    );

  const displaySessions = [...sessions]
    .sort((a, b) => sortOption === 'newest'
      ? new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()
      : new Date(a.sessionDate).getTime() - new Date(b.sessionDate).getTime()
    );

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}시간 ${m}분`;
    if (m > 0) return `${m}분`;
    return `${seconds}초`;
  };

  return (
    <div className="liquid-panel p-4 sm:p-5 md:p-6 relative z-10 flex flex-col">
      <h3 className="text-gray-900 dark:text-[#f0f0f0] font-semibold text-base sm:text-lg flex items-center gap-2 mb-4 sm:mb-5 shrink-0">독서 기록</h3>

      <PanelToolbar<AllTab, SortOption>
        tabs={recordTabs}
        activeTab={activeTab}
        onTabChange={(tab) => { setActiveTab(tab); setShowForm(false); setSearchQuery(''); }}
        sortOptions={sortOpts}
        activeSort={sortOption}
        onSortChange={setSortOption}
        searchEnabled={!isSessionTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="기록 내용 검색..."
        expandUrl={tabToUrl[activeTab]}
        onNew={isSessionTab ? undefined : () => openForm()}
        newMenuItems={isSessionTab ? undefined : newMenuItems}
        onNewMenuItem={(key) => openForm(key as RecordTab)}
      />

      {!isSessionTab && showForm && (
        <RecordForm
          formType={formType}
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
      )}

      {isSessionTab ? (
        <div>
          {sessionLoading ? (
            <div className="space-y-2 mt-1">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-gray-100/60 dark:bg-white/8 animate-pulse" />
              ))}
            </div>
          ) : displaySessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400 dark:text-[#666]">
              <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-2 opacity-40">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              <p className="text-xs">이달의 독서 세션이 없습니다</p>
            </div>
          ) : (
            <div className="space-y-2 mt-1">
              {displaySessions.map(s => (
                <div key={s.id} onClick={() => setSelectedSession(s)} className="bg-white/60 border border-gray-100 dark:bg-white/5 dark:border-white/8 rounded-xl px-4 py-3 flex items-center gap-3 hover:bg-white dark:hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-800 dark:text-[#d0d0d0] truncate">{s.bookTitle}</p>
                    <p className="text-[11px] text-gray-400 dark:text-[#666] mt-0.5">
                      {new Date(s.sessionDate).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}
                      {' · '}
                      {s.startPage}p → {s.endPage}p
                    </p>
                  </div>
                  <div className="flex flex-col items-end shrink-0 gap-0.5">
                    <span className="text-xs font-semibold text-accent">{formatDuration(s.durationSeconds)}</span>
                    <span className="text-[11px] text-emerald-600 font-medium">+{s.pagesRead}p</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <RecordList records={displayRecords} loading={recordLoading} onOpenForm={() => openForm()} onRecordClick={(bookId) => {
            const found = books.find(b => b.bookId === bookId);
            if (found) setModalBookId(found.id);
          }} />
        </div>
      )}

      <BookRecordModal
        isOpen={!!modalBook}
        onClose={() => setModalBookId(null)}
        book={modalBook}
      />
      <SessionDetailModal session={selectedSession} onClose={() => setSelectedSession(null)} />

      {!isSessionTab && !showForm && displayRecords.length > 0 && (
        <button onClick={() => openForm()}
          className="mt-3 sm:mt-4 flex items-center gap-2 text-xs sm:text-sm text-gray-400 dark:text-[#666] hover:text-gray-600 dark:hover:text-[#a0a0a0] transition-colors px-3 sm:px-4 py-2 sm:py-2.5 w-full border-t border-gray-50">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          새 페이지
        </button>
      )}
    </div>
  );
}
