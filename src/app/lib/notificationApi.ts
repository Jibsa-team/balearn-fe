import { fetchWithAuth } from "./fetchWithAuth";

export type NotificationKind =
  | "NOTICE" | "SCHEDULE_CHANGED" | "SCHEDULE_CANCELED"
  | "SCHEDULE_REMINDER" | "DAILY_MISSIONS" | "CHAT";

export interface InboxNotification {
  id: number;
  teamId: number;
  teamName: string;
  kind: NotificationKind;
  targetId?: number | null;
  summary: string;
  occurredAt: string;
  readAt?: string | null;
}

export interface NotificationPage {
  items: InboxNotification[];
  hasNext: boolean;
}

export interface NotificationPreferences {
  scheduleLeadMinutes: number;
  missionEnabled: boolean;
  chatEnabled: boolean;
}

export const notificationKey = ["notifications"] as const;

async function request<T>(path = "", options?: RequestInit): Promise<T> {
  const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications${path}`, options);
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.responseCode !== "SUCCESS") {
    throw new Error("알림 요청을 처리하지 못했습니다.");
  }
  return body.result as T;
}

export const getUnreadNotificationCount = (signal?: AbortSignal) => request<{ count: number }>("/unread-count", { signal });
export const getNotifications = (page: number, unreadOnly: boolean, signal?: AbortSignal) =>
  request<NotificationPage>(`?page=${page}&unreadOnly=${unreadOnly}`, { signal });
export const markNotificationRead = (id: number) => request<void>(`/${id}/read`, { method: "PUT" });
export const markNotificationsRead = () => request<void>("/read-all", { method: "PUT" });
export const markChatNotificationRead = (teamId: string, messageId: string) =>
  request<void>(`/chat/${teamId}/read`, putJson({ messageId }));
export const getNotificationPreferences = (teamId: number, signal?: AbortSignal) =>
  request<NotificationPreferences>(`/preferences/${teamId}`, { signal });
export const saveNotificationPreferences = (teamId: number, prefs: NotificationPreferences) =>
  request<NotificationPreferences>(`/preferences/${teamId}`, putJson(prefs));

function putJson(body: unknown): RequestInit {
  return { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
