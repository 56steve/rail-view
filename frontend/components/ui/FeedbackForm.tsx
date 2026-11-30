"use client";

import { Star } from "lucide-react";
import { type FormEvent, useState } from "react";
import { sendFeedback } from "@/lib/api";
import { useRailView } from "@/lib/store";
import { Card } from "./primitives";

const MAX_MESSAGE = 2000;
const MAX_CONTACT = 120;
const RATINGS = [1, 2, 3, 4, 5] as const;

export function FeedbackForm() {
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);

  const canSend = message.trim().length > 0 && !sending;

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!canSend) return;
    setSending(true);
    try {
      await sendFeedback({
        message: message.trim(),
        rating,
        contact: contact.trim() || null,
      });
      setMessage("");
      setRating(null);
      setContact("");
      useRailView.getState().pushToast({
        title: "Thanks for the feedback",
        body: "Your message was sent.",
        tone: "success",
      });
    } catch {
      useRailView.getState().pushToast({
        title: "Couldn't send feedback",
        body: "Please try again in a moment.",
        tone: "warning",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <Card className="px-5 py-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-fg-muted">What&apos;s on your mind?</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={MAX_MESSAGE}
            rows={4}
            required
            placeholder="A bug, an idea, something you love…"
            className="resize-none rounded-xl bg-ink-700 px-3.5 py-3 text-[14px] text-fg placeholder:text-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          />
        </label>

        <div className="flex items-center justify-between gap-4">
          <span className="text-[13px] text-fg-muted">Rate RailView (optional)</span>
          <div role="radiogroup" aria-label="Rating" className="flex gap-0.5">
            {RATINGS.map((value) => {
              const filled = rating !== null && value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} out of 5`}
                  onClick={() => setRating(rating === value ? null : value)}
                  className="rounded-md p-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                >
                  <Star
                    className={`h-[22px] w-[22px] ${filled ? "text-primary" : "text-fg-subtle"}`}
                    fill={filled ? "currentColor" : "none"}
                    strokeWidth={1.8}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-fg-muted">Email or phone, if you want a reply (optional)</span>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={MAX_CONTACT}
            autoComplete="off"
            className="rounded-xl bg-ink-700 px-3.5 py-2.5 text-[14px] text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          />
        </label>

        <button
          type="submit"
          disabled={!canSend}
          className="rounded-full bg-primary px-4 py-2.5 text-[14px] font-medium text-white transition disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          {sending ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </Card>
  );
}
