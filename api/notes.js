import { get, put } from "@vercel/blob";
import { notesHandler } from "../lib/notes.js";

export default notesHandler({
  async create(code, note) {
    await put(`notes/${code}.json`, JSON.stringify(note), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
      ttlDays: 7,
    });
  },

  async read(code) {
    const blob = await get(`notes/${code}.json`, { access: "private" });
    if (!blob) return null;
    return new Response(blob.stream).json();
  },
});
