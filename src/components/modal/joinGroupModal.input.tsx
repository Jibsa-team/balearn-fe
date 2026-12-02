"use client";

import * as React from "react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { parseInviteCode, parseInviteInput } from "@/app/lib/inviteCode";
import { joinGroup, openJoinedGroup } from "@/app/lib/joinGroup";

export function InputOTPControlled({ onClose }: { onClose: () => void }) {
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const errorId = React.useId();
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
        <InputOTP
          ref={inputRef}
          maxLength={6}
          pattern="[A-Za-z0-9]*"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onPasteCapture={(event) => {
            event.preventDefault();
            event.stopPropagation();
            pasteCode(event.clipboardData.getData("text/plain"));
          }}
          aria-label="모임 초대 코드"
          aria-describedby={error ? errorId : undefined}
          disabled={isSubmitting}
          value={value}
          onChange={(value) => {
            setValue(value.toUpperCase());
            setError(null);
          }}
          className="w-full"
        >
          <InputOTPGroup className="w-full flex gap-2">
            <InputOTPSlot index={0} className="border-[1px] border-logoColor" />
            <InputOTPSlot index={1} className="border-[1px] border-logoColor" />
            <InputOTPSlot index={2} className="border-[1px] border-logoColor" />
            <InputOTPSlot index={3} className="border-[1px] border-logoColor" />
            <InputOTPSlot index={4} className="border-[1px] border-logoColor" />
            <InputOTPSlot index={5} className="border-[1px] border-logoColor" />
          </InputOTPGroup>
        </InputOTP>
        <div className="text-center text-sm">영문 또는 숫자 6자리를 입력해 주세요.</div>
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
