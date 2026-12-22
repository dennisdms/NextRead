"use client";

import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

/** A popup over the page. Render it to open it; Escape, the backdrop and Close call `onClose`. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Closing it before it leaves the page is what gives focus back to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // A form is opened to be typed in; anything else starts at Close.
    dialog?.querySelector<HTMLElement>('[name="title"]')?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        // A file picker inside the dialog fires its own cancel event, which bubbles.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      // The dialog's own box is the backdrop: everything visible is inside .dialog-body.
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="text-button" onClick={onClose}>
            Close
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
