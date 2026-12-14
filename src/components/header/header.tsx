"use client";

import { IoIosMenu } from "react-icons/io";
import Image from "next/image";
import Link from "next/link";
import { User } from "@/types/user/user";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAuthStore from "@/store/useAuthStore";
import useGroupStore from "@/store/useGroupStore";
import useFileStore from "@/store/useFileStore";
import { toast } from "@/hooks/use-toast";
import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { useParams, usePathname, useRouter } from "next/navigation";
import ProfileMenu from "./profileMenu";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import { TeamUser } from "@/types/dashboard/dashboard";
import { NotificationBell } from "@/components/notifications/NotificationBell";

interface HeaderProps {
  sidebarId: string;
  isSidebarOpen: boolean;
  onOpenSidebar: () => void;
}

async function fetchUserData(): Promise<User> {
  const response = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_API_URL}/api/user/me`
  );
  if (!response.ok) throw new Error("Unable to fetch the user profile");
  const data = await response.json();
  return data.result;
}

async function fetchTeamUserData(id: string): Promise<TeamUser> {
  const response = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_API_URL}/api/team/${id}/me`
  );
  if (!response.ok) throw new Error("Unable to fetch the team profile");
  const data = await response.json();
  return data.result;
}

function Header({ sidebarId, isSidebarOpen, onOpenSidebar }: HeaderProps) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setUser = useAuthStore((state) => state.setUser);
  const setTeamUser = useAuthStore((state) => state.setTeamUser);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setGroupId = useGroupStore((state) => state.setGroupId);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { id } = useParams();
  const pathname = usePathname();

  const { data } = useQuery<User | TeamUser>({
    queryKey: ["userData", id || "default"],
    queryFn: () => (id ? fetchTeamUserData(id as string) : fetchUserData()),
    enabled: !!accessToken,
    select: (data: User | TeamUser) => {
      if ("teamId" in data) {
        setTeamUser(data);
        return data;
      } else {
        setUser(data);
        return data;
      }
    },
  });

  const logout = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/logout`,
        { method: "POST" }
      );
      if (!response.ok) throw new Error("Logout request failed");
    },
    onSuccess: () => {
      clearSession();
      setGroupId(0);
      useFileStore.getState().clearFiles();
      queryClient.clear();
      router.replace("/");
    },
    onError: () => {
      toast({ title: "로그아웃하지 못했습니다", description: "잠시 후 다시 시도해 주세요." });
    },
  });

  return (
    <div className="flex justify-between w-full h-[70px] p-[20px] bg-headerBg fixed top-0 z-[var(--layer-header)]">
      <div className="flex items-center">
        <button
          type="button"
          aria-label="모임 메뉴"
          aria-haspopup="dialog"
          aria-expanded={isSidebarOpen}
          aria-controls={sidebarId}
          className="mr-[20px] size-[23px] shrink-0 xl:hidden"
          onClick={onOpenSidebar}
        >
          <IoIosMenu className="h-[23px] w-[23px] text-gray-500" aria-hidden="true" />
        </button>
        <Link
          href={id ? `/dashboard/${id}` : "/dashboard"}
          className="text-[#C9D439] text-[1.4rem]"
        >
          Balearn
        </Link>
      </div>
      <div className="flex shrink-0 items-center md:mr-[30px]">
        <NotificationBell key={`notifications:${pathname}`} enabled={Boolean(accessToken)} currentTeam={Number(id) || 0} />
        <Popover key={`profile:${pathname}`}>
          <PopoverTrigger asChild>
            <button type="button" aria-label="계정 메뉴" className="relative ml-[20px] block h-[30px] w-[30px]">
              <Image
                src={(data && ("teamId" in data ? data.imgUrl : data.profileImageUrl)) || "/Avatar.png"}
                alt=""
                fill
                sizes="30px"
                className="rounded-full object-cover"
                priority={true}
              />
            </button>
          </PopoverTrigger>
          <ProfileMenu
            profileHref={id ? `/setting/${id}/profile` : "/setting/profile"}
            onLogout={() => logout.mutate()}
            isLoggingOut={logout.isPending}
          />
        </Popover>
      </div>
    </div>
  );
}

export default Header;
