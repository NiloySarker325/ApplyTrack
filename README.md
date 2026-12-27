# ApplyTrack

A local-first job, internship, and full-time application tracker built with **React**, **TypeScript**, **Tailwind CSS**, and **Vite**, packaged for **Android (Capacitor)** and **Chrome Extension (Side Panel)**.

## Features

- **Local-First Storage** — All applications are stored locally on your device using IndexedDB (with `localStorage` fallback). No account or backend server is required.
- **Auto-Saved Draft Protection** — Form drafts are automatically saved as you type and flushed on tab switch, back navigation, or page unload.
- **Pipeline & H-1B Filtering** — Search across companies, roles, locations, and notes. Filter by status group, H-1B sponsorship, position type, work mode, and sort order.
- **Upcoming Follow-Ups** — Surface overdue and upcoming interview or follow-up dates directly on the overview and detail views.
- **Excel (.xlsx) Export & Backup Import** — Generate standards-compliant Microsoft Excel workbooks with `Applications` (17 columns, frozen header, auto-filter) and `Summary` sheets, or restore from an `.xlsx` backup with automatic duplicate detection and drag-and-drop support.
- **Chrome Extension Mode (Optional)** — When loaded as an unpacked Chrome extension, capture multi-step job application pages and sync status updates from Gmail using Chrome's on-device AI (`LanguageModel`).
- **Dark Mode & Responsive UI** — Adapts cleanly from mobile and Chrome side panel to desktop with full safe-area inset support.

## Getting Started

**Prerequisites:** Node.js 20+

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite dev server on port 3000 |
| `npm run lint` | Run strict TypeScript type-checking (`tsc --noEmit`) |
| `npm test` | Run unit tests for application logic and Excel export |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run clean` | Remove build artifacts |

## Android (Capacitor)

```bash
npm run build
npx cap sync android
npx cap open android
```

## Security & Privacy Notes

- **No API Keys Required:** ApplyTrack does not bundle or transmit any Gemini API key. Extension AI features use Chrome's built-in on-device `LanguageModel` API when available.
- **Environment Files:** Never commit `.env`, `.env.local`, signing keystores (`*.jks`, `*.keystore`), or exported personal `.xlsx` backups. These are ignored in `.gitignore`.
- **Chrome Extension Manifest:** `public/manifest.json` contains a Chrome extension public `key` (for a stable extension ID) and an OAuth 2.0 public `client_id` for `gmail.readonly` read-only access. Neither value is a secret API key or `client_secret`.
- **Sensitive Data:** Do not store portal passwords or API keys in application notes.
- **Android Backups:** `android:allowBackup="false"` is configured to prevent local application data from being extracted via device/cloud backups.
