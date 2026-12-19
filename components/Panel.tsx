"use client";
import { useEffect, useRef } from "react";

// A full-height side panel (or centred dialog) with Escape-to-close and focus handling.
export function Panel({
  title,
  onClose,
  children,
  wide = false,
  centered = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  centered?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex" role="presentation">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={
          centered
            ? "relative m-auto flex max-h-[90vh] w-[min(1000px,94vw)] flex-col rounded-lg bg-paper shadow-xl outline-none"
            : `relative ml-auto flex h-full w-full flex-col bg-paper shadow-xl outline-none ${wide ? "max-w-[1200px]" : "max-w-xl"}`
        }
      >
        <div className="flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-3">
          <h2 className="truncate font-semibold">{title}</h2>
          <button type="button" className="btn btn-quiet" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
