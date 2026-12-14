"use client"

import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ReadingSessionDto } from '@/types/readingSession';
import { formatDuration } from '@/lib/util';
import { ArrowRightIcon, BookIcon, CalendarIcon, ClockIcon } from '@/components/ui/icons';

interface Props {
  session: ReadingSessionDto | null;
  onClose: () => void;
}

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
    });
  } catch { return dateStr; }
}

function formatPace(secondsPerPage: number) {
  if (secondsPerPage <= 0) return '-';
  return `${(secondsPerPage / 60).toFixed(1)} 분/페이지`;
}

function formatSpeed(secondsPerPage: number) {
  if (secondsPerPage <= 0) return '-';
  return `시간당 약 ${Math.round(3600 / secondsPerPage)}페이지`;
}

export default function SessionDetailModal({ session, onClose }: Props) {
  if (!session) return null;

  const progress = session.endPage > session.startPage
    ? Math.min((session.pagesRead / (session.endPage - session.startPage + 1)) * 100, 100)
    : 0;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 40, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.96 }}
          className="w-full max-w-md backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl
            bg-white/95 border border-gray-200
            dark:bg-[#1c1c1e]/95 dark:border-white/10"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-100 dark:border-white/8">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {session.bookCoverUrl ? (
                  <img src={session.bookCoverUrl} alt={session.bookTitle}
                    className="w-12 h-16 object-cover rounded-lg shadow-sm shrink-0" />
                ) : (
                  <div className="w-12 h-16 rounded-lg flex items-center justify-center shrink-0 bg-gray-100 dark:bg-white/10">
                    <BookIcon size={18} strokeWidth={1.5} className="text-gray-400 dark:text-[#666]" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-base font-bold line-clamp-2 leading-tight text-gray-900 dark:text-[#f0f0f0]">{session.bookTitle}</h2>
                  <span className="inline-block mt-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-[#a0a0a0]">독서 세션</span>
                </div>
              </div>
              <button onClick={onClose} className="p-2 rounded-full transition-colors shrink-0 ml-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-[#666] dark:hover:text-[#f0f0f0] dark:hover:bg-white/8">✕</button>
            </div>

            {/* Date */}
            <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 bg-gray-50 dark:bg-white/6">
              <CalendarIcon size={14} className="shrink-0 text-gray-400 dark:text-[#666]" />
              <span className="text-sm font-medium text-gray-700 dark:text-[#d0d0d0]">{formatDate(session.sessionDate)}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="p-6 space-y-5">
            {/* 핵심 지표 2개 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-4 bg-gray-50 dark:bg-white/6">
                <div className="flex items-center gap-1.5 mb-2">
                  <ClockIcon size={14} className="text-accent" />
                  <span className="text-xs text-gray-500 dark:text-[#a0a0a0]">독서 시간</span>
                </div>
                <p className="text-lg font-bold text-gray-900 dark:text-[#f0f0f0]">{formatDuration(session.durationSeconds)}</p>
              </div>
              <div className="rounded-2xl p-4 bg-gray-50 dark:bg-white/6">
                <div className="flex items-center gap-1.5 mb-2">
                  <BookIcon size={14} className="text-emerald-500" />
                  <span className="text-xs text-gray-500 dark:text-[#a0a0a0]">읽은 페이지</span>
                </div>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">+{session.pagesRead}p</p>
              </div>
            </div>

            {/* 페이지 진행 */}
            <div>
              <p className="text-xs font-medium mb-2 text-gray-500 dark:text-[#a0a0a0]">페이지 진행</p>
              <div className="rounded-2xl p-4 bg-gray-50 dark:bg-white/6">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-center">
                    <p className="text-[10px] mb-0.5 text-gray-400 dark:text-[#666]">시작</p>
                    <p className="text-base font-bold text-gray-800 dark:text-[#f0f0f0]">{session.startPage}<span className="text-xs font-normal ml-0.5 text-gray-400 dark:text-[#666]">p</span></p>
                  </div>
                  <ArrowRightIcon className="text-gray-300 dark:text-white/20" />
                  <div className="text-center">
                    <p className="text-[10px] mb-0.5 text-gray-400 dark:text-[#666]">종료</p>
                    <p className="text-base font-bold text-gray-800 dark:text-[#f0f0f0]">{session.endPage}<span className="text-xs font-normal ml-0.5 text-gray-400 dark:text-[#666]">p</span></p>
                  </div>
                </div>
                <div className="w-full rounded-full h-1.5 overflow-hidden bg-gray-200 dark:bg-white/10">
                  <div
                    className="h-full bg-accent rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 읽기 속도 */}
            <div>
              <p className="text-xs font-medium mb-2 text-gray-500 dark:text-[#a0a0a0]">읽기 속도</p>
              <div className="rounded-2xl px-4 py-3 flex items-center gap-3 bg-gray-50 dark:bg-white/6">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-400 dark:text-[#666]">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
                </svg>
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-[#f0f0f0]">{formatPace(session.secondsPerPage)}</p>
                  <p className="text-xs mt-0.5 text-gray-400 dark:text-[#666]">{formatSpeed(session.secondsPerPage)}</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
