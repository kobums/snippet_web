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
