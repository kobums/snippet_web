export interface SuggestionDto {
  id: number;
  category: string;
  title: string;
  content: string;
  status: string;
  createDate: string;
}

export interface AddSuggestionRequest {
  category: string;
  title: string;
  content: string;
}

// ---------- 관리자용 ----------

export interface AdminSuggestionDto {
  id: number;
  userEmail: string;
  userName: string;
  pushAvailable: boolean;
  category: string; // "FEATURE" | "BUG" | "IMPROVEMENT" | "OTHER"
  title: string | null;
  content: string;
  status: string; // "PENDING" | "COMPLETED"
  answer: string | null;
  answerDate: string | null;
  createDate: string;
}

export interface AnswerSuggestionRequest {
  answer: string;
  status?: string;
}
