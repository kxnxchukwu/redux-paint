# Retrace

[![CI](https://github.com/kxnxchukwu/retrace/actions/workflows/ci.yml/badge.svg)](https://github.com/kxnxchukwu/retrace/actions/workflows/ci.yml)

A Windows XP–style paint app in the browser, formerly called Redux Paint. You can draw with a mouse, finger or stylus, save drawings to the cloud, and share a link that replays how a drawing was made.

**Live:** https://retrace.kenechukwu.dev/

![A sunset drawn in Retrace, replaying stroke by stroke](docs/drawings/sunset-sail.gif)

*Exported from the app with the GIF button. There are two more: [a moon cat](docs/drawings/moon-cat.gif) and [a sunflower](docs/drawings/sunflower.gif).*

| Laptop | Phone |
|---|---|
| ![Retrace on a laptop](docs/screenshots/tools-laptop.png) | ![Retrace on a phone, replaying a drawing](docs/screenshots/replay-phone.png) |

## Features

- **Drawing:** 28 colours, four brush sizes, an eraser, and Undo/Redo (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>). Clear can be undone too.
- **Works on any screen:** the canvas has a fixed 1024×768 drawing space that scales to fit, so a drawing looks the same on a phone and a monitor. It uses pointer events for mouse, touch and pen, and a 2× backing store keeps lines sharp.
- **Save and load:** drawings are stored in MongoDB through a Netlify Function. The Load dialog shows thumbnails.
- **Delete your own drawings, no account needed:** saving returns a secret delete key that your browser keeps, and your drawings are labelled "Yours" in Load. A delete link shown after saving does the same from another device. The server stores only a hash of each key.
- **Share links:** `/?p=<id>` opens a saved drawing. On phones, the Share button opens the system share sheet.
- **Replay:** redraws the drawing stroke by stroke, and the GIF button exports that replay as a looping animated GIF.
- **Accessible:** keyboard-operable dialogs with focus trapping, named colour buttons with `aria-pressed`, landmarks, a live status bar for notices, and visible keyboard focus. The pages are checked with axe.
- **Export** the picture as a PNG.

## How it works

```
React UI ──▶ Redux Toolkit store ──▶ <canvas>
               │  strokes[] + historyIndex      (undo/redo/clear)
               │  RTK Query cache               (projects list, single project)
               ▼
        /.netlify/functions/projects  ──▶  MongoDB Atlas
          GET (list) · GET ?id= · POST · DELETE ?id= (with key)
```

- **History:** a drawing is a list of strokes plus a `historyIndex` counting how many are undone. Clear adds a marker to that list rather than emptying it, so Undo brings the drawing back. Saving stores only what's visible.
- **Strokes** are stored as points in the 1024×768 space, along with a colour and a width. They are not stored as pixels, which is what makes replay and resolution-independent loading possible.
- **Delete keys:** on save, the function generates a random key, stores its SHA-256 hash and returns the key once. DELETE needs the key in an `X-Delete-Key` header and compares hashes in constant time. Delete links carry the key after the `#`, which browsers never send to the server. Saves are size-limited and checked against shared rules (`src/api/projectRules.ts`) before they reach the database.
- **Caching:** the projects list carries only names and thumbnails. Each drawing's strokes are fetched when it is opened and cached by RTK Query, so reopening the Load dialog or a drawing doesn't hit the network again. Saving invalidates the list.

## Tech

React 18 · TypeScript · Redux Toolkit (including RTK Query) · Vite · Vitest and Testing Library · [XP.css](https://botoxparty.github.io/XP.css/) · Netlify Functions · MongoDB Atlas · GitHub Actions

## Running locally

Requires Node 22.12 or newer (Netlify builds with Node 24).

```bash
yarn install
```

```bash
yarn dev
```

`yarn dev` runs the front end only; Save and Load need the function. To run both, create a `.env` file with your MongoDB settings:

```bash
MONGODB_URI=mongodb+srv://...
DB_NAME=redux-paint
# Optional: lets you delete any drawing (see below).
ADMIN_DELETE_KEY=a-long-random-string
```

Then start everything with the [Netlify CLI](https://docs.netlify.com/cli/get-started/), which serves the app and the function on http://localhost:8888:

```bash
npx netlify dev
```

Other scripts:

```bash
yarn vitest run
```

```bash
yarn typecheck
```

```bash
yarn build
```

CI runs the type-check, tests and build on every pull request.

## Known limitations

- There are no accounts: anyone can save, and every saved drawing is public through its link.
- A delete key lives in the browser that saved the drawing. If that browser's data is cleared (Safari can do this by itself after a week without a visit) and the delete link wasn't kept, only the admin key can delete the drawing.
- MongoDB Atlas's free tier pauses after a period of inactivity, so Save and Load can fail until the cluster is resumed.

## Removing drawings as the site owner

Drawings saved before delete keys existed have no key, and anything unpleasant someone saves is public. Set `ADMIN_DELETE_KEY` in Netlify's environment variables, then:

```bash
curl -X DELETE "https://retrace.kenechukwu.dev/.netlify/functions/projects?id=PROJECT_ID" -H "X-Delete-Key: $ADMIN_DELETE_KEY"
```

## Background

This started as the paint app from [**Fullstack React with TypeScript**](https://www.newline.co/fullstack-react-with-typescript) by Maksim Ivanov, which used a local Express and lowdb server. Since then I have:

- replaced that server with a Netlify Function and MongoDB Atlas, and deployed it;
- migrated from Create React App to Vite and Vitest, and added CI;
- reworked the UI for phones and touch, and for accessibility;
- added RTK Query caching, brush sizes, the eraser, undoable Clear, share links, replay, and account-free deleting with per-drawing keys;
- fixed bugs along the way, including undone strokes being saved and a crash in the Load dialog when the server returned an error.

Some of the later work was done with [Claude Code](https://claude.com/claude-code) as a pair programmer.

## License

MIT, as the original README stated. (There is no licence file in the repository yet.)
