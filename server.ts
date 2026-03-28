import express from 'express';
import cors from 'cors';
import { createServer } from 'net';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

interface NoiseReading {
  id: number;
  lat: number;
  lng: number;
  db: number;
  zone: string;
  timestamp: string;
}

const noiseReadings: NoiseReading[] = [
  { id: 1, lat: 51.5103, lng: -0.1277, db: 82, zone: 'Central', timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: 2, lat: 51.5250, lng: -0.0900, db: 65, zone: 'North', timestamp: new Date(Date.now() - 7200000).toISOString() },
  { id: 3, lat: 51.5000, lng: -0.0500, db: 74, zone: 'East', timestamp: new Date(Date.now() - 1800000).toISOString() },
  { id: 4, lat: 51.5000, lng: -0.1800, db: 58, zone: 'West', timestamp: new Date(Date.now() - 900000).toISOString() },
  { id: 5, lat: 51.4800, lng: -0.1277, db: 69, zone: 'South', timestamp: new Date(Date.now() - 300000).toISOString() },
  { id: 6, lat: 51.5150, lng: -0.1419, db: 77, zone: 'Central', timestamp: new Date().toISOString() },
  { id: 7, lat: 51.5080, lng: -0.0754, db: 62, zone: 'East', timestamp: new Date().toISOString() },
  { id: 8, lat: 51.5350, lng: -0.1245, db: 55, zone: 'North', timestamp: new Date().toISOString() },
];

let nextId = noiseReadings.length + 1;

app.get('/api/data', (_req, res) => {
  res.json({
    success: true,
    count: noiseReadings.length,
    readings: noiseReadings,
    stats: {
      avg: Math.round(noiseReadings.reduce((a, b) => a + b.db, 0) / noiseReadings.length),
      max: Math.max(...noiseReadings.map(r => r.db)),
      min: Math.min(...noiseReadings.map(r => r.db)),
      hotspots: noiseReadings.filter(r => r.db > 70).length,
    }
  });
});

app.post('/api/record', (req, res) => {
  const { lat, lng, db } = req.body;
  if (lat === undefined || lng === undefined || db === undefined) {
    return res.status(400).json({ success: false, error: 'lat, lng, and db are required' });
  }
  const zones = ['Central', 'North', 'East', 'West', 'South'];
  const newReading: NoiseReading = {
    id: nextId++,
    lat: Number(lat),
    lng: Number(lng),
    db: Number(db),
    zone: zones[Math.floor(Math.random() * zones.length)],
    timestamp: new Date().toISOString(),
  };
  noiseReadings.push(newReading);
  return res.status(201).json({ success: true, reading: newReading });
});

app.get('/api/predict', (req, res) => {
  const lat = parseFloat(req.query.lat as string) || 51.5074;
  const lng = parseFloat(req.query.lng as string) || -0.1278;
  const hour = new Date().getHours();

  const baseNoise = 55;
  const timeMultiplier = hour >= 7 && hour <= 9 ? 1.4
    : hour >= 17 && hour <= 19 ? 1.5
    : hour >= 22 || hour <= 6 ? 0.7
    : 1.1;

  const locationNoise = Math.abs(Math.sin(lat * 100)) * 15 + Math.abs(Math.cos(lng * 100)) * 10;
  const predicted = Math.min(100, Math.round(baseNoise * timeMultiplier + locationNoise));
  const status = predicted > 75 ? 'dangerous' : predicted > 60 ? 'moderate' : 'safe';

  const forecast = Array.from({ length: 6 }, (_, i) => {
    const forecastHour = (hour + i + 1) % 24;
    const fMultiplier = forecastHour >= 7 && forecastHour <= 9 ? 1.4
      : forecastHour >= 17 && forecastHour <= 19 ? 1.5
      : forecastHour >= 22 || forecastHour <= 6 ? 0.7
      : 1.1;
    return {
      time: `${String(forecastHour).padStart(2, '0')}:00`,
      predicted: Math.min(100, Math.round(baseNoise * fMultiplier + locationNoise * (0.8 + Math.random() * 0.4))),
    };
  });

  res.json({ success: true, lat, lng, predicted, status, forecast });
});

// Check if port is already in use, then listen
function startServer(port: number) {
  const tester = createServer();
  tester.once('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} in use, retrying in 2s...`);
      setTimeout(() => startServer(port), 2000);
    }
  });
  tester.once('listening', () => {
    tester.close(() => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`NoiseMap API running on http://localhost:${port}`);
      });
    });
  });
  tester.listen(port, '0.0.0.0');
}

startServer(PORT);
