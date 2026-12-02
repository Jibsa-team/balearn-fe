import useGroupStore from "@/store/useGroupStore";
import { readJoinGroupResponse } from "@/components/modal/joinGroupResponse";
import { fetchWithAuth } from "./fetchWithAuth";

export async function joinGroup(inviteCode: string, redirectOnSessionExpired = true) {
  const response = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_API_URL}/api/team/join`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode }),
    },
    { redirectOnSessionExpired },
  );
  return readJoinGroupResponse(response);
}

export function openJoinedGroup(teamId: number, replace = false) {
  useGroupStore.getState().setGroupId(teamId);
  const dashboard = new URL(`/dashboard/${teamId}`, window.location.origin);
  // Load the dashboard with the memberships returned after joining.
  if (replace) window.location.replace(dashboard);
  else window.location.assign(dashboard);
}
