"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import LoginScreen from "@/components/login/LoginScreen";
import { AuthSessionExpiredError } from "@/app/lib/fetchWithAuth";
import { parseInviteCode } from "@/app/lib/inviteCode";
import { joinGroup, openJoinedGroup } from "@/app/lib/joinGroup";

type InviteStatus =
  | { type: "joining" | "login" }
  | { type: "error"; message: string; retryable: boolean };

function subscribeToHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

export default function InviteLanding() {
  const hash = useSyncExternalStore<string | null>(subscribeToHash, () => window.location.hash, () => null);
  if (hash === null) return <InviteMessage />;

  const code = parseInviteCode(hash.slice(1));
  return code
    ? <InviteAttempt key={code} code={code} />
    : <InviteMessage message="초대 링크가 올바르지 않습니다. 모임 관리자에게 새 링크를 요청해 주세요." />;
}

function InviteAttempt({ code }: { code: string }) {
  const [status, setStatus] = useState<InviteStatus>({ type: "joining" });
  const [attempt, setAttempt] = useState(0);
  const pending = useRef<ReturnType<typeof joinGroup> | null>(null);

  useEffect(() => {
    let active = true;
    // Share the request if React runs the effect again during development.
    const request = pending.current ??= joinGroup(code, false);
    void request.then((result) => {
      if (!active) return;
      if (result.ok) openJoinedGroup(result.teamId, true);
      else setStatus({ type: "error", message: result.message, retryable: result.retryable });
    }).catch((error: unknown) => {
      if (!active) return;
      if (error instanceof AuthSessionExpiredError) setStatus({ type: "login" });
      else setStatus({
        type: "error",
        message: "연결 상태를 확인한 뒤 다시 시도해 주세요.",
        retryable: true,
      });
    });
    return () => { active = false; };
  }, [code, attempt]);

  if (status.type === "login") return <LoginScreen inviteCode={code} />;
  if (status.type !== "error") return <InviteMessage />;

  const retry = () => {
    pending.current = null;
    setStatus({ type: "joining" });
    setAttempt((previous) => previous + 1);
  };
  return <InviteMessage message={status.message} retry={status.retryable ? retry : undefined} />;
}

function InviteMessage({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-slate-50 px-5">
      <section className="w-full max-w-md space-y-4 rounded-xl border bg-white p-6 text-center">
        <h1 className="text-xl font-semibold">모임 초대</h1>
        {message ? (
          <>
            <p role="alert" className="text-sm text-slate-700">{message}</p>
            {retry && (
              <button type="button" onClick={retry} className="rounded-lg bg-logoColor px-4 py-2">
                다시 시도
              </button>
            )}
            <Link href="/dashboard" className="block text-sm underline">모임 목록 열기</Link>
          </>
        ) : (
          <p role="status" className="text-sm text-slate-700">초대를 확인하고 있습니다.</p>
        )}
      </section>
    </main>
  );
}
