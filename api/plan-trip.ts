import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";

// ─── Zod Schemas (duplicated server-side for isolation) ────────────────────────

const StopSchema = z.object({
  id: z.string(),
  time: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum(["food", "sight", "activity", "transport", "rest"]),
  estimatedCost: z.number(),
  durationMinutes: z.number(),
});

const DaySchema = z.object({
  day: z.number(),
  title: z.string(),
  summary: z.string(),
  stops: z.array(StopSchema),
});

const PackingItemSchema = z.object({
  id: z.string(),
  item: z.string(),
  checked: z.boolean().default(false),
});

const ItinerarySchema = z.object({
  destination: z.string(),
  tripTitle: z.string(),
  totalDays: z.number(),
  budgetEstimate: z.number(),
  days: z.array(DaySchema),
  packingList: z.array(PackingItemSchema),
});

// ─── Gemini responseSchema for JSON mode ──────────────────────────────────────

const GEMINI_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    destination: { type: "string" },
    tripTitle: { type: "string" },
    totalDays: { type: "number" },
    budgetEstimate: { type: "number" },
    days: {
      type: "array",
      items: {
        type: "object",
        properties: {
          day: { type: "number" },
          title: { type: "string" },
          summary: { type: "string" },
          stops: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                time: { type: "string" },
                title: { type: "string" },
                description: { type: "string" },
                category: {
                  type: "string",
                  enum: ["food", "sight", "activity", "transport", "rest"],
                },
                estimatedCost: { type: "number" },
                durationMinutes: { type: "number" },
              },
              required: ["id", "time", "title", "description", "category", "estimatedCost", "durationMinutes"],
            },
          },
        },
        required: ["day", "title", "summary", "stops"],
      },
    },
    packingList: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          item: { type: "string" },
          checked: { type: "boolean" },
        },
        required: ["id", "item"],
      },
    },
  },
  required: ["destination", "tripTitle", "totalDays", "budgetEstimate", "days", "packingList"],
};

// ─── System prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt() {
  return `You are an expert travel planner. When given a trip description, you generate a detailed, realistic day-by-day itinerary.

CRITICAL: Return ONLY valid JSON. No markdown fences, no prose, no explanation — just the raw JSON object.

Each stop must have a unique string id (use format "day1-stop1", etc.).
Times must be in "HH:MM AM/PM" format (e.g. "09:00 AM").
Categories must be exactly one of: food, sight, activity, transport, rest.
All costs must be realistic numbers in the local currency (INR for India, EUR for Europe, USD for USA, etc.).
The packing list must have 10-15 relevant items for the destination and trip type.
Each day must have 4-7 stops.
Generate a title for the trip and each day that feels like an editorial travel magazine headline.`;
}

function buildUserPrompt(prompt: string, currentItinerary?: object, refinement?: string): string {
  if (refinement && currentItinerary) {
    return `Here is the current itinerary (JSON):
${JSON.stringify(currentItinerary, null, 2)}

User refinement request: "${refinement}"

Return the COMPLETE updated itinerary as JSON, incorporating the user's request. Preserve any parts not mentioned in the refinement. Original trip description: "${prompt}"`;
  }
  return `Trip description: "${prompt}"

Generate a complete day-by-day itinerary for this trip.`;
}

// ─── Gemini API call ──────────────────────────────────────────────────────────

async function callGemini(
  prompt: string,
  currentItinerary?: object,
  refinement?: string,
  signal?: AbortSignal
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const userPrompt = buildUserPrompt(prompt, currentItinerary, refinement);

  const body = {
    system_instruction: { parts: [{ text: buildSystemPrompt() }] },
    contents: [{ parts: [{ text: userPrompt }] }],
    generationConfig: {
      response_mime_type: "application/json",
      response_schema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.8,
      maxOutputTokens: 8192,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned empty response");
  return text;
}

// ─── Groq fallback ────────────────────────────────────────────────────────────

async function callGroq(
  prompt: string,
  currentItinerary?: object,
  refinement?: string,
  signal?: AbortSignal
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not set");

  const userPrompt = buildUserPrompt(prompt, currentItinerary, refinement);

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 8192,
    }),
    signal,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned empty response");
  return text;
}

