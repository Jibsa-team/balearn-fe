import Link from "next/link";
import { PopoverClose, PopoverContent } from "@/components/ui/popover";

const itemClass = "block w-full rounded-sm px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100";

export default function ProfileMenu({ profileHref, onLogout, isLoggingOut }: {
  profileHref: string;
  onLogout: () => void;
  isLoggingOut: boolean;
}) {
  return (
    <PopoverContent align="end" sideOffset={8} collisionPadding={8} aria-label="계정 설정"
      className="z-[var(--layer-header-menu)] w-[150px] p-1">
      <PopoverClose asChild>
        <Link href={profileHref} className={itemClass}>프로필 수정</Link>
      </PopoverClose>
      <button type="button" onClick={onLogout} disabled={isLoggingOut}
        className={`${itemClass} disabled:opacity-50`}>
        {isLoggingOut ? "로그아웃 중" : "로그아웃"}
      </button>
      <PopoverClose type="button" className={itemClass}>취소</PopoverClose>
    </PopoverContent>
  );
}
