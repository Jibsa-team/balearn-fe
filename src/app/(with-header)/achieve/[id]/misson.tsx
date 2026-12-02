"use client";

import { useState } from "react";
import { format, isSameDay } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useParams } from "next/navigation";
import { hexToRgba } from "@/app/lib/color";
import { scheduleJson, scheduleRequest } from "@/app/lib/scheduleApi";
import MissionSkeleton from "@/components/skeleton/missonSkelton";
import { useScheduleDay } from "@/hooks/useScheduleDay";
import { useToast } from "@/hooks/use-toast";
import type { TodayGoalDto } from "@/types/leaderboard/leaderboard";
import { parseScheduleDateTime } from "@/utils/scheduleDate";
import NoMisson from "./noMisson";

export default function Mission() {
  const { id } = useParams<{ id: string }>();
  const day = useScheduleDay();
  return <TodayMissions key={`${id}-${day}`} teamId={id} day={day} />;
}

function TodayMissions({ teamId, day }: { teamId: string; day: string }) {
  const [changes, setChanges] = useState<Record<number, boolean>>({});
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const missionKey = ["mission", teamId, day] as const;

  const today = useQuery({
    queryKey: missionKey,
    queryFn: ({ signal }) => scheduleRequest<TodayGoalDto[]>(
      `schedule/today/team/${teamId}`, "오늘의 미션을 불러오지 못했습니다.", { signal },
    ),
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const save = useMutation({
    mutationFn: (record: Record<number, boolean>) => {
      const ids = Object.entries(record);
      return scheduleRequest(
        `leaderboard/${teamId}/clear`, "미션 변경을 저장하지 못했습니다.",
        scheduleJson("POST", {
          createIds: ids.filter(([, value]) => value).map(([id]) => Number(id)),
          deleteIds: ids.filter(([, value]) => !value).map(([id]) => Number(id)),
        }),
      );
    },
    onSuccess: async (_, saved) => {
      queryClient.setQueryData<TodayGoalDto[]>(missionKey, (schedules) => schedules?.map((schedule) => ({
        ...schedule,
        mission: schedule.mission.map((item) => ({ ...item, clear: saved[item.id] ?? item.clear })),
      })));
      setChanges({});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: missionKey }),
        queryClient.invalidateQueries({ queryKey: ["leaderboard", teamId] }),
      ]);
      toast({ title: "미션 변경을 저장했습니다." });
    },
    onError: (error) => toast({ title: "미션 저장 실패", description: error.message, variant: "destructive" }),
  });

  const schedules = (today.data ?? []).filter((schedule) => schedule.mission.length > 0);
  const selected: Record<number, boolean> = {};
  for (const schedule of schedules) {
    for (const { id, clear } of schedule.mission) {
      if (changes[id] !== undefined && changes[id] !== clear) selected[id] = changes[id];
    }
  }
  const hasChanges = Object.keys(selected).length > 0;

  if (today.isPending) return <MissionSkeleton />;

  return (
    <section className="mt-4 md:mt-[60px]" aria-label="오늘의 미션">
      <header className="mb-4 flex items-center gap-2">
        <Image src="/mission.png" alt="" width={40} height={40} />
        <h3 className="text-lg font-semibold">오늘의 미션</h3>
      </header>
      {today.isError && (
        <div className="mb-4 space-y-2">
          <p role="alert">오늘의 미션을 불러오지 못했습니다.</p>
          <button type="button" className="underline" onClick={() => void today.refetch()}>다시 시도</button>
        </div>
      )}
      {!today.isError && schedules.length === 0 && <NoMisson />}
      {schedules.map((schedule) => {
        const start = parseScheduleDateTime(schedule.startTime);
        const end = parseScheduleDateTime(schedule.endTime);
        const timeFormat = isSameDay(start, end) ? "HH:mm" : "M/d HH:mm";
        return (
          <details key={schedule.id} className="mb-3 rounded-lg" style={{ backgroundColor: hexToRgba(schedule.color, 0.08) }}>
            <summary className="cursor-pointer p-3">
              <span className="ml-2 font-semibold">{schedule.topic}</span>
              <span className="ml-2 text-sm text-slate-700">{format(start, timeFormat)} – {format(end, timeFormat)}</span>
            </summary>
            <ul className="space-y-2 px-4 pb-4">
              {schedule.mission.map((item) => (
                <li key={item.id}>
                  <label className="flex min-w-0 cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={selected[item.id] ?? item.clear}
                      disabled={save.isPending}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setChanges((previous) => {
                          const next = { ...previous };
                          if (checked === item.clear) delete next[item.id];
                          else next[item.id] = checked;
                          return next;
                        });
                      }}
                      className="mt-1"
                    />
                    <span className="break-words text-sm">{item.detail}</span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      {schedules.length > 0 && (
        <button
          type="button"
          disabled={!hasChanges || save.isPending || today.isError}
          onClick={() => save.mutate(selected)}
          className="w-full rounded-lg bg-logoColor px-4 py-2 font-medium disabled:opacity-60"
        >
          {save.isPending ? "저장 중…" : "미션 변경 저장"}
        </button>
      )}
    </section>
  );
}
