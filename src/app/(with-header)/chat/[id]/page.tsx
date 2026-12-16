"use client";

import React, { useCallback, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import ChatMessageList from "./ChatMessageList";
import ChatMessageInput from "./ChatMessageInput";
import { useViewport } from "@/hooks/useViewport";
import { useParams } from "next/navigation";

function ChatPage() {
  const { id } = useParams();
  useViewport();
  return <ChatRoom key={String(id)} />;
}

function ChatRoom() {
  const [revoked, setRevoked] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);
  const revoke = useCallback(() => {
    setRevoked(true);
    setIsConnected(false);
    void clientRef.current?.deactivate();
  }, []);

  return (
    <div
      className="w-full flex flex-col bg-gray-50"
      style={{
        height: "calc(var(--vh, 1vh) * 100 - 70px)",
      }}
    >
      {!revoked && connectionError && (
        <div className="bg-red-100 text-red-700 p-2 text-center">
          {connectionError}
        </div>
      )}
      {revoked ? (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
          <p>이 모임의 채팅에 더 이상 참여할 수 없습니다.</p>
          <p className="text-sm text-gray-600">작성 중인 내용은 아래 입력창에서 복사할 수 있습니다.</p>
          <button type="button" className="text-blue-700 underline" onClick={() => window.location.replace("/dashboard")}>
            대시보드로 이동
          </button>
        </div>
      ) : <ChatMessageList
        onRevoked={revoke}
        setIsConnected={setIsConnected}
        clientRef={clientRef}
        setConnectionError={setConnectionError}
      />}
      <ChatMessageInput
        isConnected={!revoked && isConnected}
        revoked={revoked}
        onRevoked={revoke}
        setConnectionError={setConnectionError}
      />
    </div>
  );
}

export default ChatPage;
