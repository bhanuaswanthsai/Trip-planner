// Local Express dev server — proxies /api/plan-trip to the TypeScript handler
// Uses tsx (TypeScript executor) to run the handler without pre-compilation
// Run with: node dev-server.mjs  OR  npm run dev:api

import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { createServer } from "http";
import { readFileSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local
try {
  const envPath = join(__dirname, ".env.local");
  const envContent = readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
  console.log("✓ Loaded .env.local");
} catch {
  console.warn("⚠ No .env.local found — API calls will fail without GEMINI_API_KEY");
}

// We use a child process with tsx to run the TypeScript handler
// This avoids needing to compile the API beforehand
import { spawn } from "child_process";
import net from "net";

const PORT = 3001;

const server = createServer(async (req, res) => {
  if (req.url?.startsWith("/api/plan-trip")) {
    // Collect body
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        // Inline the handler via dynamic import with tsx register
        // We'll use a simpler approach: forward to a tsx subprocess
        const child = spawn(
          "node",
          ["--import", "tsx/esm", join(__dirname, "api-runner.mjs")],
          {
            env: {
              ...process.env,
              REQUEST_BODY: body,
              REQUEST_URL: req.url ?? "/api/plan-trip",
              REQUEST_METHOD: req.method ?? "POST",
            },
            stdio: ["pipe", "pipe", "pipe"],
          }
        );

        let output = "";
        let errOutput = "";
        child.stdout.on("data", (d) => (output += d));
        child.stderr.on("data", (d) => (errOutput += d));

        child.on("close", () => {
          try {
            const result = JSON.parse(output);
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = result._status ?? 200;
            delete result._status;
            res.end(JSON.stringify(result));
          } catch {
            console.error("Handler error:", errOutput);
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: "SERVER_ERROR", message: errOutput }));
          }
        });
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ success: false, error: "SERVER_ERROR", message: String(err) }));
      }
    });
  } else {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "Not found" }));
  }
});

server.listen(PORT, () => {
  console.log(`✓ API dev server running at http://localhost:${PORT}`);
  console.log("  Proxy: Vite -> http://localhost:${PORT}/api/*");
});
