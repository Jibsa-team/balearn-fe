import { format } from "date-fns";
import { useEffect, useState } from "react";
import { millisecondsUntilScheduleDay, scheduleNow } from "@/utils/scheduleDate";

export function useScheduleDay() {
  const [day, setDay] = useState(() => format(scheduleNow(), "yyyy-MM-dd"));

  useEffect(() => {
    const refresh = () => setDay(format(scheduleNow(), "yyyy-MM-dd"));
    const timer = window.setTimeout(refresh, millisecondsUntilScheduleDay() + 100);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [day]);

  return day;
}
