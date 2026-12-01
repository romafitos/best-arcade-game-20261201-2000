// EMBERKEEPER — Penjaga Bara. Tiny static server for local playtesting:
// serves game/ at http://localhost:8080 so the game can be played in a
// desktop browser exactly as the grader's static host will serve it.
//
// Run it:  node serve.ts
// Then open http://localhost:8080/ and play. No build step, no network.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), "game");
const PORT = 8080;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://localhost");
    let path = url.pathname === "/" ? "/index.html" : url.pathname;
    path = normalize(path).replace(/^(\.\.[/\\])+/, "");
    const file = join(GAME_DIR, path);
    if (!file.startsWith(GAME_DIR)) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

server.listen(PORT, () => {
  console.log(`EMBERKEEPER on http://localhost:${PORT}/`);
});
