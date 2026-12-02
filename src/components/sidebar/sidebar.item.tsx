import React, { Dispatch, SetStateAction } from "react";
import { MdDashboard } from "react-icons/md";
import { FaRegCalendarMinus } from "react-icons/fa";
import { FaCloud } from "react-icons/fa";
import { TbMessage2Filled } from "react-icons/tb";
import { HiMiniWrenchScrewdriver } from "react-icons/hi2";
import { GrAchievement } from "react-icons/gr";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

const categories = [
  {
    name: "Dashboard",
    icon: <MdDashboard className="text-[20px]" />,
    url: "dashboard",
  },
  {
    name: "Calendars",
    icon: <FaRegCalendarMinus className="text-[20px]" />,
    url: "calendars",
  },
  {
    name: "Message",
    icon: <TbMessage2Filled className="text-[20px]" />,
    url: "chat",
  },
  {
    name: "Files",
    icon: <FaCloud className="text-[20px]" />,
    url: "files",
  },
  {
    name: "Setting",
    icon: <HiMiniWrenchScrewdriver className="text-[20px]" />,
    url: "setting",
  },
  {
    name: "Achieve",
    icon: <GrAchievement className="text-[20px]" />,
    url: "achieve",
  },
];

interface SidebarItemProps {
  setIsSidebarOpen: Dispatch<SetStateAction<boolean>>;
}

function SidebarItem({ setIsSidebarOpen }: SidebarItemProps) {
  const { id } = useParams();
  const pathname = usePathname();

  const handleClick = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="mt-10 grid grid-cols-2 w-full cursor-pointer">
      {categories.map((item, index) => {
        const isSelected = pathname.startsWith(`/${item.url}`);
        return (
          <Link href={id ? `/${item.url}/${id}` : `/${item.url}`} key={index}>
            <div
              onClick={handleClick}
              className={`group flex flex-col justify-center items-center w-[100px] h-[100px] rounded-lg border-gray-200 border-[1px] transition-all duration-200 
               ${
                 isSelected
                   ? "bg-white shadow-md"
                   : "hover:scale-110 hover:bg-white hover:shadow-md"
               }`}
            >
              <div
                className={`${
                  isSelected
                    ? "text-logoColor"
                    : "text-unActiveColor group-hover:text-logoColor"
                }`}
              >
                {item.icon}
              </div>
              <span
                className={`mt-2 text-[13px] ${
                  isSelected
                    ? "text-logoColor"
                    : "text-unActiveColor group-hover:text-logoColor"
                }`}
              >
                {item.name}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default SidebarItem;
