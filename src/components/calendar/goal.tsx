"use client";

import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import { Goal } from "@/types/dashboard/dashboard";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useId, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";

async function fetchGoals(id: string) {
  const response = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_API_URL}/api/team/${id}/goal`
  );

  const result = await response.json();
  const goal: Goal[] = result.result;
  if (!response.ok) {
    throw new Error("Failed to fetch goals");
  }
  return goal;
}

function CalendarGoal({
  setSelectedGoal,
  selectedGoal,
}: {
  setSelectedGoal: React.Dispatch<React.SetStateAction<Goal | undefined>>;
  selectedGoal: Goal | undefined;
}) {
  const [goalOpen, setGoalOpen] = useState<boolean>(false);
  const listId = useId();
  const { id } = useParams();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["teamGoals", id],
    queryFn: () => fetchGoals(id as string),
  });

  const handleSelectGoal = (goal: Goal) => {
    setSelectedGoal(goal);
    setGoalOpen(false);
  };

  return (
    <div>
      <div className="w-[100%]">
        <div className="mb-[30px]">
          <span>목표 선택</span>
          <div className="relative w-[100%] mt-2">
            <button
              type="button"
              aria-label="목표 선택"
              aria-expanded={goalOpen}
              className="w-full border border-gray-300 p-2.5 rounded-md flex justify-between items-center"
              onClick={() => setGoalOpen((prev) => !prev)}
              aria-controls={goalOpen ? listId : undefined}
            >
              <div className="w-full flex items-center justify-between text-[0.9rem]">
                <span>{selectedGoal ? selectedGoal.detail : "선택하세요"}</span>
              </div>
              <div
                className="w-[20px] h-[20px] rounded-full mr-[10px]"
                style={{ backgroundColor: selectedGoal?.color }}
              ></div>
              <MdKeyboardArrowDown className="text-gray-400" />
            </button>

            {goalOpen && (
              <div id={listId} className="absolute top-full left-0 w-full bg-white border border-gray-300 mt-1 rounded-md shadow-lg z-10">
                {isPending && <p className="p-2 text-sm">목표를 불러오는 중입니다.</p>}
                {isError && (
                  <button type="button" className="p-2 text-sm underline" onClick={() => void refetch()}>목표 다시 불러오기</button>
                )}
                {data?.length === 0 && <p className="p-2 text-sm">모임에 등록된 목표가 없습니다.</p>}
                {data &&
                  data.map((goal) => (
                    <button
                      key={goal.id}
                      type="button"
                      className="w-full p-2.5 hover:bg-slate-50 text-sm"
                      onClick={() => handleSelectGoal(goal)}
                    >
                      <div className="flex items-center justify-between">
                        <span>{goal.detail}</span>
                        <div
                          className="w-[20px] h-[20px] rounded-full"
                          style={{ backgroundColor: goal.color }}
                        ></div>
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CalendarGoal;
