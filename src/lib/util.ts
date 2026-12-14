/**
 * 전역 유틸리티 함수 모음
 */

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Date를 로컬 날짜 기준 "YYYY-MM-DD"로 (서버에 보내는 날짜 문자열 형식)
 * @example toLocalISO(new Date(2026, 2, 5)) → "2026-03-05"
 */
export const toLocalISO = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/**
 * 날짜 문자열을 "YYYY-MM-DD" 형식으로 포맷
 * @example formatDate("2026-03-05T00:00:00") → "2026-03-05"
 */
export const formatDate = (dateString?: string | Date | null): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return toLocalISO(d);
};

/**
 * 날짜 문자열을 점으로 구분한 "YYYY.MM.DD"로
 * @example formatDotDate("2026-03-05") → "2026.03.05"
 */
export const formatDotDate = (dateString: string): string => {
  const d = new Date(dateString);
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
};

/**
 * 초 단위 시간을 "N시간 N분" / "N분 N초" / "N초"로
 * @example formatDuration(3725) → "1시간 2분"
 */
export const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
};

/**
 * 읽기 진행률(%) 계산
 * @example calcProgress(30, 100) → 30
 */
export const calcProgress = (readPage: number, totalPage: number): number => {
  if (!totalPage || totalPage <= 0) return 0;
  return Math.min(Math.round((readPage / totalPage) * 100), 100);
};

/**
 * 제목·저자에 검색어가 들어간 책만 (대소문자 무시, 검색어가 비면 전부)
 */
export const filterBooksByQuery = <T extends { title: string; author: string }>(books: T[], query: string): T[] => {
  if (!query) return books;
  const q = query.toLowerCase();
  return books.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
};

/**
 * 문자열을 지정한 길이로 자르고 "..." 추가
 * @example truncate("긴 제목의 책", 6) → "긴 제목..."
 */
export const truncate = (str: string, maxLength: number): string => {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '...';
};

/**
 * 숫자에 천 단위 구분자 추가
 * @example formatNumber(12345) → "12,345"
 */
export const formatNumber = (num: number): string => {
  return num.toLocaleString('ko-KR');
};
