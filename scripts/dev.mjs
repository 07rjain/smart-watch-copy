import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { notesHandler } from "../lib/notes.js";
import config from "../vercel.json" with { type: "json" };

const publicFolder = fileURLToPath(new URL("../public/", import.meta.url));
const notes = new Map();
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const handler = notesHandler({
  async create(code, note) {
    if (notes.has(code)) throw new Error("Note code already exists");
    notes.set(code, note);
    setTimeout(() => notes.delete(code), note.expiresAt - Date.now()).unref();
  },

  async read(code) {
    return notes.get(code);
  },
});

async function serve(req, res) {
  for (const { key, value } of config.headers[0].headers) res.setHeader(key, value);
  const url = new URL(req.url, "http://localhost");
  const sharedNote = url.pathname.match(/^\/n\/([^/]+)\/?$/);

  if (sharedNote || url.pathname === "/api/notes") {
    req.query = Object.fromEntries(url.searchParams);
    if (sharedNote) req.query.code = sharedNote[1];
    if (req.method === "POST") {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 128 * 1024) {
          res.writeHead(413).end("Request too large");
          return;
        }
        chunks.push(chunk);
      }
      req.body = Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()));
    }
    await handler(req, res);
    return;
  }

  const path = resolve(publicFolder, "." + decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
  const contentType = contentTypes[extname(path)];
  if (path.startsWith(resolve(publicFolder) + sep) && contentType) {
    try {
      const body = await readFile(path);
      res.setHeader("Content-Type", contentType);
      res.end(body);
      return;
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "EISDIR") throw error;
    }
  }

  res.writeHead(404).end("Page not found");
}

const host = process.env.WRISTNOTE_HOST || "127.0.0.1";
const port = Number(process.env.WRISTNOTE_PORT || 3000);
createServer((req, res) => {
  serve(req, res).catch(() => res.writeHead(400).end("Invalid request"));
}).listen(port, host, function () {
  console.log(`Wristnote is running at http://${host}:${this.address().port}`);
});
