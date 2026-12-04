import { useState } from "react";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { CurEventDto, UpdateEventDto } from "@/types/calendar/event";
import { scheduleRequest, scheduleJson } from "@/app/lib/scheduleApi";
import { refreshScheduleQueries, removeScheduleFromLists, removeScheduleFromMissions } from "@/app/lib/scheduleQueries";
import { useToast } from "@/hooks/use-toast";
import { parseScheduleDateTime } from "@/utils/scheduleDate";
import CalendarEventSkeleton from "../skeleton/calendar.event";
import ScheduleEditor from "./scheduleEditor";
import SchedulePanel from "./sideModal";
import DeleteEventModal from "./deleteEventModal";

export default function SideModalEvent({ teamId, eventId, onClose, readOnly = false }: {
  teamId: string;
  eventId: number;
  onClose: () => void;
  readOnly?: boolean;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const key = ["event", teamId, eventId] as const;
  const path = `schedule/${eventId}`;
  const event = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => scheduleRequest<CurEventDto>(path, "일정을 불러오지 못했습니다.", { signal }),
  });

  const update = useMutation({
    mutationFn: (fields: UpdateEventDto) => scheduleRequest<CurEventDto>(
      path, "일정을 수정하지 못했습니다.", scheduleJson("PUT", fields),
    ),
    onSuccess: async (saved) => {
      queryClient.setQueryData(key, saved);
      if (saved.mission.length === 0) removeScheduleFromMissions(queryClient, teamId, eventId);
      await refreshScheduleQueries(queryClient, teamId);
      toast({ title: "일정 수정 성공" });
      onClose();
    },
    onError: (error) => toast({ title: "일정 수정 실패", description: error.message, variant: "destructive" }),
  });
  const remove = useMutation({
    mutationFn: () => scheduleRequest(path, "일정을 삭제하지 못했습니다.", { method: "DELETE" }),
    onSuccess: async () => {
      removeScheduleFromLists(queryClient, teamId, eventId);
      await refreshScheduleQueries(queryClient, teamId);
      queryClient.removeQueries({ queryKey: key, exact: true });
      toast({ title: "일정 삭제 성공" });
      onClose();
    },
    onError: (error) => {
      setConfirmDelete(false);
      toast({ title: "일정 삭제 실패", description: error.message, variant: "destructive" });
    },
  });

  return (
    <SchedulePanel title={readOnly ? "일정 상세" : "일정 수정"} onClose={onClose}>
      {event.isPending && <CalendarEventSkeleton />}
      {event.isError && !event.data && (
        <div className="space-y-2">
          <p role="alert">일정을 불러오지 못했습니다.</p>
          <button type="button" className="underline" onClick={() => void event.refetch()}>다시 시도</button>
        </div>
      )}
      {event.data && readOnly && (
        <article className="space-y-4">
          <h3 className="font-semibold">{event.data.topic}</h3>
          <p className="text-sm text-slate-700">
            {format(parseScheduleDateTime(event.data.startTime), "M/d HH:mm")} – {format(parseScheduleDateTime(event.data.endTime), "M/d HH:mm")} (한국 시간)
          </p>
          {event.data.mission.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {event.data.mission.map((mission) => <li key={mission.id}>{mission.detail}</li>)}
            </ul>
          )}
        </article>
      )}
      {event.data && !readOnly && (
        <>
          <ScheduleEditor
            initial={{
              start: parseScheduleDateTime(event.data.startTime),
              end: parseScheduleDateTime(event.data.endTime),
              originalStart: event.data.startTime,
              originalEnd: event.data.endTime,
              goal: { id: 0, detail: event.data.topic, color: event.data.color },
              missions: event.data.mission,
            }}
            onSave={(fields) => update.mutate(fields)}
            saving={update.isPending}
            disabled={remove.isPending}
            submitLabel="수정하기"
          />
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={update.isPending || remove.isPending}
            className="mt-3 w-full rounded-lg bg-[#FB4358] py-2 text-white disabled:opacity-60"
          >
            일정 삭제하기
          </button>
        </>
      )}
      <DeleteEventModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirmDelete={() => remove.mutate()}
        isDeleting={remove.isPending}
      />
    </SchedulePanel>
  );
}
