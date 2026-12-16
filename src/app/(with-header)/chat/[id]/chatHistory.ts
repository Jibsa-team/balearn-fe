import type { ChatDto } from "@/types/chat/chat";

export interface HistoryPage {
  contents: ChatDto[];
  cursor?: string | null;
  cursorId?: string | null;
}

export type HistoryCursor = { cursor: string; cursorId?: string };

export function nextCursor(page: HistoryPage): HistoryCursor | undefined {
  const cursor = page.cursor ?? page.contents.at(-1)?.createdAt;
  return cursor ? { cursor, cursorId: page.cursorId ?? undefined } : undefined;
}

export function historyQuery(size: number, position?: HistoryCursor) {
  const query = new URLSearchParams({ size: String(size) });
  if (position) query.set("cursor", position.cursor);
  if (position?.cursorId) query.set("cursorId", position.cursorId);
  return query;
}

export function canContinue(previous: HistoryCursor | undefined, next: HistoryCursor, lastSeen: string) {
  if (previous?.cursor === next.cursor && previous.cursorId === next.cursorId) return false;
  // History is ordered by millisecond and ID, not by fractional microseconds.
  return Date.parse(next.cursor) >= Date.parse(lastSeen);
}
