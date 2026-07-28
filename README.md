# AI Trip Planner

> A full-stack AI-powered travel planner. Describe your trip in plain English and get a stunning, fully interactive day-by-day itinerary — powered by Google Gemini, shaped by you.

**Live demo:** _(deploy to Vercel and paste URL here)_

---

## Features

- 🗺️ **Day-by-day itinerary** — expandable boarding-pass cards with a metro-map route line
- ✏️ **Inline editing** — click any stop to edit its title, time, or cost
- 🔄 **Drag-and-drop reorder** — reorder stops within each day (mobile: up/down buttons)
- 🗑️ **Remove with undo** — remove a stop with a toast that lets you undo within 5 seconds
- 💰 **Live budget chart** — Recharts pie + bar breakdown, updates as you edit
- 🎒 **Packing checklist** — interactive, filterable, persisted in state
- 💬 **Refinement loop** — send follow-up instructions to update the itinerary
- 💾 **Save & reload sessions** — localStorage-backed "My Trips" panel
- 🌙 **Dark mode** — full theme swap, persisted in localStorage
- ⌨️ **Keyboard navigation** — arrow keys, Enter to edit, Delete to remove
- 📱 **Fully responsive** — sticky input bar on mobile

### AI Robustness

- Server-side Zod validation before the response reaches the client
- **Automatic repair pass** — if validation fails, re-prompts the model with the error
- **Groq fallback** — if Gemini fails, falls back to Llama 3 via Groq
- **requestId staleness guard** — discards stale responses from superseded requests
- 20-second AbortController timeout
- Client-side Zod as second-layer defense
- Dev test modes: `?simulateError=malformed`, `?simulateError=timeout`, `?simulateError=network`

---

## Setup

### Prerequisites

- Node.js 18+
- A free [Google Gemini API key](https://aistudio.google.com/apikey)
- _(Optional)_ A free [Groq API key](https://console.groq.com) for fallback

### Local Development

```bash
# 1. Clone and install
git clone <repo>
cd trip-planner
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Edit .env.local and add your GEMINI_API_KEY

# 3. Run frontend + API together
npm run dev:all

# Or run them separately:
npm run dev      # Vite frontend at http://localhost:5173
npm run dev:api  # Express API server at http://localhost:3001
```

Then open **http://localhost:5173**. The Vite dev server proxies `/api/*` to the Express server.

### Build for Production

```bash
npm run build
```

### Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Set environment variables in the Vercel dashboard:
- `GEMINI_API_KEY` (required)
- `GROQ_API_KEY` (optional)

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | ✅ Yes | Google Gemini API key |
| `GROQ_API_KEY` | No | Groq API key (Llama fallback) |

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 (custom boarding-pass theme) |
| Animation | Framer Motion |
| Drag-and-drop | @dnd-kit |
| Schema validation | Zod (client + server) |
| Charts | Recharts |
| Backend | Express (dev) / Vercel serverless (prod) |
| AI primary | Google Gemini `gemini-2.0-flash` |
| AI fallback | Groq `llama-3.3-70b-versatile` |
| Persistence | localStorage |

---

## Architecture Notes

### Request-ID Staleness Guard

Every call to `planTrip()` generates a unique `requestId` (timestamp + random). A `useRef<string>` holds the **latest** request ID. When a response resolves, it checks `latestRequestId.current === requestId` before updating state. If a newer request was fired, the older result is silently discarded.

```
Request A fires → requestId = "A"
User types again → Request B fires → requestId = "B" (replaces A in ref)
Response A arrives → checks: current("B") !== "A" → discarded ✓
Response B arrives → checks: current("B") === "B" → applied ✓
```

This prevents the classic race condition where a slow first request overwrites a fast second request.

### Repair-Pass Strategy

When the LLM returns JSON that fails Zod validation:

1. The error message and the bad output are sent back to Gemini in a new prompt: _"Your last output was invalid: {error}. Return only valid JSON."_
2. The repair response is validated again.
3. If it still fails → `{ error: "INVALID_SHAPE" }` is returned to the client.
4. If Gemini itself failed → Groq is tried (no repair pass, since both would fail).

The server validates before sending to the client — the client also does a second Zod parse as defense-in-depth.

---

## Known Limitations

- Streaming is simulated (days are sent one-by-one with a 150ms delay) because Gemini's JSON schema mode doesn't support true token streaming. The effect looks the same from the user's perspective.
- The refinement loop always sends the full itinerary JSON, which can be large (~8KB). A proper diff-merge isn't implemented — the model is asked to return the full updated itinerary.
- Currency is hardcoded to INR (₹) in the budget chart; actual currency depends on what the model returns in `estimatedCost`.
- localStorage quota is not managed — very large sessions (many trips) could fill it.

---

## AI Usage Note

This project was built with assistance from **Antigravity (Google DeepMind)**, an AI coding assistant, for:
- Scaffolding the project structure and boilerplate
- Generating component skeletons and Zod schemas
- Writing the Gemini API integration and streaming SSE logic
- Generating the boarding-pass CSS design system

All AI-generated code was reviewed, debugged, and refined manually. The staleness guard, repair pass, and streaming fallback logic were designed and verified by the developer.

---

## Time Log

| Phase | Estimated |
|---|---|
| Scaffolding + config | 30 min |
| Zod schemas + API route | 45 min |
| Core hooks (usePlanTrip + staleness guard) | 60 min |
| UI components (boarding-pass design) | 90 min |
| DnD + inline edit + undo toast | 60 min |
| Budget chart + packing list | 45 min |
| Streaming + refinement loop | 60 min |
| Save/reload + dark mode + keyboard nav | 45 min |
| Mobile responsiveness | 30 min |
| README + deploy | 30 min |
| **Total** | **~8 hours** |
