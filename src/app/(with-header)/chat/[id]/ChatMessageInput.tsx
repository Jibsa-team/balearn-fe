"use client";

import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { type ChatDraft, restoreDraft, sendMessage } from "./chatAccess";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { IoMdSend } from "react-icons/io";

interface ChatMessageInputProps {
  isConnected: boolean;
  revoked: boolean;
  onRevoked: () => void;
  setConnectionError: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function ChatMessageInput({
  isConnected,
  revoked,
  onRevoked,
  setConnectionError,
}: ChatMessageInputProps) {
  const [draft, setDraft] = useState<ChatDraft>({ text: "", unconfirmed: [] });
  const newMessage = draft.text;
  const { id } = useParams();

  const [sending, setSending] = useState(false);
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || revoked || !isConnected || !newMessage.trim()) return;
    setSending(true);
    setDraft((current) => ({ ...current, text: "" }));
    const restore = () => setDraft((current) => restoreDraft(current, newMessage));
    setConnectionError(null);
    try {
      const result = await sendMessage(fetchWithAuth, String(id), newMessage.trim());
      if (result === "revoked") {
        restore();
        return onRevoked();
      }
    } catch {
      restore();
      setConnectionError("전송을 확인하지 못했습니다. 대화 내역을 확인한 후 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {draft.unconfirmed.length > 0 && (
        <div role="status" className="flex max-h-28 items-start gap-2 overflow-y-auto bg-headerBg px-4 py-2 text-sm">
          <p className="min-w-0 flex-1 whitespace-pre-wrap break-all select-text">
            전송 미확인 · {draft.unconfirmed.join("\n")}
          </p>
          <button type="button" onClick={() => setDraft((current) => ({ ...current, unconfirmed: [] }))}>
            닫기
          </button>
        </div>
      )}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-gray-200 bg-headerBg p-4 flex items-center gap-2"
      >
        <input
          type="text"
          value={newMessage}
          onChange={(e) => {
            const text = e.target.value;
            setDraft((current) => ({ ...current, text }));
          }}
          enterKeyHint="send"
          placeholder="메시지를 입력하세요..."
          className="flex-1 px-4 py-2 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:sm:text-[1rem] placeholder:text-[0.8rem]"
          readOnly={revoked}
          disabled={!revoked && !isConnected}
        />
        <button
          type="submit"
          onPointerDown={(event) => {
            // Keep the active editor focused without reopening a dismissed keyboard.
            if (event.currentTarget.form?.contains(document.activeElement) &&
                document.activeElement instanceof HTMLInputElement) {
              event.preventDefault();
            }
          }}
          disabled={sending || !isConnected || !newMessage.trim()}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          title={revoked ? "참여 권한 없음" : sending ? "전송 중" : isConnected ? "메시지 보내기" : "연결 중..."}
        >
          <IoMdSend
            className={`text-2xl ${
              isConnected && newMessage.trim() ? "text-blue-500" : "text-gray-400"
            }`}
          />
        </button>
      </form>
    </>
  );
}
