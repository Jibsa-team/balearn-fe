export const groupSectionTitles = {
  dashboard: "대시보드",
  calendars: "일정",
  chat: "채팅",
  files: "자료",
  setting: "설정",
  achieve: "성취",
} as const;

export function isStandaloneGroupRoute(pathname: string): boolean {
  return pathname === "/setting/group-create" || pathname === "/setting/profile";
}

export function groupRouteDestination(
  pathname: string,
  groupIds: readonly number[],
  preferredGroupId: number,
): string | null {
  if (isStandaloneGroupRoute(pathname)) return null;

  const [, section, currentId, subpage] = pathname.split("/");
  if (!Object.hasOwn(groupSectionTitles, section)) return null;
  if (currentId && groupIds.some((id) => String(id) === currentId)) return null;

  if (section === "setting" && (subpage === "group-create" || subpage === "profile")) {
    return `/setting/${subpage}`;
  }

  const target = groupIds.includes(preferredGroupId) ? preferredGroupId : groupIds[0];
  if (target !== undefined) return `/${section}/${target}`;
  return currentId ? `/${section}` : null;
}
