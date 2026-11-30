const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "RailView <onboarding@resend.dev>";
const MAX_MESSAGE = 2000;
const MAX_CONTACT = 120;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ParsedFeedback {
  message: string;
  rating: number | null;
  contact: string | null;
}

function parseFeedback(body: unknown): ParsedFeedback | null {
  if (typeof body !== "object" || body === null) return null;
  const { message, rating, contact } = body as Record<string, unknown>;

  if (typeof message !== "string") return null;
  const trimmedMessage = message.trim();
  if (trimmedMessage.length === 0 || trimmedMessage.length > MAX_MESSAGE) return null;

  let parsedRating: number | null = null;
  if (rating !== null && rating !== undefined) {
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) return null;
    parsedRating = rating;
  }

  let parsedContact: string | null = null;
  if (contact !== null && contact !== undefined) {
    if (typeof contact !== "string") return null;
    const trimmedContact = contact.trim();
    if (trimmedContact.length > MAX_CONTACT) return null;
    parsedContact = trimmedContact || null;
  }

  return { message: trimmedMessage, rating: parsedRating, contact: parsedContact };
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.FEEDBACK_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("Feedback email is not configured: set RESEND_API_KEY and FEEDBACK_TO_EMAIL");
    return Response.json({ error: "Feedback is not available right now" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const feedback = parseFeedback(body);
  if (!feedback) return Response.json({ error: "Invalid feedback" }, { status: 422 });

  const ratingText = feedback.rating === null ? "no rating" : `${feedback.rating}/5`;
  const text = [
    `Rating: ${ratingText}`,
    `Contact: ${feedback.contact ?? "not given"}`,
    "",
    feedback.message,
  ].join("\n");

  const payload: Record<string, unknown> = {
    from: process.env.FEEDBACK_FROM_EMAIL ?? DEFAULT_FROM,
    to: [to],
    subject: `RailView feedback (${ratingText})`,
    text,
  };
  if (feedback.contact && EMAIL_PATTERN.test(feedback.contact)) {
    payload.reply_to = feedback.contact;
  }

  let response: Response;
  try {
    response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    console.error("Could not reach Resend", error);
    return Response.json({ error: "Feedback could not be sent right now" }, { status: 502 });
  }

  if (!response.ok) {
    console.error("Resend rejected the feedback email", response.status, await response.text());
    return Response.json({ error: "Feedback could not be sent right now" }, { status: 502 });
  }

  return Response.json({ ok: true }, { status: 201 });
}
