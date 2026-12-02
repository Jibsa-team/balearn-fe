"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { invitePath, parseInviteCode } from "@/app/lib/inviteCode";
import type { InviteCodeDto } from "@/types/invite/invite";

export default function UserInvite() {
  const { id } = useParams<{ id: string }>();
  const [invite, setInvite] = useState<{ code: string; link: string } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const createInvite = async () => {
    setIsCreating(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetchWithAuth(
        `${process.env.NEXT_PUBLIC_API_URL}/api/team/invite/${id}`,
        { cache: "no-store" },
      );
      const result: Partial<InviteCodeDto> | null = await response.json().catch(() => null);
      const rawCode = result?.result?.inviteCode;
      const code = typeof rawCode === "string" ? parseInviteCode(rawCode) : null;
      if (response.ok && result?.responseCode === "SUCCESS" && code) {
        setInvite({ code, link: new URL(invitePath(code), window.location.origin).href });
        setNotice("초대 코드와 링크를 만들었습니다.");
      } else {
        setError(response.status === 403
          ? "초대를 만들 권한이 없습니다."
          : "초대를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } catch {
      setError("연결 상태를 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setIsCreating(false);
    }
  };

  const copy = async (value: string, label: string) => {
    setNotice(null);
    setError(null);
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label}를 복사했습니다.`);
    } catch {
      setError("자동으로 복사할 수 없습니다. 입력란을 선택해 직접 복사해 주세요.");
    }
  };

  const share = async (link: string) => {
    setError(null);
    try {
      await navigator.share({ title: "Balearn 모임 초대", url: link });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setError("공유 메뉴를 열 수 없습니다. 초대 링크를 복사해 공유해 주세요.");
      }
    }
  };

  return (
    <section className="mt-12 w-full max-w-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">모임 초대</h2>
        <button
          type="button"
          onClick={() => void createInvite()}
          disabled={isCreating}
          className="rounded-lg bg-logoColor px-4 py-2 text-sm font-medium disabled:opacity-60"
        >
          {isCreating ? "만드는 중…" : invite ? "새 초대 만들기" : "초대 만들기"}
        </button>
      </div>
      {invite && (
        <div className="space-y-3">
          {[
            { fieldId: "invite-code", label: "초대 코드", value: invite.code },
            { fieldId: "invite-link", label: "초대 링크", value: invite.link },
          ].map(({ fieldId, label, value }) => (
            <div key={fieldId}>
              <label className="block text-sm font-medium" htmlFor={fieldId}>
                {label}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id={fieldId}
                  readOnly
                  value={value}
                  onFocus={(event) => event.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
                />
                <button type="button" onClick={() => void copy(value, label)} className="rounded-lg border px-3 py-2 text-sm">
                  {label} 복사
                </button>
              </div>
            </div>
          ))}
          <p className="text-sm text-slate-600">코드와 링크는 발급 후 24시간 동안 사용할 수 있습니다.</p>
          {typeof navigator.share === "function" && (
            <button type="button" onClick={() => void share(invite.link)} className="rounded-lg border px-3 py-2 text-sm">
              초대 링크 공유
            </button>
          )}
        </div>
      )}
      {notice && <p role="status" className="text-sm">{notice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}
