"use client";

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authRepository } from '@/core/di/authInstances';
import { resetAccountStores } from '@/stores/resetAccountStores';

/**
 * 세션을 끝낸다: 저장된 세션(access·refresh 토큰, 사용자 정보)과 계정에 딸린 메모리 상태를 함께 비운다.
 * refresh 토큰을 남기면 401 → 토큰 갱신으로 이전 계정 세션이 되살아나고,
 * 메모리 상태를 남기면 다음 계정 화면에 이전 계정 서재가 보인다. 화면 이동은 부르는 쪽이 정한다.
 * (lib 은 core·stores 를 import 하지 않으므로 lib/api.ts 에서 부르려면 콜백 등록으로 연결한다.)
 */
export function endSession(): void {
  authRepository.logout();
  resetAccountStores();
}

/** 로그아웃: 세션과 계정 메모리 상태를 비우고(`endSession`) 로그인 화면으로 보낸다. */
export function useLogout(): () => void {
  const router = useRouter();
  return useCallback(() => {
    endSession();
    router.push('/login');
  }, [router]);
}
