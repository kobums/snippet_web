import { create } from 'zustand';
import { UserBookDto } from '@/types/library';

interface SearchModalConfig {
  allowedActions?: ('wish' | 'have' | 'borrow')[];
  defaultStatus?: 'waiting' | 'reading' | 'completed' | 'dropped';
  onSuccess?: () => void;
}

interface UIState {
  selectedBook: UserBookDto | null;
  isSearchModalOpen: boolean;
  searchModalConfig: SearchModalConfig;
}

interface UIStore extends UIState {
  // Book Record Modal
  openBookRecord: (book: UserBookDto) => void;
  closeBookRecord: () => void;
  updateSelectedBook: (updates: Partial<UserBookDto>) => void;

  // Book Search Modal
  openSearchModal: (config?: SearchModalConfig) => void;
  closeSearchModal: () => void;

  /** 계정이 바뀔 때 열린 모달과 선택한 책을 비운다. */
  reset: () => void;
}

const createInitialUIState = (): UIState => ({
  selectedBook: null,
  isSearchModalOpen: false,
  searchModalConfig: {},
});

export const useUIStore = create<UIStore>((set) => ({
  ...createInitialUIState(),

  openBookRecord: (book) => set({ selectedBook: book }),
  closeBookRecord: () => set({ selectedBook: null }),
  updateSelectedBook: (updates) => set(s => ({
    selectedBook: s.selectedBook ? { ...s.selectedBook, ...updates } : null,
  })),

  openSearchModal: (config = {}) => set({
    isSearchModalOpen: true,
    searchModalConfig: config,
  }),
  closeSearchModal: () => set({ isSearchModalOpen: false }),

  reset: () => set(createInitialUIState()),
}));
