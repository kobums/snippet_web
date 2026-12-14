import { useEffect, useState } from 'react';
import { UserBookDto } from '@/types/library';
import { getUserBooks } from '@/lib/userBookApi';
import { handleApiError } from '@/lib/errorHandler';
import { useReloadOnBookModalClose } from '@/hooks/useReloadOnBookModalClose';

/**
 * 서재 하위 페이지(소장/대출/위시/대기/읽는 중/완독)가 같이 쓰는 목록 상태.
 * 내 책 전체를 받아 select로 고른 목록을 들고 있고, 기록 모달이 닫히면 다시 불러온다.
 *
 * @param select 전체 목록에서 이 페이지에 보일 책만 고른다(정렬도 여기서)
 * @param errorMessage 불러오기 실패 시 콘솔에 남길 문구
 */
export function useUserBookList(
  select: (allBooks: UserBookDto[]) => UserBookDto[],
  errorMessage: string,
) {
  const [books, setBooks] = useState<UserBookDto[]>([]);
  const [loading, setLoading] = useState(true);

  // 목록을 받아 온다. 로딩 표시는 부르는 쪽에서 켠다.
  const fetchBooks = () =>
    getUserBooks()
      .then(allBooks => setBooks(select(allBooks)))
      .catch(e => handleApiError(e, errorMessage))
      .finally(() => setLoading(false));

  // 다시 불러오기(기록 모달 닫힘·책 추가 뒤): 스켈레톤을 켜고 받아 온다.
  const loadBooks = () => {
    setLoading(true);
    return fetchBooks();
  };

  // 첫 로딩: loading 초깃값이 true라 따로 켜지 않는다.
  // 마운트 때 한 번만 부른다(select·errorMessage는 페이지마다 고정이라 다시 부를 이유가 없다).
  useEffect(() => {
    fetchBooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 기록 모달에서 바꾼 상태/진도를 목록에 반영
  useReloadOnBookModalClose(loadBooks);

  return { books, setBooks, loading, loadBooks };
}
