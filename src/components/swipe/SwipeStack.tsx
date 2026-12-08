"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import SwipeCard from "./SwipeCard";
import { SnippetCard, SwipeDirection } from "@/types/snippet";
import { fetchCards, skipSnippet } from "@/lib/api";
import { useArchive } from "@/hooks/useArchive";
import { SwipeCardSkeleton } from "@/components/ui/skeleton";

export default function SwipeStack() {
  const [cards, setCards] = useState<SnippetCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const { seenIds, addLiked, addSeen } = useArchive();
  // 다음 카드 묶음을 받는 중인지 (같은 요청이 겹쳐 나가지 않게)
  const fetchingMore = useRef(false);

  // 첫 카드 묶음을 받아 온다. loading 초깃값이 true라 따로 켜지 않는다.
  useEffect(() => {
    fetchCards(5, [])
      .then((response) => {
        setRemainingToday(response.remainingToday);
        setCards((prev) => [...[...response.cards].reverse(), ...prev]);
      })
      .catch(() => console.error("카드 로딩 실패"))
      .finally(() => setLoading(false));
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
      if (cards.length - 1 <= 2 && remainingToday !== 0 && !fetchingMore.current) {
        fetchingMore.current = true;
        fetchCards(5, [...seenIds, topCard.id])
          .then((res) => {
            setRemainingToday(res.remainingToday);
            setCards((cur) => [...[...res.cards].reverse(), ...cur]);
          })
          .catch(() => {})
          .finally(() => {
            fetchingMore.current = false;
          });
      }
    },
    [cards, seenIds, remainingToday, addSeen, addLiked]
  );

  if (loading && cards.length === 0) {
    return <SwipeCardSkeleton />;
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
