"use client";

import { MessageSquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { FeedbackForm } from "./FeedbackForm";

/** Top-right icon that opens the feedback form in a dialog. */
export function FeedbackLauncher() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Send feedback"
        onClick={() => setOpen(true)}
        className="glass pointer-events-auto absolute right-3 top-[max(env(safe-area-inset-top),0.75rem)] z-20 flex h-11 w-11 items-center justify-center rounded-full text-fg shadow-float transition hover:bg-ink-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>

      {open && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-end justify-center bg-black/55 md:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Send feedback"
            onClick={(e) => e.stopPropagation()}
            className="animate-rise pb-safe max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border hairline bg-ink-850 md:max-w-md md:rounded-3xl"
          >
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <div>
                <p className="text-[16px] font-semibold text-fg">Send feedback</p>
                <p className="text-[12.5px] text-fg-muted">Tell us what to fix or add</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-fg-subtle hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-5 pb-5 pt-2">
              <FeedbackForm onSent={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
