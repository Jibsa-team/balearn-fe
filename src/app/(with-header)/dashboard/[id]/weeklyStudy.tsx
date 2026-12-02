"use client";

import { addDays, parseISO, startOfISOWeek } from "date-fns";
import { parseScheduleDateTime } from "@/utils/scheduleDate";
import { EventDto } from "@/types/calendar/event";
import { useParams, useRouter } from "next/navigation";
import React from "react";

interface WeeklyStudyProps {
  weeklyData?: EventDto[];
  day: string;
}

function WeeklyStudy({ weeklyData, day }: WeeklyStudyProps) {
  const { id } = useParams();
  const router = useRouter();

  const weekdays = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];
  const monday = startOfISOWeek(parseISO(day));

  const getTopicForDay = (offset: number) => {
    if (!weeklyData || !Array.isArray(weeklyData)) return "-";

    const start = addDays(monday, offset);
    const end = addDays(start, 1);
    const schedules = weeklyData.filter((item) =>
      parseScheduleDateTime(item.startTime) < end && parseScheduleDateTime(item.endTime) > start,
    );

    if (schedules.length === 0)
      return <span className="text-gray-400">{"-"}</span>;

    return (
      <ul className="flex flex-col gap-1 list-none">
        {schedules.map((schedule) => (
          <li key={schedule.id} className="flex items-center">
            <span
              style={{ backgroundColor: schedule.color }}
              className="inline-block w-1.5 h-1.5 rounded-full mr-2"
            ></span>
            {schedule.topic}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="pl-[10px]">
      <header className="w-full flex justify-between items-center">
        <span className="sm:text-[1.4rem] text-[1.1rem] font-semibold text-gray-700">
          주간
        </span>
        <button type="button" onClick={() => router.push(`/calendars/${id}`)} className="px-[5px] py-[5px] sm:text-[1rem] text-[0.8rem] text-white rounded-lg bg-logoColor sm:mt-[10px] mt-[0px] sm:w-[150px] w-[80px]">
          일정 등록
        </button>
      </header>
      <div className="overflow-x-auto mt-4">
        <table className="min-w-full table-auto border-collapse border border-gray-300 rounded-xl">
          <thead>
            <tr>
              <th className="border border-gray-300 px-4 py-2 sm:text-[1.1rem] text-[1rem] sm:w-[20%]">
                요일
              </th>
              <th className="border border-gray-300 px-4 py-2 sm:text-[1.1rem] text-[1rem]">
                주제
              </th>
            </tr>
          </thead>
          <tbody>
            {weekdays.map((weekday, index) => (
              <tr key={weekday}>
                <td className="border border-gray-300 px-4 py-2 sm:text-[1rem] text-[0.9rem] text-center">
                  {weekday}
                </td>
                <td className="border border-gray-300 px-4 py-2 sm:text-[1rem] text-[0.9rem] text-center">
                  {getTopicForDay(index)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default React.memo(WeeklyStudy);
