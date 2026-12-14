"use client";

import { groupListQuery } from "@/app/lib/groupListQuery";
import { PopoverClose, PopoverContent } from "@/components/ui/popover";
import useGroupStore from "@/store/useGroupStore";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";

export default function SidebarDropdown({ portalContainer, onSelect }: {
  portalContainer?: HTMLElement | null;
  onSelect: () => void;
}) {
  const { data: groups, isPending, isError } = useQuery(groupListQuery);
  const setGroupId = useGroupStore((state) => state.setGroupId);

  return (
    <PopoverContent portalContainer={portalContainer} align="start" sideOffset={28} aria-label="모임 목록"
      className="max-h-[min(18rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] overflow-y-auto rounded-lg border-gray-200 p-0 shadow-lg">
      {isPending ? (
        <p role="status" className="p-3 text-sm text-gray-600">모임을 불러오는 중입니다.</p>
      ) : isError && !groups ? (
        <p role="alert" className="p-3 text-sm text-red-600">모임 목록을 불러오지 못했습니다.</p>
      ) : !groups?.length ? (
        <p className="p-3 text-sm text-gray-600">가입한 모임이 없습니다.</p>
      ) : (
        <ul>
          {groups.map((group) => (
            <li key={group.id}>
              <PopoverClose asChild>
                <Link href={`/dashboard/${group.id}`} onNavigate={() => {
                  setGroupId(group.id);
                  onSelect();
                }} className="flex items-center gap-3 px-4 py-2 hover:bg-gray-100">
                  <span className="relative h-[30px] w-[30px] shrink-0 overflow-hidden rounded-full bg-gray-200">
                    {group.imgUrl && <Image src={group.imgUrl} alt="" fill sizes="30px" className="object-cover" />}
                  </span>
                  <span className="truncate">{group.name}</span>
                </Link>
              </PopoverClose>
            </li>
          ))}
        </ul>
      )}
    </PopoverContent>
  );
}
