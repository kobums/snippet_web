import { AuthRepository } from '@/core/domain/repositories/AuthRepository';
import { AuthDataSource } from '@/data/datasources/AuthDataSource';
import { LoginParams, RegisterParams, SendCodeParams } from '@/types/auth';
import { User } from '@/core/domain/entities/User';
import { clearSession, SessionChangedError, STORAGE_KEYS } from '@/lib/storage';

export class AuthRepositoryImpl implements AuthRepository {
  constructor(private authDataSource: AuthDataSource) {}

  async login(params: LoginParams): Promise<User> {
    const user = await this.authDataSource.login(params);
    this.pendingMe = null;
    if (user.token) {
      this.saveToken(user.token);
      this.saveCurrentUser(user);
    }
    this.replaceRefreshToken(user.refreshToken);
    return user;
  }

  async register(params: RegisterParams): Promise<User> {
    const user = await this.authDataSource.register(params);
    this.pendingMe = null;
    if (user.token) {
      this.saveToken(user.token);
      this.saveCurrentUser(user);
    }
    this.replaceRefreshToken(user.refreshToken);
    return user;
  }

  async sendEmailCode(params: SendCodeParams): Promise<void> {
    await this.authDataSource.sendEmailCode(params);
  }

  logout(): void {
    this.pendingMe = null;
    if (typeof window !== 'undefined') {
      clearSession();
    }
  }

  // 진행 중인 /auth/me 요청. AuthProvider(화면 이동마다)와 마이페이지가 동시에 불러도 요청은 하나만 나간다.
  private pendingMe: Promise<User> | null = null;

  getMe(): Promise<User> {
    if (!this.pendingMe) {
      const refreshTokenAtStart = this.storedRefreshToken();
      const request: Promise<User> = this.authDataSource.getMe()
        .then(user => {
          // 응답을 기다리는 사이 로그아웃·다른 계정 로그인이 있었으면 이전 사용자 정보를
          // 저장하지도 돌려주지도 않는다(새 계정 화면에 이전 계정 정보가 보이지 않게).
          if (!this.isSameSession(refreshTokenAtStart)) {
            throw new SessionChangedError();
          }
          this.saveCurrentUser(user);
          return user;
        })
        .finally(() => {
          // 로그인·로그아웃이 이미 새 요청으로 바꿔 놓았으면 그것은 건드리지 않는다.
          if (this.pendingMe === request) {
            this.pendingMe = null;
          }
        });
      this.pendingMe = request;
    }
    return this.pendingMe;
  }

  async deleteAccount(): Promise<void> {
    await this.authDataSource.deleteAccount();
    this.logout();
  }

  getCurrentUser(): User | null {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem(STORAGE_KEYS.currentUser);
      return userStr ? JSON.parse(userStr) : null;
    }
    return null;
  }

  private storedRefreshToken(): string | null {
    return typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.refreshToken) : null;
  }

  /** 아직 로그인돼 있고, refresh 토큰이 그대로면 같은 세션이다(서버는 refresh 토큰을 회전하지 않는다). */
  private isSameSession(refreshTokenAtStart: string | null): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(STORAGE_KEYS.token) !== null
      && this.storedRefreshToken() === refreshTokenAtStart;
  }

  private saveToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.token, token);
    }
  }

  /**
   * 새 세션의 refresh 토큰으로 교체. 응답에 없으면 이전 계정 것을 지운다.
   * 남겨두면 401 → refresh가 이전 계정으로 되살아나 화면은 새 계정,
   * 쓰기는 이전 계정으로 나가는 교차 오염이 생긴다.
   */
  private replaceRefreshToken(token?: string | null): void {
    if (typeof window === 'undefined') return;
    if (token) {
      localStorage.setItem(STORAGE_KEYS.refreshToken, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.refreshToken);
    }
  }

  private saveCurrentUser(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
    }
  }
}
