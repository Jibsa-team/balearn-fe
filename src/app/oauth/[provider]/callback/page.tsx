"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import LoginLoading from "@/components/lottie/loading";
import { LoginRes } from "@/types/login/login";
import useAuthStore from "@/store/useAuthStore";
import { inviteLoginDestination } from "@/app/lib/inviteLogin";

const OAuthCallbackPage = () => {
  const router = useRouter();
  const [failure, setFailure] = useState<{ message: string; retryPath: string } | null>(null);
  const started = useRef(false);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function finishLogin() {
      if (new URLSearchParams(window.location.search).has("error")) {
        return "소셜 로그인을 완료하지 못했습니다. 다시 로그인해 주세요.";
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/reissue`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      );

      if (!response.ok) {
        return "로그인 세션을 확인할 수 없습니다. 다시 로그인해 주세요.";
      }

      const data: LoginRes = await response.json();
      setAccessToken(data.result.accessToken, data.result.expirationTime);

      router.replace(inviteLoginDestination(true) ?? "/dashboard");
    }

    void finishLogin()
      .catch(() => "로그인 처리 중 문제가 발생했습니다. 다시 시도해 주세요.")
      .then((message) => {
        if (message) setFailure({ message, retryPath: inviteLoginDestination() ?? "/" });
      });
  }, [router, setAccessToken]);

  if (failure) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p role="alert">{failure.message}</p>
        <Link href={failure.retryPath} className="underline">
          {failure.retryPath === "/" ? "로그인 화면으로 돌아가기" : "초대로 돌아가기"}
        </Link>
      </main>
    );
  }

  return (
    <div className="w-full h-screen flex justify-center items-center">
      <LoginLoading />
    </div>
  );
};

export default OAuthCallbackPage;
