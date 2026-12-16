import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import SockJS from "sockjs-client";
import { Client, IMessage } from "@stomp/stompjs";
import { ChatDto } from "@/types/chat/chat";
import useAuthStore from "@/store/useAuthStore";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { markChatNotificationRead, notificationKey } from "@/app/lib/notificationApi";
import { AuthSessionExpiredError, fetchWithAuth, getAccessToken } from "@/app/lib/fetchWithAuth";
import { checkMembership } from "./chatAccess";
import { chatMessageKey } from "./chatMessageKey";
import { canContinue, historyQuery, nextCursor, type HistoryCursor, type HistoryPage } from "./chatHistory";

const SOCKET_URL = `${process.env.NEXT_PUBLIC_API_URL}/ws`;
const API_URL = process.env.NEXT_PUBLIC_API_URL;
const PAGE_SIZE = 50;

function mergeMessages(existing: ChatDto[], incoming: ChatDto[]) {
  const messages = new Map([...existing, ...incoming].map((message) => [chatMessageKey(message), message]));
  return [...messages.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

class AccessRevoked extends Error {}

async function loadHistory(teamId: string, cursor?: HistoryCursor, signal?: AbortSignal) {
  const query = historyQuery(PAGE_SIZE, cursor);
  const response = await fetchWithAuth(`${API_URL}/api/chat/${teamId}?${query}`, { signal });
  if (response.status === 403) throw new AccessRevoked();
  if (!response.ok) throw new Error(`Chat history returned ${response.status}`);
  const page: { result: HistoryPage } = await response.json();
  return page.result;
}

interface ChatMessageListProps {
  onRevoked: () => void;
  setIsConnected: React.Dispatch<React.SetStateAction<boolean>>;
  setConnectionError: React.Dispatch<React.SetStateAction<string | null>>;
  clientRef: React.MutableRefObject<Client | null>;
}

function ChatMessageList({
  onRevoked,
  setIsConnected,
  setConnectionError,
  clientRef,
}: ChatMessageListProps) {
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<ChatDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const teamUser = useAuthStore((state) => state.teamUser);
  const { id } = useParams();
  const queryClient = useQueryClient();
  const scrollHeightBeforeUpdate = useRef<number>(0);
  const isNewMessage = useRef<boolean>(false);
  const historyPosition = useRef<HistoryCursor | undefined>(undefined);
  const lastSeenMessage = useRef<ChatDto | undefined>(undefined);
  const acknowledged = useRef<string | null>(null);
  const latestIncoming = teamUser?.teamId === Number(id)
    ? messages.findLast((item) => item.type === "TALK" && Number(item.sender.id) !== teamUser.id)?.id
    : undefined;

  useEffect(() => {
    if (typeof id !== "string" || !latestIncoming) return;
    const container = chatContainerRef.current;
    const readKey = `${id}:${latestIncoming}`;
    let delay: ReturnType<typeof setTimeout>;
    const queueRead = () => {
      clearTimeout(delay);
      delay = setTimeout(() => {
        if (document.visibilityState !== "visible" || acknowledged.current === readKey || !container ||
            container.scrollHeight - container.scrollTop - container.clientHeight > 100) return;
        acknowledged.current = readKey;
        void markChatNotificationRead(id, latestIncoming)
          .then(() => queryClient.invalidateQueries({ queryKey: notificationKey }))
          .catch(() => {
            if (acknowledged.current === readKey) acknowledged.current = null;
          });
      }, 350);
    };
    queueRead();
    document.addEventListener("visibilitychange", queueRead);
    container?.addEventListener("scroll", queueRead, { passive: true });
    return () => {
      clearTimeout(delay);
      document.removeEventListener("visibilitychange", queueRead);
      container?.removeEventListener("scroll", queueRead);
    };
  }, [id, latestIncoming, queryClient]);

  useEffect(() => {
    lastSeenMessage.current = messages.at(-1);
  }, [messages]);

  const fetchPreviousMessages = async (cursor: HistoryCursor) => {
    if (isLoading || !hasMore) return;

    try {
      setIsLoading(true);
      // 스크롤 높이 저장
      if (chatContainerRef.current) {
        scrollHeightBeforeUpdate.current =
          chatContainerRef.current.scrollHeight;
      }

      const result = await loadHistory(String(id), cursor);
      historyPosition.current = nextCursor(result);
      const older = result.contents;
      setMessages((previous) => mergeMessages(previous, older));
      if (older.length < PAGE_SIZE) {
        setHasMore(false);
      }
    } catch (error) {
      if (error instanceof AccessRevoked) return onRevoked();
      console.error("채팅 내역 불러오기 실패:", error);
      setConnectionError("채팅 내역을 불러오는데 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const position = historyPosition.current;
    if (event.currentTarget.scrollTop === 0 && position) {
      void fetchPreviousMessages(position);
    }
  };

  useEffect(() => {
    historyPosition.current = undefined;
    const initial = new AbortController();
    void loadHistory(String(id), undefined, initial.signal).then((result) => {
      if (initial.signal.aborted || historyPosition.current) return;
      historyPosition.current = nextCursor(result);
      const page = result.contents;
      setMessages((previous) => mergeMessages(previous, page));
      setHasMore(page.length === PAGE_SIZE);
    }).catch((error) => {
      if (!initial.signal.aborted && error instanceof AccessRevoked) return onRevoked();
      if (!initial.signal.aborted) setConnectionError("채팅 내역을 불러오지 못했습니다.");
    });
    let recovery: AbortController | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    const client = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      connectionTimeout: 10000,
      reconnectDelay: 2000,
      beforeConnect: async () => {
        try {
          const allowed = await checkMembership(fetchWithAuth, String(id));
          if (disposed) return;
          if (!allowed) {
            onRevoked();
            return;
          }
          const token = await getAccessToken();
          client.connectHeaders = { Authorization: `Bearer ${token}` };
        } catch (error) {
          if (disposed) return;
          await client.deactivate();
          if (disposed) return;

          if (error instanceof AuthSessionExpiredError) {
            setConnectionError("로그인이 만료되었습니다. 다시 로그인해 주세요.");
            return;
          }
          setConnectionError("채팅에 다시 연결하는 중입니다.");
          retry = setTimeout(() => client.activate(), client.reconnectDelay);
        }
      },
      onConnect: async () => {
        console.log("웹소켓 연결 성공!");
        setIsConnected(true);
        setConnectionError(null);

        client.subscribe(`/sub/api/chat/${id}`, (message: IMessage) => {
          try {
            const newMessage: ChatDto = JSON.parse(message.body);
            isNewMessage.current = true;
            setMessages((prev) => mergeMessages(prev, [newMessage]));
          } catch (error) {
            console.error("메시지 파싱 에러:", error);
          }
        });
        recovery?.abort();
        const request = new AbortController();
        recovery = request;
        const lastSeen = lastSeenMessage.current;
        try {
          let cursor: HistoryCursor | undefined;
          while (!request.signal.aborted) {
            const result = await loadHistory(String(id), cursor, request.signal);
            const page = result.contents;
            if (request.signal.aborted) return;
            isNewMessage.current = true;
            setMessages((previous) => mergeMessages(previous, page));
            const next = nextCursor(result);
            if (!cursor && !historyPosition.current) {
              historyPosition.current = next;
              setHasMore(page.length === PAGE_SIZE);
            }
            if (!lastSeen || !next || page.length < PAGE_SIZE ||
                page.some((message) => chatMessageKey(message) === chatMessageKey(lastSeen)) || !canContinue(cursor, next, lastSeen.createdAt)) break;
            cursor = next;
          }
        } catch (error) {
          if (!request.signal.aborted) {
            if (error instanceof AccessRevoked) return onRevoked();
            console.error("채팅 내역 복구 실패:", error);
            setConnectionError("채팅 내역을 불러오는데 실패했습니다.");
          }
        }
      },
      onDisconnect: () => {
        console.log("웹소켓 연결 끊김");
        setIsConnected(false);
      },
      onWebSocketClose: () => {
        recovery?.abort();
        setIsConnected(false);
        setConnectionError("채팅에 다시 연결하는 중입니다.");
      },
      onStompError: () => {
        setConnectionError("채팅 연결을 다시 확인하고 있습니다.");
      },
    });

    const verifyAccess = () => {
      if (document.hidden || !client.connected) return;
      void checkMembership(fetchWithAuth, String(id)).then((allowed) => {
        if (!disposed && !allowed) onRevoked();
      }).catch(() => {
        // A transient network failure is not proof that the member left.
      });
    };
    const timer = window.setInterval(verifyAccess, 30000);
    document.addEventListener("visibilitychange", verifyAccess);
    clientRef.current = client;
    client.activate();

    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", verifyAccess);
      clearTimeout(retry);
      initial.abort();
      recovery?.abort();
      client.onWebSocketClose = () => {};
      void client.deactivate();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [id, clientRef, setConnectionError, setIsConnected, onRevoked]);

  useEffect(() => {
    if (!chatContainerRef.current) return;

    if (isNewMessage.current) {
      // 새 메시지가 추가된 경우 스크롤을 맨 아래로
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
      isNewMessage.current = false;
    } else {
      // 이전 메시지를 불러온 경우 스크롤 위치 유지
      const newScrollHeight = chatContainerRef.current.scrollHeight;
      const scrollDiff = newScrollHeight - scrollHeightBeforeUpdate.current;
      if (scrollDiff > 0) {
        chatContainerRef.current.scrollTop = scrollDiff;
      }
    }
  }, [messages]);

  return (
    <div
      className="flex-1 overflow-y-auto p-4 bg-white"
      ref={chatContainerRef}
      onScroll={handleScroll}
    >
      {messages.map((msg) =>
        msg.sender.id !== teamUser?.id ? (
          <div key={chatMessageKey(msg)} className="flex flex-col gap-1 mb-4 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-[30px] h-[30px] relative flex-shrink-0">
                <Image
                  src={msg.sender.profileImageUrl}
                  alt="user image"
                  fill
                  sizes="30px"
                  className="rounded-full object-cover"
                />
              </div>
              <div className="flex flex-col items-start">
                <span className="sm:text-[0.8rem] text-[0.7rem]">
                  {msg.sender.nickname}
                </span>
                <span className="bg-white px-4 py-2 rounded-2xl shadow-sm max-w-[300px] break-words sm:text-[0.9rem] text-[0.8rem] border-[1px] border-gray-100">
                  {msg.message}
                </span>
              </div>
            </div>
            <span className="sm:text-[0.8rem] text-[0.7rem] text-[rgba(0,0,0,0.5)] mt-1 ml-2">
              {new Date(msg.createdAt).toLocaleTimeString()}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-end mb-4 animate-fade-in" key={chatMessageKey(msg)}>
            <div className="w-full flex flex-col items-end">
              <span className="sm:text-[1rem] text-[0.9rem] bg-logoColor text-white px-4 py-2 rounded-2xl shadow-sm max-w-[80%] break-words">
                {msg.message}
              </span>
              {msg.createdAt && (
                <span className="sm:text-[0.8rem] text-[0.7rem] text-[rgba(0,0,0,0.5)] text-gray-500 mt-1">
                  {new Date(msg.createdAt).toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}

export default ChatMessageList;
