"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { IoIosArrowDown } from "react-icons/io";
import { HiPlusCircle } from "react-icons/hi2";
import { FaUserFriends } from "react-icons/fa";
import JoinGroupModal from "@/components/modal/joinGroupModal";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { Team } from "@/types/dashboard/dashboard";
import TeamInfoSkeleton from "../skeleton/teamInfoSkelton";
import SidebarDropdown from "./sidebar.dropdown";
import SidebarItem from "./sidebar.item";

interface SidebarProps {
  dialogId: string;
  isSidebarOpen: boolean;
  onClose: () => void;
}

async function fetchTeamInfo(id: string): Promise<Team> {
  const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/api/team/${id}`);
  if (!response.ok) throw new Error("Team not found");
  const data = await response.json();
  return data.result.team;
}

export default function Sidebar({ dialogId, isSidebarOpen, onClose }: SidebarProps) {
  const [drawer, setDrawer] = useState<HTMLDialogElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  // Keep the panel mounted until the closing animation completes.
  if (isSidebarOpen && !drawerVisible) setDrawerVisible(true);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["teamInfo", id],
    queryFn: () => fetchTeamInfo(id as string),
    enabled: !!id,
  });

  useLayoutEffect(() => {
    if (!drawer || !drawerVisible || !panel.current) return;
    const element = panel.current;

    // Keep the modal state in sync with Tailwind's xl desktop navigation.
    const desktop = window.matchMedia("(min-width: 1280px)");
    const finishClose = () => {
      drawer.close();
      setDrawerVisible(false);
    };
    const closeOnDesktop = () => {
      if (!desktop.matches) return;
      finishClose();
      onClose();
    };
    if (desktop.matches) {
      closeOnDesktop();
      return;
    }

    if (isSidebarOpen) drawer.showModal();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hidden = "translateX(-100%)";
    const animation = element.animate(
      [
        { transform: isSidebarOpen ? hidden : getComputedStyle(element).transform },
        { transform: isSidebarOpen ? "translateX(0)" : hidden },
      ],
      { duration: reducedMotion ? 0 : 200, easing: isSidebarOpen ? "ease-out" : "ease-in", fill: "forwards" },
    );
    if (!isSidebarOpen) animation.onfinish = finishClose;
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      if (isSidebarOpen && animation.playState === "running") {
        element.style.transform = getComputedStyle(element).transform;
      }
      animation.cancel();
    };
  }, [drawer, drawerVisible, isSidebarOpen, onClose]);

  const openJoinModal = () => {
    onClose();
    setIsJoinModalOpen(true);
  };

  return (
    <>
      <aside className="hidden h-[calc(100dvh_-_70px)] w-[300px] shrink-0 flex-col overflow-y-auto bg-white shadow-xl xl:flex">
        <SidebarContent teamInfo={data} isLoading={isLoading} onJoin={openJoinModal} onNavigate={onClose} />
      </aside>

      <dialog
        id={dialogId}
        ref={setDrawer}
        aria-label="모임 메뉴"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        className="fixed bottom-auto left-0 right-auto top-[70px] m-0 h-[calc(100dvh_-_70px)] max-h-none w-[min(300px,100%)] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-transparent xl:hidden"
      >
        {drawerVisible && (
          <>
            {/* The header icon stays visible behind the transparent close target in the modal. */}
            <button type="button" onClick={onClose} aria-label="모임 메뉴 닫기"
              className="fixed left-5 top-[23.5px] size-[23px] rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-600"
            />
            <div ref={panel} inert={!isSidebarOpen}
              className="flex h-full flex-col overflow-y-auto overscroll-contain bg-white shadow-xl">
              <SidebarContent teamInfo={data} isLoading={isLoading} onJoin={openJoinModal}
                onNavigate={onClose} portalContainer={drawer} />
            </div>
          </>
        )}
      </dialog>

      <JoinGroupModal isOpen={isJoinModalOpen && !drawerVisible} onClose={() => setIsJoinModalOpen(false)} />
    </>
  );
}

function SidebarContent({ teamInfo, isLoading, onJoin, onNavigate, portalContainer }: {
  teamInfo?: Team;
  isLoading: boolean;
  onJoin: () => void;
  onNavigate: () => void;
  portalContainer?: HTMLElement | null;
}) {
  const { id } = useParams();
  const pathname = usePathname();

  return (
    <div className="flex flex-1 flex-col items-center justify-between bg-white p-5 lg:bg-sidebarBg">
      <div className="max-w-full">
        {isLoading ? <TeamInfoSkeleton /> : teamInfo && (
          <Popover key={pathname}>
            <PopoverTrigger asChild>
              <button type="button" aria-label={`모임 전환 · ${teamInfo.name}`}
                className="flex w-full min-w-0 items-center justify-between gap-2 rounded text-left">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-[2.5px]">
                    <Image src={teamInfo.imgUrl || "/Avatar.png"} alt="" fill sizes="40px"
                      className="rounded-full object-cover" />
                  </span>
                  <span className="mt-[3px] truncate text-[1.1rem]">{teamInfo.name}</span>
                </span>
                <IoIosArrowDown className="shrink-0" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <SidebarDropdown portalContainer={portalContainer} onSelect={onNavigate} />
          </Popover>
        )}
        <div className="mt-5 w-full border" />
        <nav aria-label="모임 화면">
          <SidebarItem onNavigate={onNavigate} />
        </nav>
      </div>

      <div className="flex w-full flex-col items-start">
        <Link
          href={id ? `/setting/${id}/group-create` : "/setting/group-create"}
          onNavigate={onNavigate}
          className="group mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2.5 text-base text-black/40 hover:text-black/60"
        >
          <HiPlusCircle className="text-[1.4rem] text-black/20 group-hover:text-black/40" aria-hidden="true" />
          모임 생성하기
        </Link>
        <button type="button" onClick={onJoin}
          className="group mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2.5 text-base text-black/40 hover:text-black/60">
          <FaUserFriends className="text-[1.4rem] text-black/20 group-hover:text-black/40" aria-hidden="true" />
          모임 가입하기
        </button>
      </div>
    </div>
  );
}
