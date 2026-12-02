"use client";

import { useDashboard } from "@/hooks/useDashboard";
import Daliy from "./daliy";
import Member from "./member";
import Notify from "./notify";
import WeeklyStudy from "./weeklyStudy";
import { useParams } from "next/navigation";
import { useWeeklyStudy } from "@/hooks/useWeeklyStudy";
import { useScheduleDay } from "@/hooks/useScheduleDay";

export default function Home() {
  const { id } = useParams();
  const { data, isLoading, isError } = useDashboard(id as string);
  const day = useScheduleDay();
  const weekly = useWeeklyStudy(id as string, day);

  return (
    <div className="w-full sm:p-[30px] p-[15px] bg-white shadow-md overflow-y-scroll">
      <Notify data={data} isLoading={isLoading} isError={isError} />
      <Daliy data={data} isLoading={isLoading} isError={isError} />
      <Member data={data} isLoading={isLoading} isError={isError} />
      <WeeklyStudy weeklyData={weekly.data} day={day} />
      {weekly.isError && (
        <div className="space-x-3 py-2">
          <span role="alert">주간 일정을 불러오지 못했습니다.</span>
          <button type="button" className="underline" onClick={() => void weekly.refetch()}>다시 시도</button>
        </div>
      )}
    </div>
  );
}