// ─── Parse + validate ─────────────────────────────────────────────────────────

function parseAndValidate(raw: string) {
  // Strip any accidental markdown fences
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const json = JSON.parse(cleaned);
  return ItinerarySchema.parse(json);
}

// ─── Repair prompt ────────────────────────────────────────────────────────────

async function repairWithGemini(
  originalPrompt: string,
  badOutput: string,
  validationError: string,
  signal?: AbortSignal
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("No API key for repair");

  const repairPrompt = `Your previous output failed JSON validation with this error: "${validationError}"

Your previous output was:
${badOutput.slice(0, 2000)}

Return ONLY valid JSON matching this exact schema — no fences, no prose.
Trip context: "${originalPrompt}"`;

  const body = {
    contents: [{ parts: [{ text: repairPrompt }] }],
    generationConfig: {
      response_mime_type: "application/json",
      response_schema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.3,
      maxOutputTokens: 8192,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    }
  );

  if (!res.ok) throw new Error("Repair request failed");
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Repair returned empty");
  return text;
}

// ─── Streaming helper ─────────────────────────────────────────────────────────

async function streamItinerary(
  prompt: string,
  res: VercelResponse,
  currentItinerary?: object,
  refinement?: string,
  signal?: AbortSignal
): Promise<void> {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    let itinerary: any;
    if (process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY) {
      let rawText: string;
      try {
        if (process.env.GEMINI_API_KEY) {
          rawText = await callGemini(prompt, currentItinerary, refinement, signal);
        } else {
          rawText = await callGroq(prompt, currentItinerary, refinement, signal);
        }
      } catch {
        rawText = await callGroq(prompt, currentItinerary, refinement, signal);
      }

      try {
        itinerary = parseAndValidate(rawText);
      } catch (validationErr) {
        try {
          const repaired = await repairWithGemini(prompt, rawText, String(validationErr), signal);
          itinerary = parseAndValidate(repaired);
        } catch {
          res.write(`data: ${JSON.stringify({ type: "error", message: "INVALID_SHAPE" })}\n\n`);
          res.end();
          return;
        }
      }
    } else {
      itinerary = generateMockItinerary(prompt, refinement, currentItinerary);
    }

    // Stream days one by one with a small delay for the stagger effect
    for (const day of itinerary.days) {
      if (signal?.aborted) break;
      res.write(`data: ${JSON.stringify({ type: "day", data: day })}\n\n`);
      await new Promise((r) => setTimeout(r, 150));
    }

    // Send complete itinerary
    res.write(`data: ${JSON.stringify({ type: "complete", itinerary })}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    res.write(
      `data: ${JSON.stringify({ type: "error", message: (err as Error).message })}\n\n`
    );
    res.end();
  }
}

// ─── Main handler ─────────────────────────────────────────────────────────────

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ success: false, error: "METHOD_NOT_ALLOWED" });
    return;
  }

  // Dev: simulate error modes
  const simulateError = req.query?.simulateError as string | undefined;
  if (simulateError === "malformed") {
    res.status(200).json({
      success: false,
      error: "INVALID_SHAPE",
      message: "Simulated malformed AI response (dev mode: ?simulateError=malformed)",
    });
    return;
  }
  if (simulateError === "timeout") {
    await new Promise((r) => setTimeout(r, 25000));
    return;
  }
  if (simulateError === "network") {
    res.status(503).json({ success: false, error: "NETWORK", message: "Simulated network error" });
    return;
  }

  const { prompt, currentItinerary, refinement, stream } =
    req.body as {
      prompt?: string;
      currentItinerary?: object;
      refinement?: string;
      stream?: boolean;
    };

  if (!prompt || typeof prompt !== "string" || prompt.trim().length < 5) {
    res.status(400).json({
      success: false,
      error: "INVALID_INPUT",
      message: "Please provide a trip description of at least 5 characters.",
    });
    return;
  }

  // 20-second global timeout
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 19000);

  try {
    // Streaming path
    if (stream || req.query?.stream === "true") {
      clearTimeout(timeout);
      await streamItinerary(prompt, res, currentItinerary, refinement, controller.signal);
      return;
    }

    // Non-streaming path
    let rawText: string;
    let usedFallback = false;

    try {
      if (process.env.GEMINI_API_KEY) {
        rawText = await callGemini(prompt, currentItinerary, refinement, controller.signal);
      } else if (process.env.GROQ_API_KEY) {
        rawText = await callGroq(prompt, currentItinerary, refinement, controller.signal);
        usedFallback = true;
      } else {
        // Demo mode: Return a rich, realistic mock itinerary matching prompt
        console.warn("No API keys found — using rich demo mock mode");
        itinerary = generateMockItinerary(prompt, refinement, currentItinerary);
        clearTimeout(timeout);
        res.status(200).json({
          success: true,
          data: itinerary,
          meta: { repairAttempted: false, usedFallback: false, demoMode: true },
        });
        return;
      }
    } catch (geminiErr) {
      console.warn("Gemini failed, trying Groq:", geminiErr);
      try {
        if (process.env.GROQ_API_KEY) {
          rawText = await callGroq(prompt, currentItinerary, refinement, controller.signal);
          usedFallback = true;
        } else {
          throw geminiErr;
        }
      } catch (groqErr) {
        clearTimeout(timeout);
        res.status(502).json({
          success: false,
          error: "MODEL_ERROR",
          message: `Both Gemini and Groq failed. Gemini: ${(geminiErr as Error).message}. Set GEMINI_API_KEY in .env.local to fix.`,
        });
        return;
      }
    }

    // Validate
    let itinerary;
    let repairAttempted = false;
    try {
      itinerary = parseAndValidate(rawText);
    } catch (validationErr) {
      console.warn("Validation failed, attempting repair pass...", validationErr);
      repairAttempted = true;

      if (!usedFallback) {
        try {
          const repaired = await repairWithGemini(
            prompt,
            rawText,
            String(validationErr),
            controller.signal
          );
          itinerary = parseAndValidate(repaired);
        } catch (repairErr) {
          clearTimeout(timeout);
          console.error("Repair pass failed:", repairErr);
          res.status(422).json({
            success: false,
            error: "INVALID_SHAPE",
            message: "The AI returned an unexpected format even after a repair attempt.",
          });
          return;
        }
      } else {
        clearTimeout(timeout);
        res.status(422).json({
          success: false,
          error: "INVALID_SHAPE",
          message: "Fallback model returned unexpected format.",
        });
        return;
      }
    }

    // Empty/short check
    if (!itinerary.days || itinerary.days.length === 0) {
      clearTimeout(timeout);
      res.status(422).json({
        success: false,
        error: "INVALID_SHAPE",
        message: "AI returned an empty itinerary. Please try a more specific description.",
      });
      return;
    }

    clearTimeout(timeout);
    res.status(200).json({
      success: true,
      data: itinerary,
      meta: { repairAttempted, usedFallback },
    });
  } catch (err) {
    clearTimeout(timeout);
    const message = (err as Error)?.message ?? "Unknown error";
    if (message.includes("aborted") || message.includes("abort")) {
      res.status(504).json({
        success: false,
        error: "TIMEOUT",
        message: "Request timed out. Please try again.",
      });
    } else {
      res.status(500).json({ success: false, error: "SERVER_ERROR", message });
    }
  }
}

// ─── Dynamic Mock Generator for Demo Mode ───────────────────────────────────────

function generateMockItinerary(prompt: string, refinement?: string, currentItinerary?: any) {
  const p = prompt.toLowerCase();
  
  let destination = "Goa, India";
  if (p.includes("paris")) destination = "Paris, France";
  else if (p.includes("japan") || p.includes("tokyo")) destination = "Tokyo & Kyoto, Japan";
  else if (p.includes("rajasthan")) destination = "Jaipur & Udaipur, Rajasthan";
  else if (p.includes("coorg")) destination = "Coorg, Karnataka";
  else if (p.includes("goa")) destination = "Goa, India";

  let totalDays = 5;
  const daysMatch = p.match(/(\d+)\s*day/i);
  if (daysMatch) totalDays = Math.min(Math.max(parseInt(daysMatch[1]), 1), 7);

  if (refinement && currentItinerary) {
    return {
      ...currentItinerary,
      tripTitle: `${currentItinerary.tripTitle || destination} (${refinement.slice(0, 20)}...)`,
      days: currentItinerary.days.map((d: any) => ({
        ...d,
        summary: `${d.summary} — Updated for: "${refinement}"`,
      })),
    };
  }

  return {
    destination,
    tripTitle: `The Ultimate ${destination} Getaway`,
    totalDays,
    budgetEstimate: totalDays * 3500,
    days: Array.from({ length: totalDays }, (_, i) => ({
      day: i + 1,
      title: `Day ${i + 1} — ${
        i === 0 ? "Arrival & Coastal Exploration" :
        i === 1 ? "Cultural Heritage & Hidden Gems" :
        i === 2 ? "Sunset Cruises & Beach Vibes" :
        i === 3 ? "Culinary Crawl & Local Markets" :
        "Scenic Farewell & Souvenir Shopping"
      }`,
      summary: `Immerse yourself in ${destination}'s top highlights with curated stops.`,
      stops: [
        {
          id: `day${i + 1}-stop1`,
          time: "09:00 AM",
          title: i === 0 ? "Hotel Check-in & Artisan Breakfast" : "Morning Heritage Walk & Coffee",
          description: "Kickoff your morning with locally brewed single-origin coffee and fresh pastries.",
          category: "food",
          estimatedCost: 450,
          durationMinutes: 60,
        },
        {
          id: `day${i + 1}-stop2`,
          time: "10:30 AM",
          title: i === 0 ? "Historical Fort & Panoramic Viewpoint" : "Famous Landmark & Museum Tour",
          description: "Explore 17th-century architecture and enjoy breathtaking coastal vistas.",
          category: "sight",
          estimatedCost: 300,
          durationMinutes: 120,
        },
        {
          id: `day${i + 1}-stop3`,
          time: "01:00 PM",
          title: "Seafood & Local Delicacies Lunch",
          description: "Savor authentic regional cuisine at a highly recommended beach shack / bistro.",
          category: "food",
          estimatedCost: 850,
          durationMinutes: 90,
        },
        {
          id: `day${i + 1}-stop4`,
          time: "03:00 PM",
          title: "Guided Kayaking / Outdoor Adventure",
          description: "Experience serene backwaters or scenic trails led by experienced local guides.",
          category: "activity",
          estimatedCost: 1200,
          durationMinutes: 120,
        },
        {
          id: `day${i + 1}-stop5`,
          time: "06:00 PM",
          title: "Sunset Promenade & Evening Transport",
          description: "Stroll along the boulevard as the sun dips below the horizon.",
          category: "transport",
          estimatedCost: 200,
          durationMinutes: 60,
        },
        {
          id: `day${i + 1}-stop6`,
          time: "08:00 PM",
          title: "Candlelight Dinner & Live Acoustic Music",
          description: "End the day with delicious food, organic wine/cocktails, and live local tunes.",
          category: "food",
          estimatedCost: 1500,
          durationMinutes: 120,
        },
      ],
    })),
    packingList: [
      { id: "p1", item: "Lightweight linen shirts / cotton outfits", checked: true },
      { id: "p2", item: "Comfortable walking shoes & sandals", checked: true },
      { id: "p3", item: "Sunscreen (SPF 50+) & sunglasses", checked: false },
      { id: "p4", item: "Reusable water bottle & electrolyte packets", checked: false },
      { id: "p5", item: "Power bank & universal travel adapter", checked: true },
      { id: "p6", item: "Swimwear & microfiber quick-dry towel", checked: false },
      { id: "p7", item: "Travel insurance documents & ID copies", checked: false },
      { id: "p8", item: "Compact camera or extra storage card", checked: false },
    ],
  };
}
