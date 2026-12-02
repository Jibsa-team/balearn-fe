import type { ChatDto } from "@/types/chat/chat";

export function chatMessageKey(message: ChatDto): string {
  // Old servers and newly indexed legacy rows can represent the same message with different IDs.
  if (message.id === "0" || message.id.startsWith("legacy-")) {
    return JSON.stringify([message.teamId, message.sender.id, message.createdAt, message.type, message.message]);
  }
  return message.id;
}
