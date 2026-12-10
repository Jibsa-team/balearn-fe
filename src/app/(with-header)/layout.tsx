"use client";

import Header from "@/components/header/header";
import Sidebar from "@/components/sidebar/sidebar";
import { groupListQuery } from "@/app/lib/groupListQuery";
import { groupRouteDestination, isStandaloneGroupRoute } from "@/app/lib/groupRoutes";
import useGroupStore from "@/store/useGroupStore";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useCallback, useEffect, useId, useState } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarPath, setSidebarPath] = useState<string | null>(null);
  const sidebarId = useId();
  const isSidebarOpen = sidebarPath === pathname;
  const closeSidebar = useCallback(() => setSidebarPath(null), []);
  if (sidebarPath !== null && !isSidebarOpen) {
    setSidebarPath(null);
  }
  const router = useRouter();
  const groupId = useGroupStore((state) => state.groupId);
  const groups = useQuery(groupListQuery);
  const standalone = isStandaloneGroupRoute(pathname);
  const destination = groups.data
    ? groupRouteDestination(pathname, groups.data.map(({ id }) => id), groupId)
    : null;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  if (!standalone && (groups.isPending || destination)) {
    return <p role="status" className="m-auto p-6 text-slate-600">모임 목록을 확인하고 있습니다.</p>;
  }

  if (!standalone && groups.isError && !groups.data) {
    return (
      <section className="m-auto space-y-4 p-6 text-center">
        <p role="alert">모임 목록을 불러오지 못했습니다.</p>
        <button type="button" className="rounded-lg border px-4 py-2" onClick={() => void groups.refetch()}>
          다시 시도
        </button>
      </section>
    );
  }

  return (
    <div className="flex w-full">
      <main className="w-full bg-sidebarBg">
        <Header
          sidebarId={sidebarId}
          isSidebarOpen={isSidebarOpen}
          onOpenSidebar={() => setSidebarPath(pathname)}
        />
        <div className="w-full h-full flex">
          <div className="mt-[70px] flex w-full">
            <Sidebar
              dialogId={sidebarId}
              isSidebarOpen={isSidebarOpen}
              onClose={closeSidebar}
            />
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
