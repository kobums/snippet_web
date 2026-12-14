"use client";

import { useState, useCallback } from "react";
import { addArchive as addArchiveApi } from "@/lib/snippetApi";
import { STORAGE_KEYS } from "@/lib/storage";

const SEEN_KEY = STORAGE_KEYS.seenSnippetIds;

function getStoredIds(key: string): number[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

function setStoredIds(key: string, ids: number[]) {
  localStorage.setItem(key, JSON.stringify(ids));
}

export function useArchive() {
  // 저장된 목록으로 시작한다(서버에서는 getStoredIds가 빈 배열을 돌려준다).
  // seenIds는 화면에 그리지 않고 다음 카드 요청의 제외 목록으로만 쓴다.
  const [seenIds, setSeenIds] = useState<number[]>(() => getStoredIds(SEEN_KEY));

  const addLiked = useCallback(async (id: number) => {
    try {
      await addArchiveApi(id);
    } catch {
      console.error("보관함 추가 실패");
    }
  }, []);

  const addSeen = useCallback((id: number) => {
    setSeenIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      setStoredIds(SEEN_KEY, next);
      return next;
    });
  }, []);

  return { seenIds, addLiked, addSeen };
}
