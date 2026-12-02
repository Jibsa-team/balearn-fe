import type { GroupJoinDto } from "@/types/group/group";

type JoinGroupResult =
  | { ok: true; teamId: number }
  | { ok: false; message: string; retryable: boolean };

export async function readJoinGroupResponse(response: Response): Promise<JoinGroupResult> {
  const body: Partial<GroupJoinDto> | null = await response.json().catch(() => null);
  const teamId = body?.result?.teamId;

  if (response.ok && body?.responseCode === "SUCCESS" &&
      typeof teamId === "number" && Number.isSafeInteger(teamId) && teamId > 0) {
    return { ok: true, teamId };
  }
  if (body?.responseCode === "TU005" || body?.responseCode === "T001") {
    return { ok: false, retryable: false, message: "초대 코드가 잘못되었거나 만료됐습니다. 모임 관리자에게 새 코드를 요청해 주세요." };
  }
  if (body?.responseCode === "TU002") {
    return { ok: false, retryable: false, message: "이미 가입한 모임입니다. 모임 목록에서 열어 주세요." };
  }
  return { ok: false, retryable: true, message: "모임에 가입하지 못했습니다. 잠시 후 다시 시도해 주세요." };
}
