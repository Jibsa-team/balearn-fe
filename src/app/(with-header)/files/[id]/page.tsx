"use client";

import { useRef, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { SlCloudUpload } from "react-icons/sl";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { fetchWithAuth } from "@/app/lib/fetchWithAuth";
import MyFiles from "./myFiles";
import RecentFile from "./recentFIle";

type FileEntry = { id: number; name: string };
type UploadableFile = FileEntry & { state: "waiting" | "failed"; file: File; reason?: string };
type UploadResult = UploadableFile | (FileEntry & { state: "uploaded" | "skipped"; reason?: string });

const fileTypes = {
  "application/pdf": [".pdf"],
  "text/plain": [".txt"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/gif": [".gif"],
};

const labels: Record<UploadResult["state"], string> = {
  waiting: "처리 중",
  uploaded: "성공",
  failed: "실패",
  skipped: "제외",
};

async function uploadFile(teamId: string, file: File) {
  const form = new FormData();
  form.append("data", new Blob([JSON.stringify({ name: file.name })], { type: "application/json" }));
  form.append("file", file);

  const response = await fetchWithAuth(
    `${process.env.NEXT_PUBLIC_API_URL}/api/file/team/${teamId}`,
    { method: "POST", body: form },
  );
  const data = await response.json().catch(() => null);
  if (response.ok && data?.responseCode === "SUCCESS") return;
  if (response.status === 413) throw new Error("파일이 너무 큽니다.");
  if (response.status === 403) throw new Error("파일을 올릴 권한이 없습니다.");
  throw new Error("업로드 결과를 확인하지 못했습니다.");
}

function rejectedFile({ file, errors }: FileRejection, id: number): UploadResult {
  return {
    id,
    name: file.name,
    state: "skipped",
    reason: errors.some(({ code }) => code === "file-invalid-type")
      ? "지원하지 않는 형식입니다."
      : "업로드할 수 없는 파일입니다.",
  };
}

function UploadPanel({ teamId }: { teamId: string }) {
  const [results, setResults] = useState<UploadResult[]>([]);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const queryClient = useQueryClient();

  const send = async (files: UploadableFile[]) => {
    if (running.current || files.length === 0) return;
    running.current = true;
    setBusy(true);
    let changed = false;
    try {
      // Limit one upload from this batch at a time on the shared app nodes.
      for (const item of files) {
        let result: UploadResult;
        try {
          await uploadFile(teamId, item.file);
          result = { id: item.id, name: item.name, state: "uploaded" };
          changed = true;
        } catch (error) {
          result = {
            ...item,
            state: "failed",
            reason: error instanceof TypeError
              ? "연결을 확인한 뒤 다시 시도해 주세요."
              : error instanceof Error ? error.message : "업로드 결과를 확인하지 못했습니다.",
          };
        }
        setResults((previous) => previous.map((entry) => entry.id === item.id ? result : entry));
      }
      if (changed) await queryClient.invalidateQueries({ queryKey: ["files", teamId] });
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const onDrop = (accepted: File[], rejected: FileRejection[]) => {
    if (running.current) return;
    const pending: UploadableFile[] = accepted.map((file, id) => ({
      id, file, name: file.name, state: "waiting",
    }));
    setResults([...pending, ...rejected.map((item, index) => rejectedFile(item, pending.length + index))]);
    void send(pending);
  };

  const failed = results.filter((item): item is UploadableFile => item.state === "failed");
  const retry = () => {
    setResults((previous) => previous.map((item) => item.state === "failed"
      ? { ...item, reason: undefined, state: "waiting" }
      : item));
    void send(failed);
  };
  const { getRootProps, getInputProps } = useDropzone({ onDrop, accept: fileTypes, disabled: busy });

  return (
    <section className="mb-8">
      <h2 className="mb-2 font-semibold">업로드</h2>
      <div
        {...getRootProps({ role: "button", "aria-label": "자료 업로드", "aria-disabled": busy })}
        className="cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 bg-white p-5 text-center"
      >
        <input {...getInputProps()} />
        <SlCloudUpload className="mx-auto mb-2 text-4xl text-sky-500" aria-hidden="true" />
        <p className="text-sm text-slate-600">{busy ? "파일을 업로드하고 있습니다." : "파일을 선택하거나 여기에 끌어다 놓으세요."}</p>
      </div>
      {results.length > 0 && (
        <section aria-label="파일 업로드 결과" className="mt-3 space-y-3">
          <p role="status" className="text-sm text-slate-700">
            성공 {results.filter(({ state }) => state === "uploaded").length}개, 실패 {failed.length}개, 제외 {results.filter(({ state }) => state === "skipped").length}개
          </p>
          <ul className="max-h-52 divide-y overflow-y-auto rounded border text-sm">
            {results.map(({ id, name, state, reason }) => (
              <li key={id} className="px-3 py-2">
                <div className="flex justify-between gap-3">
                  <span className="min-w-0 break-all">{name}</span>
                  <span className={state === "failed" || state === "skipped" ? "shrink-0 text-red-700" : "shrink-0"}>{labels[state]}</span>
                </div>
                {reason && <p className="mt-1 text-xs text-slate-600">{reason}</p>}
              </li>
            ))}
          </ul>
          {failed.length > 0 && (
            <button type="button" onClick={retry} disabled={busy} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-60">
              실패 파일 다시 시도
            </button>
          )}
        </section>
      )}
    </section>
  );
}

export default function FileUploadPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="flex w-full flex-col p-2.5 md:p-[30px]">
      <RecentFile />
      <UploadPanel key={id} teamId={id} />
      <h2 className="mb-2 font-semibold">모든 파일</h2>
      <div className="flex-1 overflow-y-auto">
        <MyFiles />
      </div>
    </div>
  );
}
