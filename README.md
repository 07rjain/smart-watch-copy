# Wristnote

[Open Wristnote](https://smart-watch-copy.vercel.app/)

Wristnote moves plain text and links from one device to another. Paste your text, create a note, then open its short link or enter its code on the receiving device. Tap **Copy text** to copy the whole note. For a note containing one web address, **Open link** takes you directly to that address.

On Apple Watch, open the note link from Messages or Mail. Browser and OS clipboard support determine whether one-tap copy works. If it is blocked, Wristnote tries the browser's legacy clipboard command and then selects the text where possible for manual copy. The note stays readable when scripts are disabled.

Each note holds up to 10,000 characters and is readable by anyone who has the link or code for seven days. Vercel Blob automatically deletes expired data at its next scheduled midnight cleanup. Avoid sharing passwords or other sensitive information in a note.

## Run locally

Requires Node.js 24.

```sh
npm ci
npm start
```

Open http://127.0.0.1:3000. The local server holds notes in memory and clears them when it stops. Run `npm test` to check the note handler.

## Deploy on Vercel

1. Import the Git repository into Vercel with the **Other** framework preset. The static files are in `public`.
2. Connect a **private** Vercel Blob store to the project. Vercel provides `BLOB_READ_WRITE_TOKEN` to the connected environments.
3. Deploy or redeploy to load the storage credentials. Future pushes to `main` deploy through the Git integration.

The app code is [MIT licensed](LICENSE). The self-hosted fonts are under the SIL Open Font License, included in [public/fonts](public/fonts).
