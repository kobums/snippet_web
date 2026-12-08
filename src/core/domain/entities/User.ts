export interface User {
  id: number;
  email: string;
  name: string;
  token?: string;
  refreshToken?: string;
  /** 관리자 여부 — 관리자 메뉴를 보일지만 정한다(권한 검사는 서버가 관리자 API마다 한다). */
  admin?: boolean;
}
