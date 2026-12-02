"use client";

import { useId, useState } from "react";
import Link from "next/link";
import JoinGroupModal from "@/components/modal/joinGroupModal";
import { groupSectionTitles } from "@/app/lib/groupRoutes";

export default function GroupEmpty({ section }: { section: keyof typeof groupSectionTitles }) {
  const titleId = useId();
  const [showJoinModal, setShowJoinModal] = useState(false);

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-h-[calc(100dvh-70px)] w-full min-w-0 flex-col items-center justify-center bg-white px-5 py-10 text-center"
    >
      <h1 id={titleId} className="text-2xl font-semibold text-slate-900">{groupSectionTitles[section]}</h1>
      <p className="mt-2 text-slate-600">가입한 모임이 없습니다.</p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
        <Link href="/setting/group-create" className="rounded-lg bg-logoColor px-5 py-3 font-medium text-slate-900">
          모임 만들기
        </Link>
        <button
          type="button"
          onClick={() => setShowJoinModal(true)}
          className="rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-900"
        >
          초대 코드로 가입
        </button>
      </div>
      {section === "setting" && <Link href="/setting/profile" className="mt-5 text-sm text-slate-700 underline">내 프로필 수정</Link>}
      <JoinGroupModal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        sidebarModalClose={setShowJoinModal}
      />
    </section>
  );
}
