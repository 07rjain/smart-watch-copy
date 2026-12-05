import { randomBytes } from "node:crypto";
import { messagePage, notePage } from "./pages.js";

const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const noteLifetime = 7 * 24 * 60 * 60 * 1000;

function makeCode() {
  return [...randomBytes(12)].map((byte) => alphabet[byte & 31]).join("");
}

function normalizeCode(value) {
  if (typeof value !== "string" || value.length > 32) return null;
  const code = value.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  return /^[0-9A-HJKMNP-TV-Z]{12}$/.test(code) ? code : null;
}

function sendPage(res, status, content) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(content);
}

function redirect(res, location) {
  res.statusCode = 303;
  res.setHeader("Location", location);
  res.end();
}

export function notesHandler(store) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    const query = req.query || {};
    let draft;
    try {
      if (req.method === "POST") {
        if (req.headers["sec-fetch-site"] === "cross-site") {
          return sendPage(res, 403, messagePage("Request blocked", "Open Wristnote to create a note."));
        }
        if (req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded") {
          return sendPage(res, 415, messagePage("Unsupported request", "Use the note form to add text."));
        }
        const text = req.body?.text;
        draft = typeof text === "string" ? text.replace(/\r\n?/g, "\n") : "";
        if (!draft.trim() || draft.length > 10_000 || draft.includes("\0")) {
          return sendPage(res, 400, messagePage("Check your note", "Enter between 1 and 10,000 characters of text.", draft.slice(0, 10_000)));
        }
        const code = makeCode();
        await store.create(code, { text: draft, expiresAt: Date.now() + noteLifetime });
        return redirect(res, `/n/${code.toLowerCase()}?created=1`);
      }

      if (req.method !== "GET" && req.method !== "HEAD") {
        res.setHeader("Allow", "GET, HEAD, POST");
        return sendPage(res, 405, messagePage("Method not allowed", "Open Wristnote to create or read a note."));
      }

      if (query.open !== undefined) {
        const code = normalizeCode(query.open);
        if (!code) {
          return sendPage(res, 400, messagePage("Check the code", "Enter the 12-character code shown when the note was created."));
        }
        return redirect(res, `/n/${code.toLowerCase()}`);
      }

      const code = normalizeCode(query.code);
      const note = code ? await store.read(code) : null;
      if (!note || note.expiresAt <= Date.now()) {
        return sendPage(res, 404, messagePage("Note unavailable", "Check the link or code. Notes expire after 7 days."));
      }

      return sendPage(res, 200, notePage({ text: note.text, code, created: query.created === "1" }));
    } catch (error) {
      // Storage errors may include a URL containing the note code.
      console.error("Wristnote storage request failed", error.name);
      return sendPage(res, 503, messagePage("Notes are temporarily unavailable", "Try again in a moment.", draft));
    }
  };
}
