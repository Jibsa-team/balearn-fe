"use client";

import { useEffect, useId, useRef } from "react";
import { IoMdClose } from "react-icons/io";
import { InputOTPControlled } from "./joinGroupModal.input";

interface JoinGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function JoinGroupModal({ isOpen, onClose }: JoinGroupModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[92vw] max-w-sm rounded-xl bg-white p-6 shadow-2xl backdrop:bg-black/40"
    >
      {isOpen && (
        <>
          <header className="mb-5 flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-base font-semibold sm:text-lg">모임 초대 코드 입력</h2>
            <button type="button" aria-label="닫기" onClick={onClose}>
              <IoMdClose className="text-2xl" aria-hidden="true" />
            </button>
          </header>
          <InputOTPControlled onClose={onClose} />
        </>
      )}
    </dialog>
  );
}
