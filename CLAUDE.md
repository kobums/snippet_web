# Snippet Web Frontend (Next.js)

## 기술 스택
- **Next.js 16.5.0** (App Router) / React 19.2.3 / TypeScript 5
- **Tailwind CSS 4** + Liquid Glass 디자인 시스템
- **Framer Motion 12.34.3** 스와이프 제스처
- **Zustand 5.0.11** 상태 관리
- **Axios 1.22** HTTP 클라이언트
- **Recharts 3.7.0** 차트 시각화
- **react-hot-toast 2.6.0** 토스트 알림

## 디렉토리 구조

```
src/
├── app/                    # Next.js App Router 페이지
│   ├── layout.tsx          # 루트 레이아웃 (AuthProvider)
│   ├── page.tsx            # 랜딩 페이지
│   ├── globals.css         # Liquid Glass 디자인 시스템
│   ├── snippet/            # /snippet - 스와이프
│   ├── archive/            # /archive - 아카이브
│   ├── dashboard/          # /dashboard, /dashboard/stats
│   ├── books/              # /books/have, /books/borrow, /books/wishlist
│   ├── record/             # /record/snippet, /record/diary, /record/review
│   ├── login/, register/   # 인증
│   ├── mypage/             # 마이페이지
│   └── privacy/            # 개인정보처리방침
├── components/
│   ├── auth/               # AuthProvider, LoginForm, RegisterForm
│   ├── layout/             # AppShell, Sidebar, BottomNav
│   ├── swipe/              # SwipeCard, SwipeStack
│   ├── modal/              # BookSearchModal, BookRecordModal
│   ├── dashboard/          # 대시보드 관련 (stats/, record/ 하위)
│   ├── library/            # BookLibrary, ReadingBooks, WishlistBooks 등
│   ├── pages/              # OwnedBooksPage, BorrowedBooksPage 등 (공통 화면은 BookGridPage)
│   ├── common/             # SwipeableTabs
│   └── ui/                 # 공통 UI (icons, EmptyState, skeleton/ 등)
├── stores/
│   ├── useBookStore.ts     # 도서 상태 (Optimistic UI, 임시 ID, 계정 세대 값으로 늦은 응답 버림)
│   ├── useUIStore.ts       # UI 상태 (모달 제어)
│   └── resetAccountStores.ts # 계정이 바뀔 때(로그아웃·계정 삭제·새 로그인) 계정 메모리 상태 비우기
├── types/
│   ├── snippet.ts          # SnippetCard, SnippetArchive
│   ├── library.ts          # UserBookDto, BookSearchDto
│   ├── record.ts           # RecordDto, RecordAddRequestDto
│   ├── stats.ts            # MonthlyStatsDto, YearlyStatsDto 등
│   ├── suggestion.ts       # SuggestionDto, AdminSuggestionDto 등
│   └── auth.ts             # LoginParams, RegisterParams
├── lib/
│   ├── api.ts              # Axios 인스턴스 (토큰 첨부·401 갱신)
│   ├── snippetApi.ts       # /snippets/* API
│   ├── bookApi.ts          # /books/* API
│   ├── userBookApi.ts      # /userbooks/* API
│   ├── recordApi.ts        # /records/* API
│   ├── statsApi.ts         # /userbooks/stats/* API
│   ├── storage.ts          # localStorage 키(STORAGE_KEYS), clearSession
│   ├── session.ts          # endSession: 세션 삭제 + 계정 메모리 상태 비우기
│   ├── returnDate.ts       # 빌린 책 반납 기한(D-day, 연체, 연기)
│   ├── constants.ts        # STATUS_LABELS, BOOK_PAGE_STATUS_LABELS
│   └── util.ts             # formatDate, toLocalISO, formatDuration, filterBooksByQuery 등
├── hooks/
│   ├── useArchive.ts       # localStorage 기반 아카이브
│   ├── useUserBookList.ts  # 서재 하위 페이지 목록 불러오기
│   ├── useLogout.ts        # 로그아웃(endSession + /login 이동)
│   └── useMediaQuery.ts    # 반응형 breakpoint
├── core/                   # Clean Architecture (Auth)
│   ├── domain/             # User 엔티티, AuthRepository 인터페이스
│   ├── usecases/           # LoginUseCase, RegisterUseCase
│   └── di/                 # 의존성 주입
├── data/                   # Auth 데이터 레이어
│   ├── datasources/        # AuthDataSource
│   └── repositories/       # AuthRepositoryImpl
└── middleware.ts           # 인증 미들웨어
```

## 디자인 시스템 (Liquid Glass)
`globals.css`에 정의된 CSS 변수 기반 디자인 시스템:
- `.liquid-card` - 스와이프 카드 (specular highlight)
- `.liquid-panel` - 범용 글래스 패널
- `.liquid-nav` - 탭 바
- `.liquid-badge` - 배지
- `.liquid-button` - 버튼
- `.bg-liquid` - 애니메이션 그라데이션 배경

## 주요 패턴
- **Optimistic UI**: useBookStore에서 임시 ID로 즉각 반영
- **Infinite Scroll**: BookSearchModal에서 IntersectionObserver 사용
- **Clean Architecture**: Auth 레이어에 domain/data/di 분리
- **localStorage**: 스니펫 아카이브 (likedIds, seenIds) 저장

## 환경변수
- `NEXT_PUBLIC_API_URL` - API 베이스 URL

## 컨벤션
- Path alias: `@/*` → `./src/*` (상위 폴더 상대 경로 `../` 대신 사용)
- API 함수는 `lib/xxxApi.ts`, 응답·요청 타입은 `types/`에 둔다. 쿼리 문자열은 axios `params`로 넘긴다
- 아이콘은 `components/ui/icons.tsx` 컴포넌트를 쓴다 (같은 SVG를 화면에 직접 그리지 않기)
- localStorage 키는 `lib/storage.ts`의 `STORAGE_KEYS`로만 접근
- API URL에 하이픈(-) 사용 금지
- 서버 포트: 9008 (Docker)
