// Local dev API server using Express + tsx
// Runs the TypeScript serverless function handler directly
// Start with: npx tsx dev-server.ts

import express from "express";
import cors from "cors";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env.local
try {
  const envContent = readFileSync(join(__dirname, ".env.local"), "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key && !process.env[key]) process.env[key] = val;
  }
  console.log("✓ Loaded .env.local");
} catch {
  console.warn("⚠ No .env.local found — set GEMINI_API_KEY in environment");
}

const app = express();
app.use(express.json({ limit: "10mb" }));
app.use(cors());

// Route all /api/plan-trip requests to our handler
app.all("/api/plan-trip", async (req, res) => {
  try {
    // Dynamically import the handler (tsx resolves TypeScript)
    const mod = await import("./api/plan-trip.ts");
    const handler = mod.default;
    await handler(req as any, res as any);
  } catch (err: any) {
    console.error("Handler error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: "SERVER_ERROR",
        message: err?.message ?? "Internal server error",
      });
    }
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`✓ API dev server → http://localhost:${PORT}`);
  console.log("  Vite proxy: /api/* → http://localhost:${PORT}/api/*`);
});
