"use client";

import * as React from "react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { groupListQuery } from "@/app/lib/groupListQuery";
import useGroupStore from "@/store/useGroupStore";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { readJoinGroupResponse } from "./joinGroupResponse";

interface JoinInputProps {
  sidebarModalClose: React.Dispatch<React.SetStateAction<boolean>>;
}

export function InputOTPControlled({ sidebarModalClose }: JoinInputProps) {
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const errorId = React.useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setGroupId = useGroupStore((state) => state.setGroupId);
  const canSubmit = /^[a-z0-9]{6}$/i.test(value) && !isSubmitting;

  const handleJoinGroup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetchWithAuth(
        `${process.env.NEXT_PUBLIC_API_URL}/api/team/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteCode: value.toUpperCase() }),
        }
      );
      const result = await readJoinGroupResponse(response);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setGroupId(result.teamId);
      await queryClient.invalidateQueries({ queryKey: groupListQuery.queryKey });
      router.push(`/dashboard/${result.teamId}`);
      sidebarModalClose(false);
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
          maxLength={6}
          pattern="[A-Za-z0-9]*"
          autoCapitalize="characters"
          aria-label="모임 초대 코드"
          aria-describedby={error ? errorId : undefined}
          disabled={isSubmitting}
          value={value}
          onChange={(value) => {
            setValue(value);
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
