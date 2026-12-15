/**
 * localStorage 키. 사용자 브라우저에 이미 저장된 값을 읽으므로 문자열을 바꾸면 로그인·설정이 풀린다.
 */
export const STORAGE_KEYS = {
  /** access token */
  token: 'token',
  refreshToken: 'refreshToken',
  /** 로그인 사용자 정보(JSON) */
  currentUser: 'currentUser',
  /** 'light' | 'dark' | 'system' (layout.tsx 인라인 스크립트도 읽는다) */
  theme: 'snippet-theme',
  /** 스와이프에서 이미 본 스니펫 id 목록(JSON) */
  seenSnippetIds: 'snippet_seen_ids',
} as const;

/**
 * 응답을 기다리는 사이 로그아웃이나 다른 계정 로그인으로 세션이 바뀌었다.
 * 이 오류로 끝난 요청은 토큰·사용자 정보를 저장하지도, 세션을 지우지도 않는다.
 * 받는 쪽은 로그아웃 처리 없이 무시하면 된다.
 */
export class SessionChangedError extends Error {
  constructor() {
    super('session changed while waiting for a response');
    this.name = 'SessionChangedError';
  }
}

/** 로그인 세션(access·refresh 토큰, 사용자 정보)을 지운다 */
export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.currentUser);
}

/** 저장된 사용자 정보(JSON)의 id. 없거나 읽을 수 없으면 null. */
function userIdOf(userJson: string | null): unknown {
  if (!userJson) return null;
  try {
    return (JSON.parse(userJson) as { id?: unknown } | null)?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * 다른 탭이 localStorage 를 바꿨을 때(storage 이벤트) 이 탭의 세션이 어떻게 됐는지 본다.
 * - 'loggedOut': 다른 탭에서 로그아웃했다(access 토큰이 지워졌다).
 * - 'switched': 다른 계정으로(또는 로그아웃 상태에서) 로그인했다. 사용자 id 로 판단하므로
 *   같은 계정의 토큰 갱신·정보 갱신은 해당하지 않는다.
 * - null: 세션과 상관없는 변경.
 * key 가 null 이면 localStorage.clear() 다.
 */
export function crossTabSessionChange(
  key: string | null,
  oldValue: string | null,
  newValue: string | null,
  hasAccessToken: boolean,
): 'loggedOut' | 'switched' | null {
  const watched = key === null
    || key === STORAGE_KEYS.token
    || key === STORAGE_KEYS.refreshToken
    || key === STORAGE_KEYS.currentUser;
  if (!watched) return null;
  // 로그아웃(clearSession)은 키 세 개를 지워 이벤트가 세 번 온다. access 토큰을 지울 때(또는 clear()) 한 번만 처리한다.
  if (!hasAccessToken) {
    return (key === STORAGE_KEYS.token && newValue === null) || key === null ? 'loggedOut' : null;
  }
  if (key === STORAGE_KEYS.currentUser && userIdOf(oldValue) !== userIdOf(newValue)) return 'switched';
  return null;
}
