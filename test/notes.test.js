import assert from "node:assert/strict";
import test from "node:test";
import { notesHandler } from "../lib/notes.js";

function fixture() {
  const values = new Map();
  const handler = notesHandler({
    async create(code, note) { values.set(code, note); },
    async read(code) { return values.get(code); },
  });

  async function request(props) {
    const headers = {};
    let body;
    const res = {
      setHeader(key, value) { headers[key] = value; },
      end(value) { body = value; },
    };
    await handler({ method: "GET", headers: {}, ...props }, res);
    return { status: res.statusCode, headers, body };
  }

  function create(text) {
    return request({
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: { text },
    });
  }

  return { values, request, create };
}

test("creates a shareable note, preserves line breaks, and renders text safely", async () => {
  const { values, request, create } = fixture();
  const original = "\n  <script>&😀\r\nLast line  ";
  const created = await create(original);
  assert.equal(created.status, 303);
  const code = [...values.keys()][0];
  assert.equal(created.headers.Location, `/n/${code.toLowerCase()}?created=1`);
  assert.equal(values.get(code).text, original.replace("\r\n", "\n"));

  const share = await request({ query: { code: code.toLowerCase(), created: "1" } });
  assert.match(share.body, new RegExp(code.match(/.{4}/g).join("-")));
  const read = await request({ query: { code: code.toLowerCase() } });
  assert.equal(read.status, 200);
  assert.equal(read.headers["Cache-Control"], "no-store");
  assert.match(read.headers["X-Robots-Tag"], /noindex/);
  assert.ok(read.body.includes("<span>\n  &lt;script&gt;&amp;😀\nLast line  </span>"));
  assert.ok(!read.body.includes("Shareable note link"));
});

test("accepts a pasted code with separators and rejects expired notes", async () => {
  const { values, request } = fixture();
  values.set("0ABCDEFGHJK1", { text: "hello", expiresAt: Date.now() + 100_000 });
  const result = await request({ query: { open: "oabc-defg-hjkl" } });
  assert.equal(result.status, 303);
  assert.equal(result.headers.Location, "/n/0abcdefghjk1");
  values.get("0ABCDEFGHJK1").expiresAt = Date.now() - 1;
  assert.equal((await request({ query: { code: "0ABCDEFGHJK1" } })).status, 404);
});

test("only turns a single HTTP URL into an open action", async () => {
  const { values, request, create } = fixture();
  for (const [text, link] of [
    ["  https://example.com/?a=1&b=2\n", 'href="https://example.com/?a=1&amp;b=2"'],
    ["https://example.com\nSome extra text", null],
    ["javascript:alert(1)", null],
  ]) {
    await create(text);
    const code = [...values.keys()].at(-1);
    const note = await request({ query: { code } });
    assert.equal(note.body.includes("Open link"), link !== null);
    if (link) assert.ok(note.body.includes(link));
  }
});

test("validates the note before saving", async () => {
  const { values, create } = fixture();
  assert.equal((await create(" \n\t ")).status, 400);
  assert.equal((await create("a".repeat(10_001))).status, 400);
  assert.equal((await create("a\0b")).status, 400);
  assert.equal(values.size, 0);
});
