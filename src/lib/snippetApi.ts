import { SnippetArchive, SnippetCardsResponse } from "@/types/snippet";
import api from "./api";

export async function fetchCards(
  count: number = 5,
  excludeIds?: number[]
): Promise<SnippetCardsResponse> {
  const params: Record<string, string> = { count: String(count) };
  if (excludeIds && excludeIds.length > 0) {
    params.excludeIds = excludeIds.join(",");
  }
  const { data } = await api.get<SnippetCardsResponse>("/snippets/cards", { params });
  return data;
}

export async function skipSnippet(snippetId: number): Promise<void> {
  await api.post(`/snippets/${snippetId}/skip`);
}

export async function fetchArchive(): Promise<SnippetArchive[]> {
  const { data } = await api.get<SnippetArchive[]>("/snippets/archive");
  return data;
}

export async function addArchive(snippetId: number): Promise<void> {
  await api.post("/snippets/archive", { snippetId });
}

export async function removeArchive(snippetId: number): Promise<void> {
  await api.delete(`/snippets/archive/${snippetId}`);
}
