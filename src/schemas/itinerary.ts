import { z } from "zod";

// ─── Atomic schemas ────────────────────────────────────────────────────────────

export const StopSchema = z.object({
  id: z.string(),
  time: z.string(), // "09:00 AM"
  title: z.string(),
  description: z.string(),
  category: z.enum(["food", "sight", "activity", "transport", "rest"]),
  estimatedCost: z.number(),
  durationMinutes: z.number(),
});

export const DaySchema = z.object({
  day: z.number(),
  title: z.string(), // "Day 1 — Arrival & Old Goa"
  summary: z.string(),
  stops: z.array(StopSchema),
});

export const PackingItemSchema = z.object({
  id: z.string(),
  item: z.string(),
  checked: z.boolean().default(false),
});

// ─── Block union (stretch goal: typed blocks) ──────────────────────────────────

export const DayBlockSchema = z.object({
  type: z.literal("day"),
  data: DaySchema,
});

export const ChartBlockSchema = z.object({
  type: z.literal("chart"),
  data: z.object({
    title: z.string(),
    description: z.string().optional(),
  }),
});

export const ChecklistBlockSchema = z.object({
  type: z.literal("checklist"),
  data: z.object({
    title: z.string(),
    items: z.array(PackingItemSchema),
  }),
});

export const BlockSchema = z.discriminatedUnion("type", [
  DayBlockSchema,
  ChartBlockSchema,
  ChecklistBlockSchema,
]);

// ─── Top-level itinerary ───────────────────────────────────────────────────────

export const ItinerarySchema = z.object({
  destination: z.string(),
  tripTitle: z.string(),
  totalDays: z.number(),
  budgetEstimate: z.number(),
  days: z.array(DaySchema),
  packingList: z.array(PackingItemSchema),
});

// ─── Error response from API ───────────────────────────────────────────────────

export const ApiErrorSchema = z.object({
  error: z.enum(["INVALID_SHAPE", "TIMEOUT", "NETWORK", "MODEL_ERROR"]),
  message: z.string().optional(),
});

export const ApiResponseSchema = z.union([
  z.object({ success: z.literal(true), data: ItinerarySchema }),
  z.object({ success: z.literal(false), error: z.string(), message: z.string().optional() }),
]);

// ─── TypeScript types ──────────────────────────────────────────────────────────

export type Stop = z.infer<typeof StopSchema>;
export type Day = z.infer<typeof DaySchema>;
export type PackingItem = z.infer<typeof PackingItemSchema>;
export type Itinerary = z.infer<typeof ItinerarySchema>;
export type Block = z.infer<typeof BlockSchema>;
export type ApiResponse = z.infer<typeof ApiResponseSchema>;

// ─── Category metadata ─────────────────────────────────────────────────────────

export const CATEGORY_META: Record<
  Stop["category"],
  { label: string; color: string; icon: string }
> = {
  food: { label: "Food & Drink", color: "#E5633F", icon: "🍜" },
  sight: { label: "Sightseeing", color: "#14213D", icon: "🏛️" },
  activity: { label: "Activity", color: "#4A7C59", icon: "🎯" },
  transport: { label: "Transport", color: "#8B7355", icon: "🚌" },
  rest: { label: "Rest & Hotel", color: "#9B7FA8", icon: "🛏️" },
};
