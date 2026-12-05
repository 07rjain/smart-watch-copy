const entities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "\r": "&#13;",
};

function escapeHTML(text) {
  return text.replace(/[&<>"'\r]/g, (character) => entities[character]);
}

function page(title, content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#f6f5ee">
  <title>${title} | Wristnote</title>
  <link rel="icon" href="/icon.png" type="image/png">
  <link rel="stylesheet" href="/style.css">
  <script src="/app.js" defer></script>
</head>
<body>
  <div class="reader-shell">
    <header class="site-header">
      <a class="brand" href="/"><img src="/icon.png" width="34" height="34" alt=""><span>Wristnote</span></a>
      <a class="header-link" href="/#open-note">Open a note</a>
    </header>
    <main class="reader-main">
      <article class="reader-card">${content}
      </article>
    </main>
  </div>
</body>
</html>`;
}

function noteURL(text) {
  const value = text.trim();
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

export function notePage({ text, code, created }) {
  const url = noteURL(text);
  const title = created ? "Note created" : "Shared note";
  const path = `/n/${code.toLowerCase()}`;
  const share = created ? `
        <h1 class="reader-title">${title}</h1>
        <p class="share-label">Open the link on another device or enter this code.</p>
        <code class="share-code">${code.match(/.{4}/g).join("-")}</code>
        <div class="reader-actions">
          <button type="button" class="button button-outline" data-copy="share-address" data-status="link-status" data-success="Link copied." hidden><span class="copy-icon" aria-hidden="true"></span> Copy link</button>
        </div>
        <a class="link-address" id="share-address" href="${path}">Shareable note link</a>
        <p role="status" class="form-status" id="link-status"></p>
        <p class="hint">Anyone with the link or code can read the note for 7 days.</p>
        <h2 class="reader-title reader-heading">Your note</h2>`
    : `<h1 class="reader-title">${title}</h1>`;
  return page(title, `${share}
        <div class="reader-actions">
          <button type="button" class="button button-primary" data-copy="shared-text" data-status="copy-status" data-success="Text copied." hidden><span class="copy-icon" aria-hidden="true"></span> Copy text</button>
          ${url ? `<a class="button button-outline" href="${escapeHTML(url)}" rel="noreferrer">Open link <span aria-hidden="true">↗</span></a>` : ""}
        </div>
        <p role="status" class="form-status" id="copy-status"></p>
        <pre class="reader-note" id="shared-text" tabindex="0"><span>${escapeHTML(text)}</span></pre>
        <noscript><p class="hint">Select the text to copy it.</p></noscript>`);
}

export function messagePage(title, message, draft) {
  const action = draft ? `
        <form action="/api/notes" method="post">
          <label for="draft">Text or link</label>
          <textarea id="draft" name="text" rows="5" maxlength="10000" required>
${escapeHTML(draft)}</textarea>
          <div class="form-actions"><button class="button button-primary" type="submit">Create note link</button></div>
        </form>`
    : '<a class="button button-outline" href="/">Back to Wristnote</a>';
  return page(title, `<h1 class="reader-title">${title}</h1><p>${message}</p>${action}`);
}
