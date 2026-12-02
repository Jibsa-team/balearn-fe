import { queryOptions } from "@tanstack/react-query";
import type { GroupListDto } from "@/types/group/group";
import { fetchWithAuth } from "./fetchWithAuth";

export const groupListQuery = queryOptions({
  queryKey: ["groupList"],
  queryFn: async ({ signal }): Promise<GroupListDto["result"]> => {
    const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/api/team/list`, { signal });
    if (!response.ok) throw new Error("Unable to fetch groups");

    const data: GroupListDto = await response.json();
    if (!Array.isArray(data.result)) throw new Error("Invalid group list");
    return data.result;
  },
  refetchOnWindowFocus: true,
  staleTime: 30_000,
});
