// Local Express server to proxy /api/* during development
// Run: node server.cjs
// The Vite dev server proxies /api/* to this server at port 3001

const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: ".env.local" });

const app = express();
app.use(express.json());
app.use(cors());

// Dynamically require the compiled API handler
// For development, we use ts-node or esbuild-register to run TS directly
app.all("/api/plan-trip", async (req, res) => {
  try {
    // Use tsx to run the TypeScript handler
    const { execSync } = require("child_process");
    // We'll use a simpler approach — inline handler here
    const handler = require("./api-dev/plan-trip.js");
    await handler.default(req, res);
  } catch (err) {
    res.status(500).json({ success: false, error: "SERVER_ERROR", message: err.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`API dev server running at http://localhost:${PORT}`);
});
