import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// --- Embedded API Plugin ---
function noiseMapApiPlugin(): Plugin {
  interface NoiseReading {
    id: number; lat: number; lng: number; db: number; zone: string; timestamp: string;
  }

  const readings: NoiseReading[] = [
    { id: 1, lat: 51.5103, lng: -0.1277, db: 82, zone: 'Central', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, lat: 51.5250, lng: -0.0900, db: 65, zone: 'North',   timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 3, lat: 51.5000, lng: -0.0500, db: 74, zone: 'East',    timestamp: new Date(Date.now() - 1800000).toISOString() },
    { id: 4, lat: 51.5000, lng: -0.1800, db: 58, zone: 'West',    timestamp: new Date(Date.now() - 900000).toISOString() },
    { id: 5, lat: 51.4800, lng: -0.1277, db: 69, zone: 'South',   timestamp: new Date(Date.now() - 300000).toISOString() },
    { id: 6, lat: 51.5150, lng: -0.1419, db: 77, zone: 'Central', timestamp: new Date().toISOString() },
    { id: 7, lat: 51.5080, lng: -0.0754, db: 62, zone: 'East',    timestamp: new Date().toISOString() },
    { id: 8, lat: 51.5350, lng: -0.1245, db: 55, zone: 'North',   timestamp: new Date().toISOString() },
  ];
  let nextId = readings.length + 1;
  const zones = ['Central', 'North', 'East', 'West', 'South'];

  return {
    name: 'noisemap-api',
    configureServer(server) {
      server.middlewares.use('/api/data', (_req, res) => {
        const avg = Math.round(readings.reduce((a, b) => a + b.db, 0) / readings.length);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: true, count: readings.length, readings,
          stats: {
            avg, max: Math.max(...readings.map(r => r.db)),
            min: Math.min(...readings.map(r => r.db)),
            hotspots: readings.filter(r => r.db > 70).length,
          },
        }));
      });

      server.middlewares.use('/api/predict', (req, res) => {
        const url = new URL(req.url!, `http://localhost`);
        const lat = parseFloat(url.searchParams.get('lat') ?? '51.5074');
        const lng = parseFloat(url.searchParams.get('lng') ?? '-0.1278');
        const hour = new Date().getHours();
        const base = 55;
        const tm = hour >= 7 && hour <= 9 ? 1.4 : hour >= 17 && hour <= 19 ? 1.5 : hour >= 22 || hour <= 6 ? 0.7 : 1.1;
        const loc = Math.abs(Math.sin(lat * 100)) * 15 + Math.abs(Math.cos(lng * 100)) * 10;
        const predicted = Math.min(100, Math.round(base * tm + loc));
        const status = predicted > 75 ? 'dangerous' : predicted > 60 ? 'moderate' : 'safe';
        const forecast = Array.from({ length: 6 }, (_, i) => {
          const fh = (hour + i + 1) % 24;
          const fm = fh >= 7 && fh <= 9 ? 1.4 : fh >= 17 && fh <= 19 ? 1.5 : fh >= 22 || fh <= 6 ? 0.7 : 1.1;
          return { time: `${String(fh).padStart(2, '0')}:00`, predicted: Math.min(100, Math.round(base * fm + loc * (0.8 + Math.random() * 0.4))) };
        });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, lat, lng, predicted, status, forecast }));
      });

      server.middlewares.use('/api/record', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end('Method Not Allowed'); return; }
        let body = '';
        req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
        req.on('end', () => {
          try {
            const { lat, lng, db } = JSON.parse(body);
            if (lat === undefined || lng === undefined || db === undefined) {
              res.statusCode = 400; res.end(JSON.stringify({ success: false, error: 'lat, lng, db required' })); return;
            }
            const reading: NoiseReading = { id: nextId++, lat: +lat, lng: +lng, db: +db, zone: zones[Math.floor(Math.random() * zones.length)], timestamp: new Date().toISOString() };
            readings.push(reading);
            res.statusCode = 201;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, reading }));
          } catch { res.statusCode = 400; res.end(JSON.stringify({ success: false, error: 'Invalid JSON' })); }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [noiseMapApiPlugin(), react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: { '@': path.resolve(__dirname, '.') },
    },
    server: {
      host: '0.0.0.0',
      port: 5000,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
