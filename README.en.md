<div align="center">
  <img src="./public/icons/icon-128.png" width="84" height="84" alt="AutoSOP Logo" />
  <h1>AutoSOP</h1>
  <p><strong>Just click through your workflow — AutoSOP builds the step-by-step guide for you.</strong></p>
  <p>No more jumping between screenshot tools, image editors, and Word/Docs.</p>

  <p>
    <a href="./README.md">简体中文</a> ·
    <a href="#3-step-workflow">How It Works</a> ·
    <a href="#highlights">Highlights</a> ·
    <a href="#installation">Installation</a>
  </p>

  <p>
    <a href="https://chromewebstore.google.com/detail/autosop-auto-sop-builder/obccolbnmplojolanlnfakjbgpkaepep"><img alt="Chrome Web Store" src="https://img.shields.io/badge/Chrome%20Web%20Store-Available-4285F4?logo=googlechrome&logoColor=white" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/demllcllhcdnjeiinhfpbemcfjhhceml"><img alt="Microsoft Edge Add-ons" src="https://img.shields.io/badge/Edge%20Add--ons-Available-0078D7?logo=microsoftedge&logoColor=white" /></a>
    <img alt="Offline First" src="https://img.shields.io/badge/Data-Local%20Only-10b981" />
    <img alt="i18n" src="https://img.shields.io/badge/i18n-English%20%7C%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-0ea5e9" />
    <img alt="License" src="https://img.shields.io/badge/License-MIT-slate" />
  </p>

  <br />
  <img src="./docs/screenshots/demo-en.gif" width="820" alt="AutoSOP Demo: Click through any webpage to auto-generate a 10-step SOP guide" />
</div>

---

## Why AutoSOP?

Creating a visual guide or SOP used to mean juggling three different apps: take a screenshot, paste it into an editor, draw a circle, add a step number, type a caption, repeat 15 times.

With **AutoSOP**, you simply **walk through the webpage as usual**. Every click automatically captures a clean screenshot, adds a numbered click indicator, and writes the step title—ready to export straight to **Word, PDF, Markdown, or offline HTML**.

## 3-Step Workflow

### Step 1: Start recording

Click the AutoSOP icon in your toolbar and hit **Start Recording Guide** (toggle auto-redaction or switch language anytime).

<p align="center">
  <img src="./docs/screenshots/popup-en.png" width="380" alt="Step 1: Start recording guide" />
</p>

### Step 2: Click normally

Navigate the page as usual—no manual screenshots needed. Works across page loads and new tabs; pause, pick blur, or snap manually anytime from the floating bar.

![Step 2: Walk through the page and auto-capture steps](./docs/screenshots/demo-redaction.png)

### Step 3: Finish & export

Click **Done** → tweak titles, notes, or annotations in the local Studio → export straight to **Word (`.docx`), PDF, Markdown, or offline HTML**.

![Step 3: Review and export in AutoSOP Studio](./docs/screenshots/studio-zh.png)

---

## Highlights

### Core Workflow: Turn Clicks into Ready-to-Share SOPs
- **Automatic step capture**: Captures each click with a readable title generated from the button/link/input you interacted with (no paid step cap).
- **Non-obstructing click markers**: Lightweight hollow target ring + compact corner badge keeps button labels readable.
- **Fast editing & layout control**:
  - Drag and drop to reorder steps, edit titles and notes inline;
  - Global **Show URLs** and **Show Redaction Note** toggles;
  - Press `Ctrl+V` (`Cmd+V` on macOS) anytime in Studio to paste OS screenshots (e.g. Save As dialogs) or insert local images—and **add, move, or remove click markers** right on those screenshots.
- **Multi-format offline exports**:
  - **Word (`.docx`)**: Generous A4 margins, clickable hyperlinks, page numbers, atomic non-splitting step cards;
  - **PDF**: Crisp vector output with preserved colors, clickable links, and non-splitting step cards;
  - **Markdown**: `.zip` (`guide.md` + `images/`) or single-file inline base64;
  - **Offline HTML**: One self-contained file anyone can open in a browser.
- **Built-in annotator**: Blackout, pixel mosaic, highlight box, arrow, free crop, and **Smart Zoom (1.5x / 2x click focus)** right inside Studio—non-destructive and undoable.

### Nice-to-Have Extras: Built-in Privacy & Bilingual UI
- **Auto-redact before capture**: Automatically blurs common emails, phone numbers, IDs, card numbers, API keys/tokens, internal IPs, and password fields without altering the page DOM (please review before sharing). Also includes **Pick Blur** (click any element to blur/unblur and remember per domain).
- **Local-first, no cloud uploads**: Everything stays in your browser (`IndexedDB` & `chrome.storage.local`). No account, no cloud, no analytics.
- **English & Simplified Chinese**: Auto-detects browser language with one-click live switching across the popup, Studio, floating bar, and exported documents.

<p align="center">
  <img src="./docs/screenshots/popup-zh.png" width="340" alt="Simplified Chinese UI Preview" /><br />
  <sub>简体中文 UI preview</sub>
</p>

---

## How AutoSOP Compares

| Feature | **AutoSOP (Open Source)** | Typical Cloud SOP Tools |
| :--- | :---: | :---: |
| **Pricing & Step Limits** | **Free & open source, no paid step cap** | Paid subscriptions for Pro exports & features |
| **Data Privacy** | **Local storage, no cloud uploads** | Screenshots & steps uploaded to cloud servers |
| **Account Required** | **No account, no telemetry** | Sign-up & login required |
| **Word / PDF / MD / HTML Export** | **All free & offline** | `.docx` & branded PDF often paywalled |
| **Pre-Capture Auto-Redaction** | **Built-in free + per-site Pick Blur** | Often Pro-only or manual post-blur |
| **Bilingual UI** | **Native English & Simplified Chinese** | Mostly English-only |

---

## Installation

### Option 1: One-Click Store Install (Recommended)

AutoSOP is now live on both the **Chrome Web Store** and **Microsoft Edge Add-ons** — free with automatic updates:

- **[Install from Chrome Web Store →](https://chromewebstore.google.com/detail/autosop-auto-sop-builder/obccolbnmplojolanlnfakjbgpkaepep)**
- **[Install from Microsoft Edge Add-ons →](https://microsoftedge.microsoft.com/addons/detail/demllcllhcdnjeiinhfpbemcfjhhceml)**

<details>
<summary><b>Option 2: Offline ZIP (Manual Load)</b></summary>

1. Download **`AutoSOP-v0.1.1.zip`** from **[Releases](https://github.com/itskoda-lab/autosop/releases/latest)** and extract the `dist` folder.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted `dist` folder.

</details>

> Works identically on **Windows** and **macOS** Chrome/Edge (shortcut hints auto-adapt between `Ctrl` and `Cmd`).

---

<details>
<summary><b>For Developers: Local Build</b></summary>

Requirements: **Node.js >= 20**, **npm**

```bash
npm install
npm run typecheck
npm test
npm run build   # outputs to dist/
```

Stack: TypeScript · React 19 · Tailwind CSS v4 · Vite 6 · Manifest V3 · Dexie.js · JSZip · `docx` · Vitest

</details>

## License

[MIT](./LICENSE)
