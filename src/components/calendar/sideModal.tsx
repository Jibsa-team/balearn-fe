import type { ReactNode } from "react";
import { IoMdClose } from "react-icons/io";

export default function SchedulePanel({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="fixed bottom-0 right-0 top-[70px] z-[var(--layer-page-panel)] w-[92%] max-w-md overflow-y-auto bg-white p-4 shadow-xl"
    >
      <header className="mb-5 flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="일정 창 닫기" className="p-1">
          <IoMdClose aria-hidden="true" size={22} />
        </button>
      </header>
      {children}
    </section>
  );
}
