import { useBookStore } from '@/stores/useBookStore';
import { useUIStore } from '@/stores/useUIStore';

/**
 * 계정에 딸린 메모리 상태(서재 목록·선택한 책·열린 모달)를 비운다.
 * 로그아웃은 페이지를 새로 불러오지 않고 이동하므로, 비우지 않으면 같은 탭에서 다른 계정으로
 * 로그인했을 때 첫 화면에 이전 계정 서재가 보인다. 세션이 어떻게 끝났든(다른 탭 로그아웃, 공개 화면의
 * 401 등) 다음 계정이 빈 상태로 시작하도록 새 세션을 만들 때도 부른다.
 * 테마(useThemeStore)는 기기 설정, useRecordStore 는 변경 신호라 남긴다.
 */
export function resetAccountStores(): void {
  useBookStore.getState().reset();
  useUIStore.getState().reset();
}
