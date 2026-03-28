# NoiseMap — Urban Sound Pollution Intelligence System

## Overview
A fully-featured real-time urban acoustic intelligence platform. Includes an interactive Leaflet map, live microphone measurement, Express.js API backend, AI-powered chatbot, analytics dashboard, and smart insights.

## Architecture
- **Frontend**: React 19, TypeScript, Vite 6 — port 5000
- **Backend**: Express.js (Node.js) — port 3001
- **Styling**: Tailwind CSS v4 (via @tailwindcss/vite plugin)
- **Map**: Leaflet + react-leaflet (OpenStreetMap tiles)
- **Charts**: Recharts (Line, Bar, Pie)
- **Animation**: Motion (Framer Motion)
- **AI**: Google Gemini API (@google/genai) with rule-based fallback
- **Icons**: Lucide React

## Project Structure
```
index.html            - HTML entry point
server.ts             - Express.js backend API (port 3001)
src/
  main.tsx            - React entry point
  App.tsx             - Main application (all screens and components)
  index.css           - Global styles + Leaflet dark theme overrides
  lib/
    gemini.ts         - Gemini AI integration
    utils.ts          - Utility functions (cn helper)
vite.config.ts        - Vite config with proxy /api -> localhost:3001
package.json          - Dependencies and scripts
```

## API Endpoints (Backend — port 3001)
- `GET /api/data` — Returns all noise readings + stats
- `POST /api/record` — Record new noise reading (body: `{lat, lng, db}`)
- `GET /api/predict?lat=&lng=` — AI noise prediction + 6hr forecast

## Environment Variables
- `GEMINI_API_KEY` — Optional. Enables Gemini AI features. Set in Replit Secrets. App works without it using rule-based chatbot fallback.

## Workflows
- **Start application** — `npm run dev` on port 5000 (frontend)
- **Backend API** — `npm run server` on port 3001 (Express API)

## Key Features
- **Live Leaflet Map** — OpenStreetMap tiles with color-coded noise circles. Click anywhere to get an AI noise prediction with 6-hour forecast panel
- **Real Microphone** — Web Audio API captures live ambient dB. Alerts at 65+ dB. Save readings to map via POST /api/record
- **Analytics** — Line chart (24hr trend), Bar chart (zone comparison), Pie chart (safety distribution), stat cards
- **Smart Insights** — 6 AI-detected patterns with recommendations
- **Chatbot** — Gemini-powered with intelligent rule-based fallback. Quick-prompt chips for common questions
- **System Indicators** — Live Data Updating, AI Prediction Active status in sidebar and header

## Development
- Run frontend: `npm run dev`
- Run backend: `npm run server`
- Build: `npm run build`

## Deployment
- Type: **static** (frontend build)
- Build: `npm run build`
- Public dir: `dist`
- Note: For production with full API support, switch to autoscale deployment with a Node.js server
