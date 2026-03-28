# NoiseMap - Real-Time Urban Noise Intelligence System

## Overview
A React + Vite + TypeScript single-page application that provides urban acoustic intelligence. Uses Google Gemini AI for insights, chat assistance, image generation, and urban zone search.

## Architecture
- **Frontend**: React 19, TypeScript, Vite 6
- **Styling**: Tailwind CSS v4 (via @tailwindcss/vite plugin)
- **Charts**: Recharts
- **Animation**: Motion (Framer Motion)
- **AI**: Google Gemini API (@google/genai)
- **Icons**: Lucide React

## Project Structure
```
index.html          - HTML entry point
src/
  main.tsx          - React entry point
  App.tsx           - Main application component (all views/pages)
  index.css         - Global styles
  lib/
    gemini.ts       - Gemini AI integration functions
    utils.ts        - Utility functions (cn helper)
vite.config.ts      - Vite config (port 5000, host 0.0.0.0, allowedHosts: true)
package.json        - Dependencies and scripts
tsconfig.json       - TypeScript configuration
```

## Environment Variables
- `GEMINI_API_KEY` - Required for AI features (Gemini chat, insights, image generation). Set this in Replit Secrets.

## Development
- Run: `npm run dev` (starts on port 5000, host 0.0.0.0)
- Build: `npm run build`
- Lint: `npm run lint`

## Deployment
Configured as a **static** site deployment:
- Build command: `npm run build`
- Public directory: `dist`

## Key Features
- Live noise heatmap visualization
- Acoustic trend analytics (bar, line, pie charts)
- Smart AI insights powered by Gemini
- AI chat assistant for urban acoustics
- Sonic image generation
- Urban zone search
