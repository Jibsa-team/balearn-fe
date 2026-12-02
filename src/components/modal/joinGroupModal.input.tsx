"use client";

import * as React from "react";
import { parseInviteCode, parseInviteInput } from "@/app/lib/inviteCode";
import { joinGroup, openJoinedGroup } from "@/app/lib/joinGroup";

export function JoinGroupForm({ onClose }: { onClose: () => void }) {
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();
  const inputId = React.useId();
  const hintId = React.useId();
  const code = parseInviteCode(value);
  const canSubmit = code !== null && !isSubmitting;

  const pasteCode = (text: string) => {
    const pastedCode = parseInviteInput(text, window.location.origin);
    setError(pastedCode ? null : "영문·숫자 6자리 코드 또는 Balearn 초대 링크를 붙여넣어 주세요.");
    if (pastedCode) setValue(pastedCode);
  };

  const handlePaste = async () => {
    try {
      pasteCode(await navigator.clipboard.readText());
    } catch {
      inputRef.current?.focus();
      setError("클립보드를 읽을 수 없습니다. 입력란을 길게 누르거나 키보드로 붙여넣어 주세요.");
    }
  };

  const handleJoinGroup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await joinGroup(code);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      onClose();
      openJoinedGroup(result.teamId);
    } catch {
      setError("연결 상태를 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleJoinGroup}>
      <div className="space-y-2 w-full flex flex-col items-center justify-center">
        <label htmlFor={inputId} className="sr-only">모임 초대 코드</label>
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          maxLength={6}
          pattern="[A-Za-z0-9]*"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="A1B2C3"
          onPaste={(event) => {
            event.preventDefault();
            pasteCode(event.clipboardData.getData("text/plain"));
          }}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          disabled={isSubmitting}
          value={value}
          onChange={(event) => {
            const input = event.currentTarget;
            if (!/^[a-z0-9]*$/i.test(input.value)) return;
            const uppercase = input.value.toUpperCase();
            if (uppercase !== input.value) {
              const { selectionStart, selectionEnd } = input;
              input.value = uppercase;
              input.setSelectionRange(selectionStart, selectionEnd);
            }
            setValue(uppercase);
            setError(null);
          }}
          className="w-full rounded-lg border border-slate-300 px-3 py-3 text-center font-mono text-xl tracking-[0.3em] placeholder:text-slate-400"
        />
        <p id={hintId} className="text-center text-sm">영문 또는 숫자 6자리를 입력해 주세요.</p>
        <button
          type="button"
          onClick={handlePaste}
          disabled={isSubmitting}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          붙여넣기
        </button>
        {error && (
          <p id={errorId} role="alert" className="text-center text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-center mt-6">
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-logoColor text-white px-4 py-2 rounded-lg disabled:opacity-50"
        >
          {isSubmitting ? "가입 중…" : "가입하기"}
        </button>
      </div>
    </form>
  );
}
