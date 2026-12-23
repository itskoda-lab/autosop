<div align="center">
  <img src="./public/icons/icon-128.png" width="84" height="84" alt="AutoSOP Logo" />
  <h1>AutoSOP</h1>
  <p><strong>Record clicks into step-by-step SOP guides with live redaction. 100% local, zero uploads.</strong></p>

  <p>
    <a href="./README.md">简体中文</a> ·
    <a href="#features">Features</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#installation">Installation</a> ·
    <a href="#development">Development</a>
  </p>

  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome%20%2F%20Edge-Manifest%20V3-4f46e5" />
    <img alt="Privacy First" src="https://img.shields.io/badge/Privacy-100%25%20Local-10b981" />
    <img alt="i18n" src="https://img.shields.io/badge/i18n-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-0ea5e9" />
    <img alt="License" src="https://img.shields.io/badge/License-MIT-slate" />
  </p>
</div>

---

**AutoSOP** is a privacy-first, open-source **Chrome & Microsoft Edge (Manifest V3)** extension that turns your browser clicks into clean, shareable Standard Operating Procedures (SOPs). Sensitive data is blurred locally *before* every screenshot—no cloud uploads, no accounts, and no telemetry.

## Features

- **Automatic Step Capture**: Tracks click coordinates and element semantics (buttons, links, inputs, tabs) to generate concise step titles. Seamlessly follows same-tab navigations and `target="_blank"` tabs with unlimited steps.
- **Non-Destructive Live Redaction**: Uses `TreeWalker` + `Range.getClientRects()` to draw blur or solid masks in a top-level Shadow DOM overlay without mutating host DOM text nodes (React/Vue safe). Detects 7 categories out of the box:
  - Email addresses
  - Phone numbers (international & China mobile)
  - 18-digit Chinese National IDs (GB 11643-1999 checksum validated)
  - Bank & credit card numbers (Luhn validated)
  - API keys, GitHub tokens, AWS keys, JWTs, Bearer tokens & secret URL query params
  - Private RFC1918 IPv4 addresses (`10.x`, `172.16-31.x`, `192.168.x`)
  - Password inputs and sensitive `autocomplete` fields
- **Manual Pick Blur & Site Memory**: Click any element in Pick Blur mode to mask it and remember the CSS selector per domain (click again to unblur). Manage saved rules from the Popup or Studio.
- **Local Studio Editor**: Backed by **IndexedDB (Dexie)** with full-text search, drag-and-drop step reordering, editable titles/notes, and global toggles for **Show URLs** and **Show Redaction Note**.
- **Paste Screenshots & Click Markers**: Press `Ctrl+V` (`Cmd+V` on macOS) anytime in Studio to paste OS screenshots (e.g. Save As dialogs) or insert local images, then place/reposition/remove numbered click markers in one click.
- **Non-Destructive Canvas Annotator**: Add blackout boxes, pixel mosaic, highlight frames, arrows, free crops, and **Smart Zoom (1.5x / 2x click-centered crop)** with undo support without overwriting original screenshots.
- **Offline Multi-Format Exports**:
  - **Markdown** (`.zip` with `guide.md` + `images/`, or single-file base64)
  - **Offline Single-File HTML** (clickable hyperlinks, XSS-escaped)
  - **Word (`.docx`)** (A4 generous margins, hyperlinks, page-number footers, atomic non-splitting step cards)
  - **Print-ready Vector PDF** (exact color preservation, clickable links, non-splitting cards)
- **Bilingual UI (i18n)**: Full **English** and **Simplified Chinese** support with automatic browser language detection, singular/plural grammar handling, and live cross-tab sync.

---

## Screenshots

### 1. Live Redaction & Floating Recording Bar

![Live redaction demo](./docs/screenshots/demo-redaction.png)

### 2. Local Studio Editor & Offline Exports

![AutoSOP Studio](./docs/screenshots/studio-zh.png)

### 3. Bilingual Popup UI

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/popup-en.png" alt="English Popup" /><br />
      <sub>English</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/popup-zh.png" alt="Simplified Chinese Popup" /><br />
      <sub>简体中文</sub>
    </td>
  </tr>
</table>

---

## Installation

1. Download the latest `AutoSOP-v0.1.0.zip` from **Releases** and extract it (or run `npm run build` locally to generate `dist/`).
2. Open `chrome://extensions` (or `edge://extensions` in Edge).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted `dist` folder.

> Works identically on **Windows** and **macOS** Chrome/Edge (shortcut hints automatically adapt between `Ctrl` and `Cmd`).

## Development

Requirements: **Node.js >= 20**, **npm**

```bash
npm install
npm run generate-icons
npm run typecheck
npm test
npm run build
```

## License

[MIT](./LICENSE)
