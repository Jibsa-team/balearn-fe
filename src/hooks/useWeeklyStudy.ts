import { useQuery } from "@tanstack/react-query";
import { getWeeklyStudy } from "@/app/api/dashboard";
import { EventDto } from "@/types/calendar/event";
import { parseISO } from "date-fns";
import { schedulePeriod } from "@/utils/scheduleDate";

export function useWeeklyStudy(id: string, day: string) {
  const period = schedulePeriod(parseISO(day), "week");
  const fetchWeeklyStudyData = async (signal: AbortSignal): Promise<EventDto[]> => {
    const response = await getWeeklyStudy(id, period, signal);
    if (!response.ok) {
      throw new Error("주간 일정을 불러오지 못했습니다.");
    }

    const result = await response.json();
    return result.result;
  };

  return useQuery({
    queryKey: ["weeklyStudy", id, period] as const,
    queryFn: ({ signal }) => fetchWeeklyStudyData(signal),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}
