"use client";

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authRepository } from '@/core/di/authInstances';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const publicPaths = ['/', '/login', '/register', '/verify', '/snippet', '/privacy'];
    const isPublicPath = publicPaths.some(p => pathname === p || pathname.startsWith(p + '/'));
    const authOnlyPaths = ['/login', '/register', '/verify'];
    const isAuthOnlyPath = authOnlyPaths.includes(pathname);

    const token = localStorage.getItem('token');

    if (!token) {
      if (!isPublicPath) {
        router.replace('/login');
      } else {
        // 토큰은 localStorage에만 있어 마운트 뒤에야 읽을 수 있고, shouldRender는 한 번 켜지면
        // 경로가 바뀌어도 유지돼야 한다(로그인 직후 /dashboard로 넘어갈 때 화면이 비지 않게).
        // 렌더 중 계산(useSyncExternalStore 등)으로 바꾸면 이 유지 동작과 하이드레이션 직후
        // 첫 화면이 그려지는 시점이 달라지므로, 로그인 복원 흐름을 그대로 두려고 effect에서 켠다.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setShouldRender(true);
      }
      return;
    }

    // Token exists: validate with server for auto-login
    authRepository.getMe()
      .then(() => {
        if (isAuthOnlyPath) {
          router.replace('/dashboard');
        } else {
          setShouldRender(true);
        }
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('currentUser');
        if (!isPublicPath) {
          router.replace('/login');
        } else {
          setShouldRender(true);
        }
      });
  }, [pathname, router]);

  if (!shouldRender) return null;

  return <>{children}</>;
}
