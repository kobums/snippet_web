"use client";

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authRepository } from '@/core/di/authInstances';
import { endSession } from '@/hooks/useLogout';
import { crossTabSessionChange, SessionChangedError, STORAGE_KEYS } from '@/lib/storage';
import { resetAccountStores } from '@/stores/resetAccountStores';

const PUBLIC_PATHS = ['/', '/login', '/register', '/verify', '/snippet', '/privacy'];
const AUTH_ONLY_PATHS = ['/login', '/register', '/verify'];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [shouldRender, setShouldRender] = useState(false);

  // 다른 탭에서 로그아웃하거나 다른 계정으로 로그인하면 이 탭도 따라간다. 그대로 두면 이 탭 화면은
  // 이전 계정인데 요청은 새 계정 토큰으로 나가, 이전 계정 화면에서 한 쓰기가 다른 계정에 들어간다.
  // (storage 이벤트는 값을 바꾼 탭이 아닌 다른 탭에서만 온다.)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      const change = crossTabSessionChange(
        event.key, event.oldValue, event.newValue, localStorage.getItem(STORAGE_KEYS.token) !== null,
      );

      if (change === 'loggedOut') {
        // 로그아웃: 이 탭의 계정 상태를 비우고 로그인이 필요한 화면이면 로그인 화면으로.
        // 세션은 다른 탭이 이미 지웠으므로 여기서 지우지 않는다(그 사이 다시 로그인했을 수 있다).
        resetAccountStores();
        if (isPublicPath(window.location.pathname)) {
          // 공개 화면을 처음 여는 중(사용자 확인 대기)이었다면 그대로 그린다.
          setShouldRender(true);
        } else {
          router.replace('/login');
        }
        return;
      }

      // 다른 계정으로 로그인(또는 로그아웃 상태에서 로그인): 화면과 메모리 상태를 새 계정으로 다시 그린다.
      // 같은 계정의 토큰 갱신·정보 갱신은 사용자 id 가 그대로라 넘어간다.
      if (change === 'switched') {
        resetAccountStores();
        window.location.reload();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [router]);

  useEffect(() => {
    const onPublicPath = isPublicPath(pathname);
    const isAuthOnlyPath = AUTH_ONLY_PATHS.includes(pathname);

    const token = localStorage.getItem(STORAGE_KEYS.token);

    if (!token) {
      if (!onPublicPath) {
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
          // 다른 탭에서 로그인해 둔 세션으로 들어간다. 이 탭에 남은 이전 계정 상태로 시작하지 않게 비운다.
          resetAccountStores();
          router.replace('/dashboard');
        } else {
          setShouldRender(true);
        }
      })
      .catch((error) => {
        // 확인하는 사이 로그아웃·다른 계정 로그인이 있었다. 여기서 세션을 지우면 새로 로그인한 세션까지 날아간다.
        // 로그인이 필요한 화면은 그 흐름(같은 탭의 화면 이동, 다른 탭 따라가기)이 다시 정한다.
        // 공개 화면은 그 흐름이 이동하지 않을 수 있으므로 그대로 그린다(빈 화면에 갇히지 않게).
        if (error instanceof SessionChangedError) {
          if (onPublicPath) setShouldRender(true);
          return;
        }
        endSession();
        if (!onPublicPath) {
          router.replace('/login');
        } else {
          setShouldRender(true);
        }
      });
  }, [pathname, router]);

  if (!shouldRender) return null;

  return <>{children}</>;
}
