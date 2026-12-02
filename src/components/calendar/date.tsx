import { format, parseISO } from "date-fns";
import { useId } from "react";

export default function CalendarDate({
  label,
  date,
  time,
  setDate,
  setTime,
}: {
  label: string;
  date: Date | undefined;
  time: string;
  setDate: (date: Date | undefined) => void;
  setTime: (time: string) => void;
}) {
  const id = useId();
  const fieldClass = "min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-2 text-sm";

  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 text-sm font-medium">{label}</span>
      <label htmlFor={id + "-date"} className="sr-only">{label} 날짜</label>
      <input
        id={id + "-date"}
        className={fieldClass}
        type="date"
        value={date ? format(date, "yyyy-MM-dd") : ""}
        onChange={(event) => setDate(event.target.value ? parseISO(event.target.value) : undefined)}
        required
      />
      <label htmlFor={id + "-time"} className="sr-only">{label} 시간</label>
      <input
        id={id + "-time"}
        className={fieldClass}
        type="time"
        value={time}
        onChange={(event) => setTime(event.target.value)}
        required
      />
    </div>
  );
}
