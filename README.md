# Philosophy Lab

Mobile-first, installable PWA for a live university classroom activity on **"How Philosophy Shapes the Classroom" (Classroom Management)**.

- **Topic source**: Beasley & Haulmark, *Introduction to Education (BETA)*, ch. 9
- **Management models**: Interventionist, Interactionalist, Non-interventionist (*Krause, Bochner & Duchesne*)
- **Classroom examples**: All concrete classroom examples, starter moves, and suggested rules are marked **"Our own interpretation"**.
- **i18n-ready**: All UI strings and educational content live in `src/i18n/en.ts` for easy localization (e.g. Azerbaijani).

## Quick Start

```bash
npm install
npm run dev
```

- Frontend Vite dev server: `http://localhost:5173`
- Backend WebSocket & API server: `http://localhost:3001`

## Production Build & Single-Port Server

```bash
npm run build
npm start
```

The Node/Express server serves the built PWA (`dist/`) and handles `/api/*` + `/ws` on one port (`PORT`, default `3001`).

## Testing

```bash
npm test
npm run typecheck
```
