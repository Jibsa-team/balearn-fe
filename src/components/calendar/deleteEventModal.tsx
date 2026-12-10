import { useEffect, useId, useRef } from "react";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: () => void;
  title?: string;
  description?: string;
  isDeleting: boolean;
}

export default function DeleteEventModal({
  isOpen,
  onClose,
  onConfirmDelete,
  title = "일정 삭제",
  description = "정말로 이 일정을 삭제하시겠습니까?",
  isDeleting,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isDeleting) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onClose();
      }}
      className="m-auto w-[90%] max-w-[400px] rounded-lg bg-white p-0 shadow-xl backdrop:bg-black/50">
      <div className="p-6">
        <h2 id={titleId} className="mb-4 text-xl font-semibold">{title}</h2>
        <p id={descriptionId} className="mb-6 text-gray-600">{description}</p>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={isDeleting}
            className="rounded-md bg-gray-200 px-4 py-2 transition hover:bg-gray-300 disabled:opacity-60">
            취소
          </button>
          <button type="button" onClick={onConfirmDelete} disabled={isDeleting}
            className="rounded-md bg-red-500 px-4 py-2 text-white transition hover:bg-red-600 disabled:opacity-60">
            {isDeleting ? "삭제 중..." : "삭제"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
