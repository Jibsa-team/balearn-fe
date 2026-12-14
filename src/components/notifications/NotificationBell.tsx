"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaRegBell } from "react-icons/fa";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  getNotifications, getUnreadNotificationCount, markNotificationRead, markNotificationsRead,
  notificationKey, type InboxNotification, type NotificationKind,
} from "@/app/lib/notificationApi";
import { useToast } from "@/hooks/use-toast";
import { NotificationSettings } from "./NotificationSettings";
import { notificationTarget } from "./notificationTarget";

const labels: Record<NotificationKind, string> = {
  NOTICE: "새 공지",
  SCHEDULE_CHANGED: "일정 변경",
  SCHEDULE_CANCELED: "일정 취소",
  SCHEDULE_REMINDER: "일정 시작 전",
  DAILY_MISSIONS: "미완료 미션",
  CHAT: "채팅",
};
const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
});

export function NotificationBell({ enabled, currentTeam }: { enabled: boolean; currentTeam: number }) {
  const [open, setOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const count = useQuery({
    queryKey: [...notificationKey, "unread-count"],
    queryFn: ({ signal }) => getUnreadNotificationCount(signal),
    enabled,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
  });
  const inbox = useInfiniteQuery({
    queryKey: [...notificationKey, "inbox", unreadOnly],
    queryFn: ({ pageParam, signal }) => getNotifications(pageParam, unreadOnly, signal),
    initialPageParam: 0,
    getNextPageParam: (last, _, previousPage) => last.hasNext ? previousPage + 1 : undefined,
    enabled: enabled && open && !showSettings,
    refetchOnWindowFocus: true,
    refetchInterval: open && !showSettings ? 15_000 : false,
    staleTime: 0,
  });
  const mark = useMutation({
    mutationFn: (id: number | null) => id === null ? markNotificationsRead() : markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKey }),
    onError: () => toast({ title: "읽음 상태를 저장하지 못했습니다.", variant: "destructive" }),
  });

  if (!enabled) return null;
  const unread = count.data?.count ?? 0;
  const items = Array.from(new Map(inbox.data?.pages.flatMap((page) => page.items).map((item) => [item.id, item])).values());
  const hasUnread = unread > 0 || items.some((item) => !item.readAt);
  const view = (item: InboxNotification) => {
    if (!item.readAt) mark.mutate(item.id);
    setOpen(false);
    router.push(notificationTarget(item));
  };

  return (
    <Popover open={open} onOpenChange={(next) => {
      setOpen(next);
      if (next) {
        setShowSettings(false);
        void count.refetch();
      }
    }}>
      <PopoverTrigger asChild>
        <button type="button" className="relative grid size-[35px] shrink-0 place-items-center rounded-md text-gray-600"
          aria-label={unread ? `알림, 읽지 않은 알림 ${unread}개` : "알림"}>
          <FaRegBell className="h-[23px] w-[23px]" aria-hidden="true" />
          {unread > 0 && (
            <span aria-hidden="true" className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#246753] px-1 text-xs font-semibold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label={showSettings ? "알림 설정" : "알림함"}
        className="z-[var(--layer-header-menu)] max-h-[calc(100dvh_-_5.5rem)] w-[min(24rem,calc(100vw_-_1.5rem))] overflow-y-auto p-0">
        <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="font-semibold">{showSettings ? "알림 설정" : "알림"}</h2>
          <button type="button" onClick={() => setShowSettings((value) => !value)} className="rounded-md px-2 py-1 text-sm underline">
            {showSettings ? "알림함으로 돌아가기" : "알림 설정"}
          </button>
        </header>
        {showSettings ? (
          <div className="p-4"><NotificationSettings currentTeam={currentTeam} /></div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm">
              <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}
                className="rounded px-2 py-1 aria-pressed:bg-slate-100 aria-pressed:font-semibold">전체</button>
              <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}
                className="rounded px-2 py-1 aria-pressed:bg-slate-100 aria-pressed:font-semibold">안 읽음</button>
              <button type="button" className="ml-auto rounded px-2 py-1 underline disabled:opacity-50"
                disabled={!hasUnread || mark.isPending} onClick={() => mark.mutate(null)}>모두 읽음</button>
            </div>
            {inbox.isPending ? (
              <p role="status" className="p-4 text-sm">알림을 불러오는 중입니다.</p>
            ) : inbox.isError && !items.length ? (
              <div className="space-y-2 p-4 text-sm">
                <p role="alert">알림을 불러오지 못했습니다.</p>
                <button type="button" onClick={() => void inbox.refetch()} className="underline">다시 시도</button>
              </div>
            ) : !items.length ? (
              <p className="p-4 text-sm text-slate-600">{unreadOnly ? "읽지 않은 알림이 없습니다." : "알림이 없습니다."}</p>
            ) : (
              <ul className="divide-y">
                {items.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => view(item)}
                      className={`block w-full space-y-1 px-4 py-3 text-left hover:bg-slate-100 ${!item.readAt ? "bg-slate-50" : ""}`}>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="font-semibold">{item.teamName}</span>
                        <span>{labels[item.kind]}</span>
                        {!item.readAt && <span className="text-[#246753]">안 읽음</span>}
                      </span>
                      <span className="block break-words text-sm">{item.summary}</span>
                      <time className="block text-xs text-slate-500" dateTime={item.occurredAt}>
                        {dateFormat.format(new Date(item.occurredAt))}
                      </time>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {inbox.hasNextPage && (
              <button type="button" className="w-full border-t p-2 text-sm underline" disabled={inbox.isFetchingNextPage}
                onClick={() => void inbox.fetchNextPage()}>{inbox.isFetchingNextPage ? "불러오는 중…" : "더 보기"}</button>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
