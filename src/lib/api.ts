import axios from "axios";
import { clearSession, SessionChangedError, STORAGE_KEYS } from "@/lib/storage";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    /**
     * 요청을 처음 보낼 때 저장돼 있던 refresh 토큰(없으면 null). 이 요청이 어느 세션에서 나갔는지 나타낸다.
     * 401 을 받았을 때 그 사이 다른 계정으로 로그인했으면, 지금 세션으로 다시 보내지 않는다.
     */
    _sessionRefreshToken?: string | null;
    /** 토큰을 갱신하고 다시 보낸 요청 */
    _retry?: boolean;
  }
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8008/api",
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      // 다시 보내는 요청은 처음 보낼 때의 세션을 그대로 두고, 갱신한 토큰(그 세션의 것)을 그대로 쓴다.
      // 여기서 저장된 토큰으로 덮으면 그 사이 로그인한 다른 계정 토큰으로 나갈 수 있다.
      if (config._sessionRefreshToken === undefined) {
        config._sessionRefreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
      }
      if (!config._retry) {
        const token = localStorage.getItem(STORAGE_KEYS.token);
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 동시에 여러 요청이 401을 받아도 같은 refresh 토큰으로는 갱신을 한 번만 수행한다(single-flight).
// 진행 중인 갱신이 있으면 그 결과(새 access token)를 공유해서 기다린다. 다른 세션의 갱신 결과는 함께 쓰지 않는다.
// 지금 백엔드는 refresh token을 회전하지 않고 만료만 연장한다. 회전하게 바뀌면 이 탭에서 회전한 토큰은
// 같은 세션으로 따라가지만(rotatedRefreshTokens), 다른 탭이 회전한 토큰과 AuthRepositoryImpl.isSameSession 은
// 토큰 원문을 비교하므로 다른 세션으로 본다(그때 함께 손봐야 한다).
let inFlightRefresh: { refreshToken: string; promise: Promise<string> } | null = null;

// 이 탭에서 갱신하며 refresh 토큰이 바뀌었으면(회전) 옛 토큰 → 새 토큰. 같은 세션으로 본다.
const rotatedRefreshTokens = new Map<string, string>();
const MAX_ROTATION_HOPS = 100;

/** 이 탭에서 회전한 만큼 따라간 최신 refresh 토큰 */
function latestRefreshToken(token: string): string {
  let latest = token;
  for (let i = 0; i < MAX_ROTATION_HOPS && rotatedRefreshTokens.has(latest); i++) {
    latest = rotatedRefreshTokens.get(latest)!;
  }
  return latest;
}

function refreshAccessToken(refreshToken: string): Promise<string> {
  if (inFlightRefresh?.refreshToken === refreshToken) return inFlightRefresh.promise;

  const promise = (async () => {
    const refreshClient = axios.create({ baseURL: api.defaults.baseURL });
    const { data } = await refreshClient.post("/auth/refresh", { refreshToken });
    // 기다리는 사이 로그아웃했다면 이전 계정 토큰을 다시 쓰면 세션이 되살아난다.
    if (localStorage.getItem(STORAGE_KEYS.refreshToken) !== refreshToken) {
      throw new SessionChangedError();
    }
    localStorage.setItem(STORAGE_KEYS.token, data.token);
    localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
    if (data.refreshToken !== refreshToken) {
      rotatedRefreshTokens.set(refreshToken, data.refreshToken);
    }
    return data.token as string;
  })();
  const entry = { refreshToken, promise };
  inFlightRefresh = entry;

  // 성공/실패와 무관하게 다음 갱신을 위해 캐시를 비운다(그 사이 다른 세션의 갱신이 들어섰으면 그것은 두고).
  // finally() 는 실패를 그대로 넘긴 새 promise 를 만들어 처리되지 않은 rejection 이 되므로 then 두 갈래로 받는다.
  const clearInFlight = () => {
    if (inFlightRefresh === entry) inFlightRefresh = null;
  };
  promise.then(clearInFlight, clearInFlight);

  return promise;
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
 * 로그인한 것이다. 이때 세션을 지우면 새로 로그인한 세션이 날아가고, 지금 세션으로 다시 보내면
 * 이전 세션에서 시작한 쓰기가 다른 계정에 들어간다.
 * (비어 있으면 이미 로그아웃·세션 정리가 끝난 것이라 평소대로 처리해도 된다.)
 */
function switchedToAnotherSession(usedRefreshToken: string | null | undefined): boolean {
  const current = localStorage.getItem(STORAGE_KEYS.refreshToken);
  if (current === null) return false;
  // 이 탭의 갱신으로 회전한 토큰은 같은 세션이다.
  return !usedRefreshToken || latestRefreshToken(usedRefreshToken) !== current;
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
      const usedRefreshToken = originalRequest._sessionRefreshToken;

      if (originalRequest._retry) {
        if (switchedToAnotherSession(usedRefreshToken)) {
          return Promise.reject(new SessionChangedError());
        }
        clearSession();
        redirectToLogin(requestUrl);
        return Promise.reject(error);
      }

      // 요청을 보낸 뒤 다른 계정으로 로그인했으면 그 세션의 토큰으로 다시 보내지 않는다.
      // (로그인하지 않은 채 보낸 요청이 401 을 받았는데 그 사이 로그인한 경우도 같다.)
      if (usedRefreshToken !== undefined && switchedToAnotherSession(usedRefreshToken)) {
        return Promise.reject(new SessionChangedError());
      }

      const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);

      if (!refreshToken) {
        clearSession();
        redirectToLogin(requestUrl);
        return Promise.reject(error);
      }

      try {
        const newToken = await refreshAccessToken(refreshToken);

        originalRequest._retry = true;
        originalRequest._sessionRefreshToken = refreshToken;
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
