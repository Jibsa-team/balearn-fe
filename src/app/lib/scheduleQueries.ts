import type { QueryClient } from "@tanstack/react-query";
import type { EventDto } from "@/types/calendar/event";
import type { TodayGoalDto } from "@/types/leaderboard/leaderboard";

export function removeScheduleFromLists(queryClient: QueryClient, teamId: string, eventId: number) {
  for (const list of ["events", "weeklyStudy"]) {
    queryClient.setQueriesData<EventDto[]>({ queryKey: [list, teamId] }, (events) =>
      events?.filter(({ id }) => id !== eventId),
    );
  }
  removeScheduleFromMissions(queryClient, teamId, eventId);
}

export function removeScheduleFromMissions(queryClient: QueryClient, teamId: string, eventId: number) {
  queryClient.setQueriesData<TodayGoalDto[]>({ queryKey: ["mission", teamId] }, (schedules) =>
    schedules?.filter(({ id }) => id !== eventId),
  );
}

export function refreshScheduleQueries(queryClient: QueryClient, teamId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["events", teamId] }),
    queryClient.invalidateQueries({ queryKey: ["weeklyStudy", teamId], refetchType: "all" }),
    queryClient.invalidateQueries({ queryKey: ["mission", teamId], refetchType: "all" }),
  ]);
}
