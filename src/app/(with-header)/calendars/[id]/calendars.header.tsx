import { addDays, addMonths, addWeeks, format, startOfISOWeek } from "date-fns";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";

type ScheduleView = "week" | "month";

export default function CalendarsHeader({ view, date, setDate, setView, onAdd }: {
  view: ScheduleView;
  date: Date;
  setDate: (date: Date) => void;
  setView: (view: ScheduleView) => void;
  onAdd: () => void;
}) {
  const move = (direction: number) => setDate(view === "week" ? addWeeks(date, direction) : addMonths(date, direction));
  const monday = startOfISOWeek(date);
  const title = view === "week"
    ? `${format(monday, "yyyy.MM.dd")} – ${format(addDays(monday, 6), "yyyy.MM.dd")}`
    : format(date, "yyyy.MM");
  const buttonClass = "rounded-lg border px-2.5 py-1.5 text-sm";

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 p-2.5">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="이전 기간" className={buttonClass} onClick={() => move(-1)}>
          <IoIosArrowBack aria-hidden="true" />
        </button>
        <h1 className="text-sm font-semibold sm:text-base">{title}</h1>
        <button type="button" aria-label="다음 기간" className={buttonClass} onClick={() => move(1)}>
          <IoIosArrowForward aria-hidden="true" />
        </button>
      </div>
      <div className="flex gap-1.5">
        <button type="button" className={buttonClass} aria-pressed={view === "week"} onClick={() => setView("week")}>주간</button>
        <button type="button" className={buttonClass} aria-pressed={view === "month"} onClick={() => setView("month")}>월간</button>
        <button type="button" className="rounded-lg bg-logoColor px-2.5 py-1.5 text-sm font-medium" onClick={onAdd}>일정 추가</button>
      </div>
    </header>
  );
}
