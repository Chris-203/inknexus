# InkNexus

**Every series. One place.**

![InkNexus](assets/cover.png)

A mobile-friendly webtoon and manhwa tracker and reader.

- **My Series** with cover grid, last-chapter-read tracking, and "new" badges for MangaDex series with chapters past the one you're on
- **Multiple sources per series**: switch between them, hide the ones you don't use, and the app remembers your pick
- **Built-in reader** (vertical scroll) for MangaDex chapters, with sort, official-site chapters marked, and pinch or double-tap zoom on the pages
- **Offline reading**: save MangaDex chapters to read without a connection
- **AniList search** for metadata and official English reading links
- **Link-only sources** for any other site: paste a chapter link and the app reads the chapter number, learns the URL pattern where possible, and offers Continue / Next. The site opens in the app, with its own zoom, or in the browser if you choose
- **Sync across devices**: turn on Sync in Settings and enter its code on your other devices to keep your series, shelves, last chapters, links and names the same on all of them, with no account
- Export and import your library as JSON. Importing adds the backup's new series, asks which version to keep when a series you already have has a different last chapter, and keeps whichever version has more sources

InkNexus does not host, scrape or copy chapter images from sites that don't offer an API. Other sites are added as links you open yourself.

## Run it

TypeScript and React in `src/`, bundled by Vite, plus the MangaDex relay in `api/`.

```
npm install
vercel dev        # the app and the relay, at http://localhost:3000
npm test          # unit tests
npm run build     # typecheck and build into dist/
```

### Vercel
1. Push this repo to GitHub.
2. On vercel.com choose Add New > Project, import the repo, and deploy. `vercel.json` sets the build, so no settings are needed.

### MangaDex relay
Browsers block direct calls to the MangaDex API, so `api/mangadex.js`, a Vercel Function deployed with the site, relays them at `/api/mangadex`. It works on production and on every preview with no setup. It only forwards GET requests to `https://api.mangadex.org`, and only for pages on the same site. Chapter pages and covers go through a second function, `api/mdimage.js` at `/api/mdimage`, because MangaDex requires apps to proxy their images too: it only relays MangaDex image hosts, for pages on the same site, and lets the reader's browser keep each image once fetched. Images are not cached at Vercel's edge, which would serve them to any site without the same-site check.

To run it locally, use `vercel dev`. `npm run dev` serves the page but not `/api/mangadex`, so MangaDex search fails with HTTP 404.

### Sync server
`api/sync.js`, a third Vercel Function at `/api/sync`, keeps a library for syncing between devices. It needs an Upstash Redis store: in the Vercel project open Storage, add Upstash Redis (it has a free plan) and connect it to Production and Preview. Vercel then sets the store's address and token as environment variables, so nothing goes in the repo. Without the store it answers HTTP 503 and says so.

A device loads with GET and saves with PUT, with its sync code in the `Authorization` header. The library is stored under a hash of the code, never the code itself. Each save names the version it was based on, and one based on an older version is refused with the current copy (HTTP 409), so one device cannot overwrite another's changes. It only answers pages on the same site, takes libraries up to 512 KB, and allows each address 60 requests a minute.

## Data
Your library is stored in your browser's local storage, separately for each browser and each installed home-screen shortcut. Use Export backup regularly and Import to move a library between browsers. Turn on Sync to keep devices matched automatically.
