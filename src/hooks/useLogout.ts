"use client";

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authRepository } from '@/core/di/authInstances';
import { resetUserStores } from '@/stores/resetUserStores';

/**
 * 로그아웃: 저장된 세션(access·refresh 토큰, 사용자 정보)과 계정에 딸린 메모리 상태를 모두 비우고
 * 로그인 화면으로 보낸다. refresh 토큰을 남기면 401 → 토큰 갱신으로 이전 계정 세션이 되살아나고,
 * 메모리 상태를 남기면 다음 계정 화면에 이전 계정 서재가 보인다.
 */
export function useLogout(): () => void {
  const router = useRouter();
  return useCallback(() => {
    authRepository.logout();
    resetUserStores();
    router.push('/login');
  }, [router]);
}
