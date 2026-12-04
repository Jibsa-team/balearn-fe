"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { groupListQuery } from "@/app/lib/groupListQuery";
import { getNotificationPreferences, saveNotificationPreferences, type NotificationPreferences } from "@/app/lib/notificationApi";

export function NotificationSettings({ currentTeam }: { currentTeam: number }) {
  const [selectedTeam, setSelectedTeam] = useState<number>();
  const groups = useQuery(groupListQuery);
  const teams = groups.data ?? [];
  const candidate = selectedTeam ?? currentTeam;
  const teamId = teams.find(({ id }) => id === candidate)?.id ?? teams[0]?.id;

  if (groups.isError && !groups.data) {
    return <button type="button" className="text-sm underline" onClick={() => void groups.refetch()}>모임 다시 불러오기</button>;
  }
  if (!teamId) {
    return <p className="text-sm text-slate-600">{groups.isPending ? "모임을 불러오는 중입니다." : "가입한 모임이 없습니다."}</p>;
  }

  return (
    <div className="space-y-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        모임
        <select className="rounded-md border p-2" value={teamId} onChange={(event) => setSelectedTeam(Number(event.target.value))}>
          {teams.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
      </label>
      <TeamPreferences key={teamId} teamId={teamId} />
    </div>
  );
}

function TeamPreferences({ teamId }: { teamId: number }) {
  const queryClient = useQueryClient();
  const key = ["notificationPreferences", teamId];
  const settings = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getNotificationPreferences(teamId, signal),
  });
  const save = useMutation({
    mutationFn: (prefs: NotificationPreferences) => saveNotificationPreferences(teamId, prefs),
    onSuccess: (prefs) => queryClient.setQueryData(key, prefs),
  });
  if (settings.isPending) return <p role="status" className="text-sm">알림 설정을 불러오는 중입니다.</p>;
  if (!settings.data) {
    return (
      <div className="space-y-2 text-sm">
        <p role="alert">알림 설정을 불러오지 못했습니다.</p>
        <button type="button" className="underline" onClick={() => void settings.refetch()}>다시 시도</button>
      </div>
    );
  }
  const prefs = settings.data;
  const displayed = save.isPending ? save.variables ?? prefs : prefs;

  return (
    <fieldset disabled={save.isPending} className="space-y-3 text-sm">
      <label className="flex flex-col gap-1">
        일정 시작 전 알림
        <select className="rounded-md border p-2" value={displayed.scheduleLeadMinutes}
          onChange={(event) => save.mutate({ ...prefs, scheduleLeadMinutes: Number(event.target.value) })}>
          <option value={0}>끄기</option>
          <option value={10}>10분 전</option>
          <option value={30}>30분 전</option>
          <option value={60}>1시간 전</option>
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={displayed.missionEnabled}
          onChange={(event) => save.mutate({ ...prefs, missionEnabled: event.target.checked })} />
        오늘의 미완료 미션 (한국 시간 19:00)
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={displayed.chatEnabled}
          onChange={(event) => save.mutate({ ...prefs, chatEnabled: event.target.checked })} />
        새 채팅
      </label>
      {save.isPending && <p role="status">저장 중…</p>}
      {save.isError && <p role="alert" className="text-red-700">알림 설정을 저장하지 못했습니다. 다시 선택해 주세요.</p>}
    </fieldset>
  );
}
