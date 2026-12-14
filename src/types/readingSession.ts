export interface StreakDto {
  currentStreak: number;
  maxStreak: number;
  lastReadDate: string | null;
}

export interface ReadingSessionDto {
  id: number;
  userBookId: number;
  bookId: number;
  bookTitle: string;
  bookCoverUrl: string;
  durationSeconds: number;
  startPage: number;
  endPage: number;
  pagesRead: number;
  secondsPerPage: number;
  sessionDate: string;
  createDate: string;
}

export interface AddSessionRequest {
  userBookId: number;
  durationSeconds: number;
  startPage: number;
  endPage: number;
  sessionDate: string;
}
