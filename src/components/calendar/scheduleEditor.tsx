import { format } from "date-fns";
import { useState } from "react";
import type { Mission, UpdateEventDto } from "@/types/calendar/event";
import type { Goal } from "@/types/dashboard/dashboard";
import { scheduleDateTime } from "@/utils/scheduleDate";
import CalendarDate from "./date";
import CalendarGoal from "./goal";
import CalendarMission from "./mission";

type ScheduleFields = Omit<UpdateEventDto, "id" | "teamId" | "address">;

export interface ScheduleDraft {
  start: Date;
  end: Date;
  originalStart?: string;
  originalEnd?: string;
  goal?: Goal;
  missions?: Mission[];
}

export default function ScheduleEditor({
  initial,
  onSave,
  saving,
  disabled,
  submitLabel,
}: {
  initial: ScheduleDraft;
  onSave: (fields: ScheduleFields) => void;
  saving: boolean;
  disabled?: boolean;
  submitLabel: string;
}) {
  const [goal, setGoal] = useState(initial.goal);
  const [startDate, setStartDate] = useState<Date | undefined>(initial.start);
  const [endDate, setEndDate] = useState<Date | undefined>(initial.end);
  const [startTime, setStartTime] = useState(() => format(initial.start, "HH:mm"));
  const [endTime, setEndTime] = useState(() => format(initial.end, "HH:mm"));
  const [missions, setMissions] = useState(initial.missions ?? []);
  const [deleteMissions, setDeleteMissions] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goal) {
      setError("일정의 목표를 선택해 주세요.");
      return;
    }

    if (!startDate || !endDate || !startTime || !endTime) return;
    const startTimeValue = scheduleDateTime(startDate, startTime, initial.originalStart);
    const endTimeValue = scheduleDateTime(endDate, endTime, initial.originalEnd);
    if (new Date(startTimeValue) >= new Date(endTimeValue)) {
      setError("종료 시간은 시작 시간보다 늦어야 합니다.");
      return;
    }
    const normalized = missions.map(({ id, detail }) => ({ id, detail: detail.trim() }));
    if (normalized.some(({ detail }) => !detail)) {
      setError("미션 내용을 입력하거나 빈 항목을 삭제해 주세요.");
      return;
    }

    setError(null);
    onSave({
      topic: goal.detail,
      color: goal.color,
      startTime: startTimeValue,
      endTime: endTimeValue,
      missions: normalized,
      deleteMissions,
    });
  };

  return (
    <form onSubmit={submit}>
      <fieldset disabled={disabled || saving} className="min-w-0 space-y-4">
        <CalendarGoal setSelectedGoal={setGoal} selectedGoal={goal} />
        <CalendarMission setMissions={setMissions} missions={missions} setDeleteMissions={setDeleteMissions} />
        <div className="space-y-2">
          <p className="text-sm font-medium">날짜와 시간 (한국 시간)</p>
          <CalendarDate label="시작" date={startDate} time={startTime} setDate={setStartDate} setTime={setStartTime} />
          <CalendarDate label="종료" date={endDate} time={endTime} setDate={setEndDate} setTime={setEndTime} />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" className="w-full rounded-lg bg-logoColor py-2 font-medium disabled:opacity-60">
          {saving ? "저장 중…" : submitLabel}
        </button>
      </fieldset>
    </form>
  );
}
