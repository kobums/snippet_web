import { AuthRepository } from '../../core/domain/repositories/AuthRepository';
import { AuthDataSource } from '../datasources/AuthDataSource';
import { LoginParams, RegisterParams, SendCodeParams, VerifyCodeParams } from '../../types/auth';
import { User } from '../../core/domain/entities/User';
import { clearSession, STORAGE_KEYS } from '@/lib/storage';

export class AuthRepositoryImpl implements AuthRepository {
  constructor(private authDataSource: AuthDataSource) {}

  async login(params: LoginParams): Promise<User> {
    const user = await this.authDataSource.login(params);
    if (user.token) {
      this.saveToken(user.token);
      this.saveCurrentUser(user);
    }
    this.replaceRefreshToken(user.refreshToken);
    return user;
  }

  async register(params: RegisterParams): Promise<User> {
    const user = await this.authDataSource.register(params);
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

  async verifyCode(params: VerifyCodeParams): Promise<User> {
    return this.authDataSource.verifyCode(params);
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      clearSession();
    }
  }

  // 진행 중인 /auth/me 요청. AuthProvider(화면 이동마다)와 마이페이지가 동시에 불러도 요청은 하나만 나간다.
  private pendingMe: Promise<User> | null = null;

  getMe(): Promise<User> {
    if (!this.pendingMe) {
      this.pendingMe = this.authDataSource.getMe()
        .then(user => {
          this.saveCurrentUser(user);
          return user;
        })
        .finally(() => {
          this.pendingMe = null;
        });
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
