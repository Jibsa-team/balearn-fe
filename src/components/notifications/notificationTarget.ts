import type { InboxNotification } from "@/app/lib/notificationApi";

export function notificationTarget({ kind, teamId, targetId }: InboxNotification): string {
  switch (kind) {
    case "NOTICE":
      return `/setting/${teamId}/notify${targetId ? `?notice=${targetId}` : ""}`;
    case "SCHEDULE_CHANGED":
    case "SCHEDULE_REMINDER":
      return `/calendars/${teamId}${targetId ? `?schedule=${targetId}` : ""}`;
    case "SCHEDULE_CANCELED":
      return `/calendars/${teamId}`;
    case "DAILY_MISSIONS":
      return `/achieve/${teamId}`;
    case "CHAT":
      return `/chat/${teamId}`;
  }
}
