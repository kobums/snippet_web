/** 독서 상태 배지 (대시보드 패널용) */
export const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  wish: { text: '갖고싶은', color: 'bg-accent/20 text-accent' },
  waiting: { text: '대기중', color: 'bg-warning/20 text-warning' },
  reading: { text: '읽는중', color: 'bg-info/20 text-info' },
  completed: { text: '완독', color: 'bg-secondary/20 text-secondary' },
  dropped: { text: '중단', color: 'bg-white/10 text-white/50' },
};

/** 독서 상태 배지 (서재 하위 페이지 카드용, 다크 모드 색 포함). 모르는 상태는 none으로 보여 준다 */
export const BOOK_PAGE_STATUS_LABELS: Record<string, { text: string; color: string }> = {
  waiting:   { text: '대기중', color: 'bg-warning/15 text-amber-700 dark:text-amber-400' },
  reading:   { text: '읽는중', color: 'bg-info/15 text-info' },
  completed: { text: '완독',   color: 'bg-secondary/15 text-secondary' },
  dropped:   { text: '중단',   color: 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-[#a0a0a0]' },
  none:      { text: '미정',   color: 'bg-gray-100 text-gray-400 dark:bg-white/10 dark:text-[#666]' },
};

export const TYPE_LABELS: Record<string, string> = {
  wish: '갖고싶은',
  have: '보유중',
  borrow: '빌린 책',
};
