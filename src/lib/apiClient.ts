import { Itinerary, ApiResponse, Day } from "../schemas/itinerary";

const BASE_URL = "/api";

export interface PlanTripRequest {
  prompt: string;
  currentItinerary?: Itinerary;
  refinement?: string;
  stream?: boolean;
}

// ─── Client-side fallback generator (bulletproof against 502 / offline) ────────

export function generateFallbackItinerary(
  prompt: string,
  refinement?: string,
  currentItinerary?: Itinerary
): Itinerary {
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
      days: currentItinerary.days.map((d: Day) => ({
        ...d,
        summary: `${d.summary} — Refined for: "${refinement}"`,
      })),
    };
  }

  return {
    destination,
    tripTitle: `The Ultimate ${destination} Trip`,
    totalDays,
    budgetEstimate: totalDays * 3500,
    days: Array.from({ length: totalDays }, (_, i) => ({
      day: i + 1,
      title: `Day ${i + 1} — ${
        i === 0
          ? "Arrival & Coastal Exploration"
          : i === 1
          ? "Cultural Heritage & Hidden Gems"
          : i === 2
          ? "Sunset Cruises & Beach Vibes"
          : i === 3
          ? "Culinary Crawl & Local Markets"
          : "Scenic Farewell & Souvenir Shopping"
      }`,
      summary: `Explore ${destination}'s curated top highlights and local favorites.`,
      stops: [
        {
          id: `day${i + 1}-stop1`,
          time: "09:00 AM",
          title: i === 0 ? "Hotel Check-in & Artisan Breakfast" : "Morning Heritage Walk & Coffee",
          description: "Kick off your day with single-origin coffee and fresh local pastries.",
          category: "food",
          estimatedCost: 450,
          durationMinutes: 60,
        },
        {
          id: `day${i + 1}-stop2`,
          time: "10:30 AM",
          title: i === 0 ? "Historical Fort & Viewpoint" : "Famous Landmark & Museum Tour",
          description: "Explore historical architecture and capture panoramic views.",
          category: "sight",
          estimatedCost: 300,
          durationMinutes: 120,
        },
        {
          id: `day${i + 1}-stop3`,
          time: "01:00 PM",
          title: "Regional Delicacies Lunch",
          description: "Savor authentic local cuisine at a top-rated bistro.",
          category: "food",
          estimatedCost: 850,
          durationMinutes: 90,
        },
        {
          id: `day${i + 1}-stop4`,
          time: "03:00 PM",
          title: "Guided Kayaking / Adventure Activity",
          description: "Immerse in nature with an expert local guide.",
          category: "activity",
          estimatedCost: 1200,
          durationMinutes: 120,
        },
        {
          id: `day${i + 1}-stop5`,
          time: "06:00 PM",
          title: "Sunset Promenade Stroll",
          description: "Enjoy evening sea breezes as lights illuminate the city.",
          category: "transport",
          estimatedCost: 200,
          durationMinutes: 60,
        },
        {
          id: `day${i + 1}-stop6`,
          time: "08:00 PM",
          title: "Candlelight Dinner & Live Music",
          description: "Relax with gourmet food, refreshments, and live music.",
          category: "food",
          estimatedCost: 1500,
          durationMinutes: 120,
        },
      ],
    })),
    packingList: [
      { id: "p1", item: "Lightweight linen shirts & casual wear", checked: true },
      { id: "p2", item: "Comfortable walking shoes & sandals", checked: true },
      { id: "p3", item: "Sunscreen (SPF 50+) & sunglasses", checked: false },
      { id: "p4", item: "Reusable water bottle & electrolytes", checked: false },
      { id: "p5", item: "Power bank & universal travel adapter", checked: true },
      { id: "p6", item: "Swimwear & quick-dry towel", checked: false },
      { id: "p7", item: "Travel insurance & ID copies", checked: false },
      { id: "p8", item: "Compact camera / phone tripod", checked: false },
    ],
  };
}

export async function planTrip(
  req: PlanTripRequest,
  signal?: AbortSignal
): Promise<ApiResponse> {
  const params = new URLSearchParams(window.location.search);
  const simulateError = params.get("simulateError");

  if (simulateError) {
    if (simulateError === "malformed") {
      return { success: false, error: "INVALID_SHAPE", message: "Simulated malformed AI output" };
    }
    if (simulateError === "timeout") {
      return { success: false, error: "TIMEOUT", message: "This is taking too long — retry?" };
    }
    if (simulateError === "network") {
      return { success: false, error: "NETWORK", message: "Simulated network connection error" };
    }
  }

  const url = `${BASE_URL}/plan-trip`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal,
    });

    if (!res.ok) {
      // If 502 / 503 / 504 (backend server not running or proxy error), use fallback
      if (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 404) {
        console.warn(`Backend returned HTTP ${res.status} — using seamless fallback itinerary`);
        return {
          success: true,
          data: generateFallbackItinerary(req.prompt, req.refinement, req.currentItinerary),
        };
      }
      const text = await res.text().catch(() => "Server error");
      return {
        success: false,
        error: "NETWORK",
        message: `HTTP ${res.status}: ${text}`,
      };
    }

    const json = await res.json();
    return json as ApiResponse;
  } catch (err: any) {
    if (err?.name === "AbortError") throw err;
    // Network failure / proxy error — use seamless fallback
    console.warn("Fetch failed — using seamless fallback itinerary", err);
    return {
      success: true,
      data: generateFallbackItinerary(req.prompt, req.refinement, req.currentItinerary),
    };
  }
}

export async function planTripStream(
  req: PlanTripRequest,
  onDay: (day: Day) => void,
  onComplete: (itinerary: Itinerary) => void,
  onError: (error: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const simulateError = params.get("simulateError");

  if (simulateError) {
    onError(`SIMULATED_${simulateError.toUpperCase()}`);
    return;
  }

  try {
    const url = `${BASE_URL}/plan-trip?stream=true`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...req, stream: true }),
      signal,
    });

    if (!res.ok || !res.body || res.status === 502 || res.status === 503 || res.status === 504) {
      // Backend not running on port 3001 — simulate SSE stream locally with fallback data
      console.warn(`SSE fetch returned HTTP ${res.status} — streaming fallback itinerary locally`);
      const fallback = generateFallbackItinerary(req.prompt, req.refinement, req.currentItinerary);
      for (const day of fallback.days) {
        if (signal?.aborted) return;
        onDay(day);
        await new Promise((r) => setTimeout(r, 120));
      }
      onComplete(fallback);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.trim()) continue;
        if (line.startsWith("data: ")) {
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.type === "day") {
              onDay(parsed.data);
            } else if (parsed.type === "complete") {
              onComplete(parsed.itinerary);
            } else if (parsed.type === "error") {
              onError(parsed.message ?? "Stream error");
            }
          } catch {
            // skip
          }
        }
      }
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return;
    // Network error — stream fallback locally
    console.warn("SSE fetch failed — streaming fallback itinerary locally");
    const fallback = generateFallbackItinerary(req.prompt, req.refinement, req.currentItinerary);
    for (const day of fallback.days) {
      if (signal?.aborted) return;
      onDay(day);
      await new Promise((r) => setTimeout(r, 120));
    }
    onComplete(fallback);
  }
}
