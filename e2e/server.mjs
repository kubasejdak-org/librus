// Static server for e2e: serves one of the prebuilt builds under /librus/ and can switch between them at runtime.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../.e2e-builds");
const port = Number(process.env.E2E_PORT ?? 4173);
const base = "/librus/";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

let active = "A";

createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);

  if (url.pathname === "/__switch") {
    active = url.searchParams.get("to") === "B" ? "B" : "A";
    res.end(active);
    return;
  }
  if (url.pathname === "/__active") {
    res.end(active);
    return;
  }
  if (!url.pathname.startsWith(base)) {
    res.statusCode = 404;
    res.end();
    return;
  }

  let relative = decodeURIComponent(url.pathname.slice(base.length)) || "index.html";
  let file = path.join(root, active, relative);
  if (!file.startsWith(path.join(root, active)) || !existsSync(file) || statSync(file).isDirectory()) {
    relative = "index.html";
    file = path.join(root, active, relative);
  }
  res.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
  res.setHeader("Cache-Control", "no-cache");
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`e2e server on ${port}`));
