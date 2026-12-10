"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { IoIosArrowDown, IoMdClose } from "react-icons/io";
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
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["teamInfo", id],
    queryFn: () => fetchTeamInfo(id as string),
    enabled: !!id,
  });

  useEffect(() => {
    if (!drawer || !isSidebarOpen) return;

    // Keep the modal state in sync with Tailwind's xl desktop navigation.
    const desktop = window.matchMedia("(min-width: 1280px)");
    if (desktop.matches) {
      onClose();
      return;
    }

    drawer.showModal();
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) onClose();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      drawer.close();
    };
  }, [drawer, isSidebarOpen, onClose]);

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
        className="fixed bottom-auto left-0 right-auto top-[70px] m-0 h-[calc(100dvh_-_70px)] max-h-none w-[min(300px,100%)] max-w-none overflow-y-auto overscroll-contain bg-white p-0 shadow-xl backdrop:bg-black/40 motion-safe:open:animate-in motion-safe:open:slide-in-from-left motion-safe:duration-200 xl:hidden"
      >
        {isSidebarOpen && (
          <div className="flex min-h-full flex-col bg-white">
            <div className="flex items-center justify-between px-5 pt-3">
              <h2 className="text-sm font-semibold text-gray-700">모임 메뉴</h2>
              <button type="button" onClick={onClose} aria-label="모임 메뉴 닫기"
                className="rounded-md p-2 text-gray-600 hover:bg-gray-100">
                <IoMdClose size={22} aria-hidden="true" />
              </button>
            </div>
            <SidebarContent teamInfo={data} isLoading={isLoading} onJoin={openJoinModal}
              onNavigate={onClose} portalContainer={drawer} />
          </div>
        )}
      </dialog>

      <JoinGroupModal isOpen={isJoinModalOpen} onClose={() => setIsJoinModalOpen(false)} />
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
    <div className="flex flex-1 flex-col justify-between gap-8 bg-white p-5 xl:bg-sidebarBg">
      <div>
        {isLoading ? <TeamInfoSkeleton /> : teamInfo && (
          <Popover key={pathname}>
            <PopoverTrigger asChild>
              <button type="button" aria-label={`모임 전환 · ${teamInfo.name}`}
                className="mb-5 flex w-full min-w-0 items-center justify-between gap-2 rounded text-left">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-[2.5px]">
                    <Image src={teamInfo.imgUrl || "/Avatar.png"} alt="" fill sizes="40px"
                      className="rounded-full object-cover" />
                  </span>
                  <span className="truncate text-[1.1rem]">{teamInfo.name}</span>
                </span>
                <IoIosArrowDown className="shrink-0" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <SidebarDropdown portalContainer={portalContainer} onSelect={onNavigate} />
          </Popover>
        )}
        <div className="mt-2.5 border-b border-black/5" />
        <nav aria-label="모임 화면">
          <SidebarItem onNavigate={onNavigate} />
        </nav>
      </div>

      <div className="flex w-full flex-col gap-2">
        <Link
          href={id ? `/setting/${id}/group-create` : "/setting/group-create"}
          onNavigate={onNavigate}
          className="group flex w-full items-center justify-center gap-2 rounded px-2 py-1 text-gray-500 hover:text-gray-700"
        >
          <HiPlusCircle className="text-[1.4rem] text-gray-400 group-hover:text-gray-500" aria-hidden="true" />
          모임 생성하기
        </Link>
        <button type="button" onClick={onJoin}
          className="group flex w-full items-center justify-center gap-2 rounded px-2 py-1 text-gray-500 hover:text-gray-700">
          <FaUserFriends className="text-[1.4rem] text-gray-400 group-hover:text-gray-500" aria-hidden="true" />
          모임 가입하기
        </button>
      </div>
    </div>
  );
}
