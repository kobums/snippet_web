import { create } from 'zustand';
import { UserBookDto } from '@/types/library';

interface SearchModalConfig {
  allowedActions?: ('wish' | 'have' | 'borrow')[];
  defaultStatus?: 'waiting' | 'reading' | 'completed' | 'dropped';
  onSuccess?: () => void;
}

interface UIStore {
  // Book Record Modal
  selectedBook: UserBookDto | null;
  openBookRecord: (book: UserBookDto) => void;
  closeBookRecord: () => void;
  updateSelectedBook: (updates: Partial<UserBookDto>) => void;

  // Book Search Modal
  isSearchModalOpen: boolean;
  searchModalConfig: SearchModalConfig;
  openSearchModal: (config?: SearchModalConfig) => void;
  closeSearchModal: () => void;

  /** 로그아웃·계정 삭제 때 열린 모달과 선택한 책을 비운다. */
  reset: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  reset: () => set({ selectedBook: null, isSearchModalOpen: false, searchModalConfig: {} }),

  selectedBook: null,
  openBookRecord: (book) => set({ selectedBook: book }),
  closeBookRecord: () => set({ selectedBook: null }),
  updateSelectedBook: (updates) => set(s => ({
    selectedBook: s.selectedBook ? { ...s.selectedBook, ...updates } : null,
  })),

  isSearchModalOpen: false,
  searchModalConfig: {},
  openSearchModal: (config = {}) => set({
    isSearchModalOpen: true,
    searchModalConfig: config,
  }),
  closeSearchModal: () => set({ isSearchModalOpen: false }),
}));
