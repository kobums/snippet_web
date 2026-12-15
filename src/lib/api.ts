import axios from "axios";
import { clearSession, SessionChangedError, STORAGE_KEYS } from "@/lib/storage";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8008/api",
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(STORAGE_KEYS.token);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 동시에 여러 요청이 401을 받아도 토큰 갱신은 한 번만 수행한다(single-flight).
// 진행 중인 갱신이 있으면 그 결과(새 access token)를 공유해서 기다린다. 지금 백엔드는
// refresh token을 회전하지 않고 만료만 연장하지만, 회전하게 바뀌어도 요청마다 옛 토큰으로
// 따로 갱신하다 세션이 풀리는 일이 없다.
let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
    if (!refreshToken) {
      throw new Error("no refresh token");
    }
    const refreshClient = axios.create({ baseURL: api.defaults.baseURL });
    const { data } = await refreshClient.post("/auth/refresh", { refreshToken });
    // 기다리는 사이 로그아웃했다면 이전 계정 토큰을 다시 쓰면 세션이 되살아난다.
    if (localStorage.getItem(STORAGE_KEYS.refreshToken) !== refreshToken) {
      throw new SessionChangedError();
    }
    localStorage.setItem(STORAGE_KEYS.token, data.token);
    localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
    return data.token as string;
  })();

  // 성공/실패와 무관하게 다음 갱신을 위해 캐시를 비운다.
  // finally() 는 실패를 그대로 넘긴 새 promise 를 만들어 처리되지 않은 rejection 이 되므로 then 두 갈래로 받는다.
  const clearRefreshPromise = () => {
    refreshPromise = null;
  };
  refreshPromise.then(clearRefreshPromise, clearRefreshPromise);

  return refreshPromise;
}

// 토큰 갱신을 시도하지 않을 엔드포인트: refresh 자신(무한루프 방지)과
// 비인증 엔드포인트(401이 토큰 만료가 아니라 자격 증명 실패를 의미).
// 반면 /auth/me, /auth/account는 인증이 필요하므로 401 시 갱신을 타야 한다.
const NO_REFRESH_PATHS = [
  "/auth/refresh",
  "/auth/login",
  "/auth/register",
  "/auth/emailcode",
  "/auth/verifycode",
];

// 로그인 없이도 부르는 공개 엔드포인트(스와이프 카드). 인증이 풀려도 로그인 화면으로 보내지 않고 에러만 전파한다.
const PUBLIC_PATH = "/snippets/cards";

/**
 * 요청에 쓴 refresh 토큰과 지금 저장된 것이 다르고 비어 있지도 않으면, 기다리는 사이 다른 계정으로
 * 로그인한 것이다. 이때 세션을 지우면 새로 로그인한 세션이 날아간다.
 * (비어 있으면 이미 로그아웃·세션 정리가 끝난 것이라 평소대로 처리해도 된다.)
 */
function switchedToAnotherSession(usedRefreshToken: string | undefined): boolean {
  const current = localStorage.getItem(STORAGE_KEYS.refreshToken);
  return current !== null && current !== usedRefreshToken;
}

function redirectToLogin(requestUrl: string) {
  if (!requestUrl.startsWith(PUBLIC_PATH)) {
    window.location.href = "/login";
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const requestUrl = originalRequest.url || "";

    if (NO_REFRESH_PATHS.some((p) => requestUrl.startsWith(p))) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && typeof window !== "undefined") {
      // 갱신 후 재시도한 요청이 또 401 → 세션 만료로 간주하고 강제 로그아웃
      // (iOS/Android 네이티브와 동일하게 "재시도 후에도 401이면 로그아웃")
      if (originalRequest._retry) {
        if (switchedToAnotherSession(originalRequest._refreshToken)) {
          return Promise.reject(new SessionChangedError());
        }
        clearSession();
        redirectToLogin(requestUrl);
        return Promise.reject(error);
      }

      const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);

      if (!refreshToken) {
        clearSession();
        redirectToLogin(requestUrl);
        return Promise.reject(error);
      }

      try {
        const newToken = await refreshAccessToken();

        originalRequest._retry = true;
        originalRequest._refreshToken = refreshToken;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api.request(originalRequest);
      } catch (refreshError) {
        // 기다리는 사이 세션이 바뀌었으면(갱신 성공·실패와 상관없이) 로그아웃 상태나
        // 새로 로그인한 세션을 지우거나 로그인 화면으로 보내지 않는다.
        if (refreshError instanceof SessionChangedError || switchedToAnotherSession(refreshToken)) {
          return Promise.reject(new SessionChangedError());
        }
        clearSession();
        redirectToLogin(requestUrl);
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
