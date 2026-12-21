"use client";

import { useState } from "react";
import { addHours, format, parse, startOfWeek, setHours, startOfDay, getDay } from "date-fns";
import { ko } from "date-fns/locale";
import { Calendar, dateFnsLocalizer, type SlotInfo } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { hexToRgba } from "@/app/lib/color";
import { scheduleJson, scheduleRequest } from "@/app/lib/scheduleApi";
import { refreshScheduleQueries } from "@/app/lib/scheduleQueries";
import { useToast } from "@/hooks/use-toast";
import { parseScheduleDateTime, scheduleNow, schedulePeriod } from "@/utils/scheduleDate";
import type { CreateEventDto, CustomEvent, EventDto } from "@/types/calendar/event";
import CalendarsHeader from "./calendars.header";
import ScheduleEditor, { type ScheduleDraft } from "@/components/calendar/scheduleEditor";
import SchedulePanel from "@/components/calendar/sideModal";
import SideModalEvent from "@/components/calendar/sideModal.event";

const localizer = dateFnsLocalizer({
  format, parse, startOfWeek, getDay,
  locales: { ko: { ...ko, options: { weekStartsOn: 1, firstWeekContainsDate: 4 } } },
});

export default function SchedulePage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const linkedId = Number(search.get("schedule"));
  const linkedEvent = Number.isSafeInteger(linkedId) && linkedId > 0 ? linkedId : null;
  const [view, setView] = useState<"week" | "month">("week");
  const [date, setDate] = useState(scheduleNow);
  const [draft, setDraft] = useState<ScheduleDraft | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null);
  const openEvent = draft ? null : selectedEvent ?? linkedEvent;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const period = schedulePeriod(date, view);

  const events = useQuery({
    queryKey: ["events", id, view, period],
    queryFn: ({ signal }) => scheduleRequest<EventDto[]>(`schedule/${view}/team/${id}?${period}`, "일정을 불러오지 못했습니다.", { signal }),
    select: (data): CustomEvent[] => data.map(({ id, startTime, endTime, topic, color }) => ({
      id, start: parseScheduleDateTime(startTime), end: parseScheduleDateTime(endTime), title: topic, color,
    })),
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const create = useMutation({
    mutationFn: (fields: CreateEventDto) => scheduleRequest(
      "schedule/create", "일정을 등록하지 못했습니다.", scheduleJson("POST", fields),
    ),
    onSuccess: async () => {
      await refreshScheduleQueries(queryClient, id);
      setDraft(null);
      toast({ title: "일정 등록 성공" });
    },
    onError: (error) => toast({ title: "일정 등록 실패", description: error.message, variant: "destructive" }),
  });

  const openDraft = (selection?: SlotInfo) => {
    const wholeDay = selection && +selection.start === +startOfDay(selection.start) &&
      +selection.end === +startOfDay(selection.end);
    const timed = view === "week" && selection && !wholeDay;
    const start = timed ? selection.start : setHours(startOfDay(selection?.start ?? date), 9);
    const end = timed && selection.end > start ? selection.end : addHours(start, 1);
    setSelectedEvent(null);
    if (linkedEvent) router.replace(pathname, { scroll: false });
    setDraft({ start: format(start, "yyyy-MM-dd'T'HH:mm:00"), end: format(end, "yyyy-MM-dd'T'HH:mm:00") });
  };

  return (
    <section className="min-w-0 w-full bg-white">
      <CalendarsHeader view={view} date={date} setDate={setDate} setView={setView} onAdd={() => openDraft()} />
      {events.isError && (
        <div className="flex items-center gap-3 px-4 py-2">
          <p role="alert">일정을 불러오지 못했습니다.</p>
          <button type="button" className="underline" onClick={() => void events.refetch()}>다시 시도</button>
        </div>
      )}
      {events.isPending && <p role="status" className="px-4 py-2">일정을 불러오는 중입니다.</p>}
      <Calendar<CustomEvent>
        localizer={localizer}
        culture="ko"
        events={events.data ?? []}
        views={["week", "month"]}
        view={view}
        onView={(next) => { if (next === "week" || next === "month") setView(next); }}
        date={date}
        onNavigate={setDate}
        getNow={scheduleNow}
        selectable
        onSelectSlot={openDraft}
        onSelectEvent={(event) => {
          setDraft(null);
          setSelectedEvent(event.id);
        }}
        toolbar={false}
        step={30}
        timeslots={2}
        style={{ height: "calc(100dvh - 145px)", minHeight: 280 }}
        formats={{ timeGutterFormat: "HH:mm", dayFormat: "d일 (eee)", eventTimeRangeFormat: ({ start, end }) => `${format(start, "HH:mm")} – ${format(end, "HH:mm")}` }}
        eventPropGetter={({ color }) => ({
          style: {
            backgroundColor: hexToRgba(color || "#64748B", 0.09),
            border: "none",
            borderLeft: `4px solid ${color || "#64748B"}`,
            color: color || "#334155",
            fontWeight: "bold",
          },
        })}
      />
      {draft && (
        <SchedulePanel title="일정 추가" onClose={() => setDraft(null)}>
          <ScheduleEditor
            key={`${draft.start}-${draft.end}`}
            initial={draft}
            onSave={({ startTime, endTime, topic, color, missions }) => create.mutate({
              startTime, endTime, topic, color, missions, teamId: id, address: "",
            })}
            saving={create.isPending}
            submitLabel="추가하기"
          />
        </SchedulePanel>
      )}
      {openEvent !== null && (
        <SideModalEvent
          key={openEvent}
          eventId={openEvent}
          teamId={id}
          readOnly={selectedEvent === null && linkedEvent !== null}
          onClose={() => {
            setSelectedEvent(null);
            if (linkedEvent) router.replace(pathname, { scroll: false });
          }}
        />
      )}
    </section>
  );
}
