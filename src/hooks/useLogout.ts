"use client";

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { endSession } from '@/lib/session';

/** 로그아웃: 세션과 계정 메모리 상태를 비우고(`endSession`) 로그인 화면으로 보낸다. */
export function useLogout(): () => void {
  const router = useRouter();
  return useCallback(() => {
    endSession();
    router.push('/login');
  }, [router]);
}
