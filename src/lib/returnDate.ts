/**
 * 빌린 책 반납 기한 계산 (대시보드 패널과 /books/borrow 페이지가 같이 쓴다)
 */
import { toLocalISO } from './util';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** 반납 연기 한 번에 늘리는 날 수 */
const RETURN_EXTEND_DAYS = 7;

/** 로컬 자정으로 맞춘 Date */
function startOfDay(date: string | Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export interface ReturnDueInfo {
  /** "연체 N일" / "오늘 반납" / "D-N" */
  label: string;
  /** 글자색 클래스 */
  color: string;
  /** 배경·테두리 클래스 */
  bg: string;
}

/** 반납일까지 남은 날로 배지 문구·색을 정한다. 반납일이 없으면 null */
export function getReturnDueInfo(returnDate: string | null | undefined): ReturnDueInfo | null {
  if (!returnDate) return null;
  const diff = Math.round((startOfDay(returnDate).getTime() - startOfDay(new Date()).getTime()) / MS_PER_DAY);

  if (diff < 0) return { label: `연체 ${-diff}일`, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/20' };
  if (diff === 0) return { label: '오늘 반납', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 border-orange-200 dark:bg-orange-500/10 dark:border-orange-500/20' };
  if (diff <= 3) return { label: `D-${diff}`, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 border-orange-200 dark:bg-orange-500/10 dark:border-orange-500/20' };
  return { label: `D-${diff}`, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 border-green-200 dark:bg-green-500/10 dark:border-green-500/20' };
}

/** 반납일이 오늘보다 앞이면 연체 */
export function isOverdue(returnDate: string | null | undefined): boolean {
  if (!returnDate) return false;
  return startOfDay(returnDate) < startOfDay(new Date());
}

/** 반납 연기용 새 날짜: 기존 반납일 +7일 ("YYYY-MM-DD") */
export function extendedReturnDate(returnDate: string): string {
  const target = new Date(returnDate.split('T')[0]);
  target.setDate(target.getDate() + RETURN_EXTEND_DAYS);
  return toLocalISO(target);
}
