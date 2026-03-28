# NoiseMap — Urban Sound Pollution Intelligence System

## Overview
A fully-featured real-time urban acoustic intelligence platform. Single-process architecture — the Express API is embedded directly inside Vite as a plugin middleware (no separate server). Everything runs on port 5000.

## Architecture
- **Frontend**: React 19, TypeScript, Vite 6 — port 5000
- **API**: Embedded Vite plugin (no separate process, no CORS, no port conflicts)
- **Styling**: Tailwind CSS v4 (via @tailwindcss/vite plugin)
- **Map**: Leaflet + react-leaflet (OpenStreetMap tiles)
- **Charts**: Recharts (Line, Bar, Pie)
- **Animation**: Motion (Framer Motion)
- **AI**: Google Gemini API with intelligent rule-based fallback
- **Icons**: Lucide React

## Project Structure
```
index.html            - HTML entry point
server.ts             - Standalone Express server (kept for reference, not used in dev)
start.sh              - Startup script (kept for reference)
src/
  main.tsx            - React entry point
  App.tsx             - All screens, components, API helpers
  index.css           - Global styles + Leaflet dark theme
  lib/
    gemini.ts         - Gemini AI (graceful no-key handling)
    utils.ts          - cn() utility
vite.config.ts        - Vite config + embedded API plugin (noiseMapApiPlugin)
package.json          - Scripts and dependencies
```

## API Endpoints (embedded in Vite on port 5000)
- `GET /api/data` — All noise readings + stats
- `POST /api/record` — Record noise reading `{lat, lng, db}`
- `GET /api/predict?lat=&lng=` — Noise prediction + 6-hour forecast

## Workflow
- **Start application** — `npm run dev` → Vite on port 5000 (includes API)

## Environment Variables
- `GEMINI_API_KEY` — Optional. Enables Gemini AI chatbot responses. Without it, the app uses rule-based responses automatically.

## Key Features
- Interactive Leaflet/OpenStreetMap map with color-coded noise readings
- Click-to-predict: click any map location for AI noise prediction + 6hr chart
- Real Web Audio API microphone with live dB, peak, alert at 65+ dB
- Analytics: 24hr line chart, zone bar chart, safety pie chart, stat cards
- Smart Insights: 6 AI-detected patterns with actionable recommendations
- Chatbot: rule-based + Gemini AI with quick-prompt chips
- System indicators: Live Data Updating, AI Prediction Active

## Development
- `npm run dev` — Start everything (Vite + embedded API on port 5000)
- `npm run build` — Build for production

## Deployment
- Static deployment with `npm run build` → `dist/`
