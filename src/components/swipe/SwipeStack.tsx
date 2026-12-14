"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import SwipeCard from "./SwipeCard";
import { SnippetCard, SwipeDirection } from "@/types/snippet";
import { fetchCards, skipSnippet } from "@/lib/snippetApi";
import { useArchive } from "@/hooks/useArchive";
import { SwipeCardSkeleton } from "@/components/ui/skeleton";

export default function SwipeStack() {
  const [cards, setCards] = useState<SnippetCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const { seenIds, addLiked, addSeen } = useArchive();
  // 다음 카드 묶음을 받는 중인지 (같은 요청이 겹쳐 나가지 않게)
  const fetchingMore = useRef(false);
  // 화면 표시용: 카드를 다 넘겼는데 다음 묶음이 오는 중이면 "모두 확인했어요" 대신 스켈레톤
  const [waitingNext, setWaitingNext] = useState(false);
  // 마지막으로 카드를 받아 오지 못했는지. 카드가 0장이면 다시 시도할 계기가 없어 버튼을 보인다.
  const [loadFailed, setLoadFailed] = useState(false);

  // 첫 카드 묶음을 받아 온다. loading 초깃값이 true라 따로 켜지 않는다.
  useEffect(() => {
    fetchCards(5, [])
      .then((response) => {
        setRemainingToday(response.remainingToday);
        setCards((prev) => [...[...response.cards].reverse(), ...prev]);
      })
      .catch(() => {
        console.error("카드 로딩 실패");
        setLoadFailed(true);
      })
      .finally(() => setLoading(false));
  }, []);

  // 다음 묶음을 받아 스택 아래에 붙인다. exclude: 이미 본 카드(스택에 남은 카드 포함)
  const fetchNext = useCallback((exclude: number[]) => {
    if (fetchingMore.current) return;
    fetchingMore.current = true;
    setWaitingNext(true);
    fetchCards(5, exclude)
      .then((res) => {
        setRemainingToday(res.remainingToday);
        setLoadFailed(false);
        setCards((cur) => [...[...res.cards].reverse(), ...cur]);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => {
        fetchingMore.current = false;
        setWaitingNext(false);
      });
  }, []);

  const handleSwipe = useCallback(
    (direction: SwipeDirection) => {
      const topCard = cards[cards.length - 1];
      if (!topCard) return;

      addSeen(topCard.id);
      if (direction === "RIGHT") {
        addLiked(topCard.id);
      } else {
        skipSnippet(topCard.id).catch(() => {});
      }

      setCards((prev) => prev.slice(0, -1));

      // 카드가 두 장 이하로 남으면 다음 묶음을 받아 온다. 상태 갱신 함수 안에서 요청하면
      // 개발 모드(StrictMode)에서 두 번 불리고, 받는 중에 또 넘기면 같은 요청이 겹쳐 나간다.
      if (cards.length - 1 <= 2 && remainingToday !== 0) {
        // 아직 넘기지 않고 스택에 남은 카드도 빼 달라고 해야 다음 묶음에 같은 카드가 다시 섞이지 않는다
        fetchNext([...seenIds, ...cards.map(c => c.id)]);
      }
    },
    [cards, seenIds, remainingToday, addSeen, addLiked, fetchNext]
  );

  if ((loading || waitingNext) && cards.length === 0) {
    return <SwipeCardSkeleton />;
  }

  // 카드를 받아 오지 못했고 남은 카드도 없음 — 다시 시도 (오늘 할당이 남아 있을 수 있다)
  if (loadFailed && cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-6xl">📡</div>
        <p className="text-lg font-light" style={{ color: "var(--lg-text-secondary)" }}>
          문장을 불러오지 못했어요
        </p>
        <button
          onClick={() => fetchNext([...seenIds])}
          className="px-5 py-2 text-sm rounded-full liquid-button"
        >
          다시 시도
        </button>
      </div>
    );
  }

  // 일일 한도 소진
  if (remainingToday === 0 && cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-6xl float-effect">🌙</div>
        <p
          className="text-lg font-semibold"
          style={{ color: "var(--lg-text-primary)" }}
        >
          오늘의 스니펫을 모두 읽었어요
        </p>
        <p className="text-sm text-center" style={{ color: "var(--lg-text-secondary)" }}>
          내일 다시 새로운 문장을 만나보세요
        </p>
        <p className="text-xs" style={{ color: "var(--lg-text-tertiary)" }}>
          하루 5문장 · 매일 자정 초기화
        </p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-6xl float-effect">📚</div>
        <p
          className="text-lg font-light"
          style={{ color: "var(--lg-text-secondary)" }}
        >
          모든 문장을 확인했어요
        </p>
        <p className="text-sm" style={{ color: "var(--lg-text-tertiary)" }}>
          보관함에서 모은 문장을 확인해보세요
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[420px] md:h-[460px] flex items-center justify-center">
      {remainingToday !== null && remainingToday !== -1 && (
        <p
          className="absolute top-0 text-xs"
          style={{ color: "var(--lg-text-tertiary)" }}
        >
          오늘 {remainingToday}문장 남음
        </p>
      )}
      <AnimatePresence>
        {cards.slice(-3).map((snippet, index, arr) => {
          const isTop = index === arr.length - 1;
          const scale = 1 - (arr.length - 1 - index) * 0.04;
          const translateY = (arr.length - 1 - index) * 12;

          return (
            <div
              key={snippet.id}
              className="absolute w-[320px] min-h-[360px] sm:w-[350px] sm:min-h-[380px] md:w-[400px] md:min-h-[420px] h-auto"
              style={{
                transform: `scale(${scale}) translateY(${translateY}px)`,
                zIndex: index,
                opacity: isTop ? 1 : 0,
              }}
            >
              <SwipeCard
                snippet={snippet}
                onSwipe={handleSwipe}
                isTop={isTop}
              />
            </div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
