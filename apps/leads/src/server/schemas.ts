import { z } from "zod";

export const COLORS = ["slate", "blue", "sky", "violet", "amber", "orange", "green", "emerald", "red", "rose", "zinc"] as const;

export const ListBody = z.object({ name: z.string().trim().min(1).max(80), description: z.string().max(500).optional(), color: z.enum(COLORS).optional() });

export const StatusBody = z.object({
  label: z.string().trim().min(1).max(60),
  color: z.enum(COLORS),
  kind: z.enum(["open", "won", "lost", "blocked"]),
});

export const InteractionBody = z.object({
  type: z.enum(["call", "email", "instagram", "facebook", "linkedin", "sms", "meeting", "proposal", "reply", "note", "other"]),
  direction: z.enum(["outbound", "inbound"]).nullable().optional(),
  occurredAt: z.string().datetime({ offset: true }).optional(),
  summary: z.string().trim().min(1).max(300),
  outcome: z.enum(["no_answer", "reached", "voicemail", "interested", "not_interested", "callback", "meeting_booked", "replied", "sent", "other"]).nullable().optional(),
  note: z.string().max(10000).optional(),
  nextAction: z.string().max(300).nullable().optional(),
  nextActionAt: z.string().datetime({ offset: true }).nullable().optional(),
  aiMessageId: z.string().uuid().nullable().optional(),
  statusId: z.string().uuid().nullable().optional(),
  createFollowUp: z.boolean().optional(),
});
