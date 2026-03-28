import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Map,
  BarChart3,
  Heart,
  Home,
  Settings,
  Mic,
  MicOff,
  Bell,
  Search,
  Navigation,
  Layers,
  Shield,
  HelpCircle,
  ArrowRight,
  CheckCircle2,
  Trash2,
  Save,
  AlertTriangle,
  TrendingUp,
  Download,
  ExternalLink,
  MessageSquare,
  X,
  Send,
  Loader2,
  Activity,
  Zap,
  Radio,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getGeminiResponse } from './lib/gemini';
import { cn } from './lib/utils';

// --- Types ---
type Screen = 'home' | 'live-map' | 'analytics' | 'insights' | 'recording';

interface NoiseReading {
  id: number;
  lat: number;
  lng: number;
  db: number;
  zone: string;
  timestamp: string;
}

interface PredictResult {
  predicted: number;
  status: 'safe' | 'moderate' | 'dangerous';
  forecast: { time: string; predicted: number }[];
}

// --- Mock Data ---
const HOURLY_DATA = [
  { time: '00:00', level: 52, forecast: 50 },
  { time: '02:00', level: 48, forecast: 45 },
  { time: '04:00', level: 45, forecast: 43 },
  { time: '06:00', level: 58, forecast: 60 },
  { time: '08:00', level: 78, forecast: 82 },
  { time: '10:00', level: 72, forecast: 75 },
  { time: '12:00', level: 85, forecast: 88 },
  { time: '14:00', level: 82, forecast: 80 },
  { time: '16:00', level: 79, forecast: 85 },
  { time: '18:00', level: 88, forecast: 90 },
  { time: '20:00', level: 70, forecast: 72 },
  { time: '22:00', level: 60, forecast: 58 },
];

const ZONE_DATA = [
  { zone: 'Central', level: 82 },
  { zone: 'North', level: 65 },
  { zone: 'East', level: 74 },
  { zone: 'West', level: 58 },
  { zone: 'South', level: 69 },
];

const DISTRIBUTION_DATA = [
  { name: 'Safe', value: 45, color: '#2dd4bf' },
  { name: 'Moderate', value: 35, color: '#22d3ee' },
  { name: 'Dangerous', value: 20, color: '#f87171' },
];

// --- API Helpers ---
const API_BASE = '/api';

async function fetchNoiseData(): Promise<{ readings: NoiseReading[]; stats: { avg: number; max: number; min: number; hotspots: number } }> {
  const res = await fetch(`${API_BASE}/data`);
  const json = await res.json();
  return json;
}

async function recordNoise(lat: number, lng: number, db: number): Promise<NoiseReading> {
  const res = await fetch(`${API_BASE}/record`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lng, db }),
  });
  const json = await res.json();
  return json.reading;
}

async function predictNoise(lat: number, lng: number): Promise<PredictResult> {
  const res = await fetch(`${API_BASE}/predict?lat=${lat}&lng=${lng}`);
  const json = await res.json();
  return json;
}

// --- Rule-based chatbot ---
function getRuleBasedResponse(input: string): string | null {
  const q = input.toLowerCase();
  if (q.includes('noisy') || q.includes('loud') || q.includes('noise level')) {
    return 'Based on current sensor data, Central London and Piccadilly Circus are the noisiest zones right now (82–88 dB). West London tends to be quieter at around 58 dB.';
  }
  if (q.includes('quiet') || q.includes('peaceful') || q.includes('silent')) {
    return 'The quietest zones right now are West London (~58 dB) and parts of North London (~65 dB). Early mornings (4–6 AM) record the lowest noise levels across the city.';
  }
  if (q.includes('best time') || q.includes('when to go') || q.includes('when should')) {
    return 'The best times to visit busy areas are before 9 AM or after 9 PM. Peak noise hours are 8–10 AM (rush hour) and 5–7 PM (evening rush). Weekends are 15% quieter than weekdays.';
  }
  if (q.includes('health') || q.includes('safe') || q.includes('danger') || q.includes('risk')) {
    return 'WHO recommends keeping noise exposure below 65 dB for outdoor areas. Exposure above 85 dB for more than 8 hours causes hearing damage. Use earplugs in zones marked "Dangerous" (75+ dB).';
  }
  if (q.includes('traffic') || q.includes('car') || q.includes('road')) {
    return 'Traffic is the #1 noise source in our network (62% of readings). Current traffic noise peaks on A4, A1, and the M25 corridors. AI models predict traffic noise will ease after 8 PM tonight.';
  }
  if (q.includes('predict') || q.includes('forecast') || q.includes('future')) {
    return 'Our AI prediction model (98.2% accuracy) forecasts noise levels for the next 6 hours. Tonight noise levels are expected to drop to 48–55 dB after 11 PM city-wide.';
  }
  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return 'Hello! I\'m the NoiseMap Sonic Assistant. I can help you understand urban noise levels, health impacts, best visiting times, and acoustic patterns across the city. What would you like to know?';
  }
  if (q.includes('thank')) {
    return 'You\'re welcome! Stay acoustic-aware and protect your hearing. Feel free to ask anything about urban noise pollution.';
  }
  return null;
}

// --- dB Color Helper ---
function getDbColor(db: number): string {
  if (db > 75) return '#f87171';
  if (db > 65) return '#fb923c';
  if (db > 55) return '#facc15';
  return '#2dd4bf';
}

function getDbStatus(db: number): string {
  if (db > 75) return 'Dangerous';
  if (db > 65) return 'Moderate';
  return 'Safe';
}

// --- Map Click Handler ---
function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// --- Components ---

const Sidebar = ({ currentScreen, setScreen }: { currentScreen: Screen; setScreen: (s: Screen) => void }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'live-map', label: 'Global Heatmap', icon: Map },
    { id: 'analytics', label: 'Acoustic Trends', icon: BarChart3 },
    { id: 'insights', label: 'Smart Insights', icon: Heart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col h-full w-64 bg-[#171f33] py-8 shadow-2xl shadow-black/50 shrink-0 z-40">
      <div className="px-6 mb-10">
        <div className="text-lg font-black text-[#ff1e56] uppercase tracking-widest font-headline">Sonic Intel</div>
        <div className="text-xs text-tertiary font-medium flex items-center mt-1">
          <span className="w-2 h-2 rounded-full bg-tertiary mr-2 animate-pulse" />
          Live Data Updating
        </div>
      </div>
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => item.id !== 'settings' && setScreen(item.id as Screen)}
            className={cn(
              'w-full flex items-center space-x-4 px-6 py-3 transition-all duration-200 rounded-lg mx-2 max-w-[calc(100%-1rem)]',
              currentScreen === item.id
                ? 'bg-[#2d3449] text-[#00e475]'
                : 'text-slate-400 hover:bg-[#2d3449]/50 hover:translate-x-1'
            )}
          >
            <item.icon className={cn('w-5 h-5', currentScreen === item.id && 'fill-current')} />
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="px-4 mt-auto space-y-4">
        <div className="bg-surface-container-highest/30 p-4 rounded-xl border border-outline-variant/10">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">System Status</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
              Live Data Updating
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              AI Prediction Active
            </div>
          </div>
        </div>
        <div className="flex justify-between px-2 pb-2">
          <button className="text-xs text-slate-500 hover:text-white flex items-center space-x-1">
            <Shield className="w-3 h-3" />
            <span>Privacy</span>
          </button>
          <button className="text-xs text-slate-500 hover:text-white flex items-center space-x-1">
            <HelpCircle className="w-3 h-3" />
            <span>Support</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

const Header = ({
  onStartRecording,
  screen,
  setScreen,
}: {
  onStartRecording: () => void;
  screen: Screen;
  setScreen: (s: Screen) => void;
}) => {
  return (
    <header className="fixed top-0 z-50 w-full bg-[#0b1326]/80 backdrop-blur-xl shadow-[0_20px_40px_rgba(6,14,32,0.4)] flex justify-between items-center px-6 py-4">
      <div className="flex flex-col">
        <div className="text-2xl font-bold tracking-tighter text-[#ff1e56] font-headline">NoiseMap</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold hidden sm:block">
          Real-time Urban Noise Intelligence System
        </div>
      </div>
      <nav className="hidden lg:flex items-center space-x-8">
        {(['home', 'live-map', 'analytics', 'insights'] as Screen[]).map((s) => (
          <button
            key={s}
            onClick={() => setScreen(s)}
            className={cn(
              'pb-1 font-medium transition-all',
              screen === s ? 'text-primary border-b-2 border-primary' : 'text-slate-400 hover:text-white'
            )}
          >
            {s === 'home' ? 'Home' : s === 'live-map' ? 'Live Map' : s === 'analytics' ? 'Analytics' : 'Smart Insights'}
          </button>
        ))}
      </nav>
      <div className="flex items-center space-x-4">
        <div className="hidden sm:flex items-center gap-2 bg-tertiary/10 border border-tertiary/20 px-3 py-1.5 rounded-full">
          <Radio className="w-3 h-3 text-tertiary animate-pulse" />
          <span className="text-[10px] font-bold text-tertiary uppercase tracking-widest">AI Active</span>
        </div>
        <Bell className="w-5 h-5 text-slate-400 hover:text-white cursor-pointer transition-colors" />
        <div className="hidden sm:flex items-center space-x-3 bg-surface-container-highest/40 pl-1 pr-4 py-1 rounded-full group cursor-pointer border border-outline-variant/10">
          <img
            alt="User profile avatar"
            className="w-8 h-8 rounded-full object-cover border border-primary/20"
            src="https://picsum.photos/seed/explorer/100/100"
            referrerPolicy="no-referrer"
          />
          <span className="text-sm font-semibold font-headline tracking-wide uppercase group-hover:text-primary transition-colors">
            Explorer_04
          </span>
        </div>
        <button
          onClick={onStartRecording}
          className="bg-gradient-to-br from-[#ffb2b7] to-[#ff506b] text-white px-5 py-2 rounded-lg font-bold text-sm active:scale-95 duration-150 shadow-lg shadow-primary/20 flex items-center gap-2"
        >
          <Mic className="w-4 h-4" />
          <span className="hidden sm:inline">Measure Noise</span>
        </button>
      </div>
    </header>
  );
};

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg = input;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      // Try rule-based first for instant response
      const ruleResponse = getRuleBasedResponse(userMsg);
      if (ruleResponse) {
        await new Promise((r) => setTimeout(r, 600));
        setMessages((prev) => [...prev, { role: 'model', content: ruleResponse }]);
      } else {
        // Try Gemini API
        const response = await getGeminiResponse(userMsg, messages);
        setMessages((prev) => [...prev, { role: 'model', content: response || 'I could not process that request.' }]);
      }
    } catch {
      // Fallback to generic rule-based
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content:
            "I'm currently operating in offline mode. Based on our latest data: Central London is the noisiest zone (82 dB), West London is quietest (58 dB). Early morning (before 9 AM) is the best time to visit busy areas.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    'Is this area noisy?',
    'Best time to visit?',
    'Health risks?',
  ];

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-[#171f33] border border-white/10 w-80 md:w-96 h-[520px] rounded-2xl shadow-2xl flex flex-col mb-4 overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-[#0b1326] to-[#171f33]">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#00e475] animate-pulse" />
                <span className="font-headline font-bold text-sm uppercase tracking-widest">Sonic Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {messages.length === 0 && (
                <div className="space-y-4 mt-4">
                  <div className="text-center text-slate-400 text-sm">
                    Ask me about urban noise, health impacts, or quiet zones.
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {quickPrompts.map((p) => (
                      <button
                        key={p}
                        onClick={() => { setInput(p); }}
                        className="text-[11px] bg-primary/10 border border-primary/20 text-primary px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-primary to-primary-container text-white rounded-tr-none'
                        : 'bg-[#2d3449] text-slate-200 rounded-tl-none'
                    )}
                  >
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#2d3449] p-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about noise levels..."
                className="flex-1 bg-[#0b1326] border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="bg-primary p-2.5 rounded-xl text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-gradient-to-br from-primary to-primary-container w-14 h-14 rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 hover:scale-110 transition-transform"
      >
        <MessageSquare className="w-6 h-6 text-white" />
      </button>
    </div>
  );
};

const LiveMapScreen = () => {
  const [readings, setReadings] = useState<NoiseReading[]>([]);
  const [stats, setStats] = useState({ avg: 0, max: 0, min: 0, hotspots: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [prediction, setPrediction] = useState<(PredictResult & { lat: number; lng: number }) | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [totalReadings, setTotalReadings] = useState(0);

  useEffect(() => {
    fetchNoiseData()
      .then((data) => {
        setReadings(data.readings);
        setStats(data.stats);
        setTotalReadings(data.count);
      })
      .catch(() => {
        // Use fallback mock data if API not available
        const fallback: NoiseReading[] = [
          { id: 1, lat: 51.5103, lng: -0.1277, db: 82, zone: 'Central', timestamp: new Date().toISOString() },
          { id: 2, lat: 51.5250, lng: -0.0900, db: 65, zone: 'North', timestamp: new Date().toISOString() },
          { id: 3, lat: 51.5000, lng: -0.0500, db: 74, zone: 'East', timestamp: new Date().toISOString() },
          { id: 4, lat: 51.5000, lng: -0.1800, db: 58, zone: 'West', timestamp: new Date().toISOString() },
          { id: 5, lat: 51.4800, lng: -0.1277, db: 69, zone: 'South', timestamp: new Date().toISOString() },
        ];
        setReadings(fallback);
        const avg = Math.round(fallback.reduce((a, b) => a + b.db, 0) / fallback.length);
        setStats({ avg, max: Math.max(...fallback.map(r => r.db)), min: Math.min(...fallback.map(r => r.db)), hotspots: fallback.filter(r => r.db > 70).length });
        setTotalReadings(fallback.length);
      });

    const timer = setTimeout(() => setMapLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const handleMapClick = async (lat: number, lng: number) => {
    setIsPredicting(true);
    try {
      const result = await predictNoise(lat, lng);
      setPrediction({ ...result, lat, lng });
    } catch {
      const predicted = Math.floor(40 + Math.random() * 50);
      setPrediction({
        lat, lng, predicted,
        status: predicted > 75 ? 'dangerous' : predicted > 60 ? 'moderate' : 'safe',
        forecast: Array.from({ length: 6 }, (_, i) => ({
          time: `${String((new Date().getHours() + i + 1) % 24).padStart(2, '0')}:00`,
          predicted: Math.floor(40 + Math.random() * 50),
        })),
      });
    } finally {
      setIsPredicting(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    await new Promise((r) => setTimeout(r, 800));
    setIsSearching(false);
  };

  const noisyZone = readings.reduce((a, b) => (a.db > b.db ? a : b), readings[0] || { zone: 'N/A', db: 0 });
  const quietZone = readings.reduce((a, b) => (a.db < b.db ? a : b), readings[0] || { zone: 'N/A', db: 0 });

  return (
    <div className="flex-1 relative overflow-hidden">
      {/* Loading overlay */}
      <AnimatePresence>
        {mapLoading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[200] bg-[#0b0f19] flex flex-col items-center justify-center gap-4"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Map className="w-6 h-6 text-primary" />
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-white animate-pulse">Loading Acoustic Map</p>
              <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Fetching live sensor data...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaflet Map */}
      {!mapLoading && (
        <div className="absolute inset-0 z-0">
          <MapContainer
            center={[51.505, -0.09]}
            zoom={12}
            style={{ width: '100%', height: '100%', background: '#0b0f19' }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onMapClick={handleMapClick} />
            {readings.map((r) => (
              <CircleMarker
                key={r.id}
                center={[r.lat, r.lng]}
                radius={Math.max(10, (r.db - 40) / 3)}
                pathOptions={{
                  color: getDbColor(r.db),
                  fillColor: getDbColor(r.db),
                  fillOpacity: 0.55,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-center text-xs font-bold">
                    <div className="text-base font-black">{r.db} dB</div>
                    <div style={{ color: getDbColor(r.db) }}>{getDbStatus(r.db)}</div>
                    <div className="text-gray-500 font-normal mt-1">{r.zone} Zone</div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}

      {/* Top bar: AI status */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
        <div className="bg-[#0b0f19]/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-tertiary/30 flex items-center gap-2 shadow-xl">
          <div className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
          <span className="text-[10px] font-bold text-tertiary uppercase tracking-widest">AI Prediction Model Running</span>
        </div>
        {isPredicting && (
          <div className="bg-[#0b0f19]/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-primary/30 flex items-center gap-2">
            <Loader2 className="w-3 h-3 text-primary animate-spin" />
            <span className="text-[10px] font-bold text-primary uppercase">Predicting...</span>
          </div>
        )}
      </div>

      {/* Search bar */}
      <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 w-full max-w-md px-4">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search zones (e.g. 'Quiet parks in London')"
            className="w-full bg-[#171f33]/90 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-3 pr-12 text-sm shadow-2xl focus:ring-2 focus:ring-primary/50 focus:outline-none"
          />
          <button
            onClick={handleSearch}
            disabled={isSearching}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white disabled:opacity-50"
          >
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Left Panel: Stats */}
      <div className="absolute top-28 left-4 z-10 w-56 space-y-3 pointer-events-none">
        <div className="bg-[#171f33]/90 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl pointer-events-auto">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 flex items-center justify-between">
            Live Stats
            <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
          </h3>
          <div className="space-y-2">
            {[
              { label: 'Total Readings', value: totalReadings, color: 'text-white' },
              { label: 'Avg Noise', value: `${stats.avg} dB`, color: 'text-primary' },
              { label: 'Hotspots', value: stats.hotspots, color: 'text-error' },
              { label: 'Noisiest Zone', value: noisyZone?.zone, color: 'text-error' },
              { label: 'Quietest Zone', value: quietZone?.zone, color: 'text-tertiary' },
            ].map((s) => (
              <div key={s.label} className="flex justify-between items-center text-xs">
                <span className="text-slate-500">{s.label}</span>
                <span className={cn('font-bold', s.color)}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="bg-[#171f33]/90 backdrop-blur-xl p-3 rounded-2xl border border-white/10 shadow-2xl pointer-events-auto">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Noise Legend</p>
          <div className="space-y-1.5">
            {[
              { color: '#2dd4bf', label: 'Safe (< 55 dB)' },
              { color: '#facc15', label: 'Moderate (55–65 dB)' },
              { color: '#fb923c', label: 'Elevated (65–75 dB)' },
              { color: '#f87171', label: 'Dangerous (75+ dB)' },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-2 text-[10px] text-slate-300">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: l.color }} />
                {l.label}
              </div>
            ))}
          </div>
          <p className="text-[9px] text-slate-600 mt-2">Click map to predict noise</p>
        </div>
      </div>

      {/* Prediction Panel */}
      <AnimatePresence>
        {prediction && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute top-28 right-4 z-10 w-64"
          >
            <div className="bg-[#171f33]/95 backdrop-blur-xl p-5 rounded-2xl border border-primary/20 shadow-2xl">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-1">Point Prediction</p>
                  <div className="text-3xl font-black" style={{ color: getDbColor(prediction.predicted) }}>
                    {prediction.predicted} dB
                  </div>
                  <div
                    className="text-xs font-bold uppercase mt-1"
                    style={{ color: getDbColor(prediction.predicted) }}
                  >
                    {getDbStatus(prediction.predicted)}
                  </div>
                </div>
                <button onClick={() => setPrediction(null)} className="text-slate-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">6-Hour Forecast</p>
                <div className="flex items-end gap-1 h-16">
                  {prediction.forecast.map((f, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t-sm"
                        style={{
                          height: `${((f.predicted - 30) / 70) * 100}%`,
                          backgroundColor: getDbColor(f.predicted),
                          opacity: 0.7,
                          minHeight: 4,
                        }}
                      />
                      <span className="text-[8px] text-slate-500">{f.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const AnalyticsScreen = () => {
  const [apiStats, setApiStats] = useState<{ avg: number; max: number; min: number; hotspots: number } | null>(null);

  useEffect(() => {
    fetchNoiseData()
      .then((d) => setApiStats(d.stats))
      .catch(() => setApiStats({ avg: 72, max: 88, min: 45, hotspots: 3 }));
  }, []);

  const peakHour = HOURLY_DATA.reduce((a, b) => (a.level > b.level ? a : b));
  const quietHour = HOURLY_DATA.reduce((a, b) => (a.level < b.level ? a : b));

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-8 bg-background/50 no-scrollbar">
      <div className="max-w-6xl mx-auto space-y-8">
        <header>
          <h1 className="text-4xl font-black font-headline tracking-tighter mb-2 italic">Acoustic Trends</h1>
          <p className="text-slate-400">Real-time and historical noise analysis across all monitored zones.</p>
        </header>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Avg Noise', value: `${apiStats?.avg ?? 72} dB`, icon: Volume2, color: 'text-primary', bg: 'bg-primary/10 border-primary/20' },
            { label: 'Peak Time', value: peakHour.time, icon: TrendingUp, color: 'text-error', bg: 'bg-error/10 border-error/20' },
            { label: 'Noisiest Zone', value: 'Central', icon: AlertTriangle, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
            { label: 'Quietest Zone', value: 'West', icon: VolumeX, color: 'text-tertiary', bg: 'bg-tertiary/10 border-tertiary/20' },
          ].map((card) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn('rounded-2xl border p-5 flex flex-col gap-3', card.bg)}
            >
              <card.icon className={cn('w-5 h-5', card.color)} />
              <div>
                <div className={cn('text-2xl font-black font-headline', card.color)}>{card.value}</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">{card.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Line Chart */}
        <div className="bg-surface-container/40 backdrop-blur-md rounded-3xl border border-white/5 p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-xl font-bold font-headline">Noise Levels Over 24 Hours</h2>
              <p className="text-sm text-slate-500 mt-1">Actual vs AI Forecast</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-primary inline-block rounded" />Actual</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-tertiary inline-block rounded border-dashed" />Forecast</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={HOURLY_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} domain={[40, 95]} />
              <Tooltip
                contentStyle={{ background: '#171f33', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Line type="monotone" dataKey="level" stroke="#22d3ee" strokeWidth={2.5} dot={false} name="Actual" />
              <Line type="monotone" dataKey="forecast" stroke="#2dd4bf" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Forecast" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <div className="bg-surface-container/40 backdrop-blur-md rounded-3xl border border-white/5 p-6">
            <h2 className="text-xl font-bold font-headline mb-1">Zone Comparison</h2>
            <p className="text-sm text-slate-500 mb-6">Average dB by district</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={ZONE_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="zone" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ background: '#171f33', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }}
                />
                <Bar dataKey="level" radius={[6, 6, 0, 0]}>
                  {ZONE_DATA.map((entry, i) => (
                    <Cell key={i} fill={getDbColor(entry.level)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart */}
          <div className="bg-surface-container/40 backdrop-blur-md rounded-3xl border border-white/5 p-6">
            <h2 className="text-xl font-bold font-headline mb-1">Safety Distribution</h2>
            <p className="text-sm text-slate-500 mb-6">% of zones by risk level</p>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="60%" height={200}>
                <PieChart>
                  <Pie data={DISTRIBUTION_DATA} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value">
                    {DISTRIBUTION_DATA.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#171f33', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {DISTRIBUTION_DATA.map((d) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                    <span className="text-slate-400">{d.name}</span>
                    <span className="font-bold ml-auto">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

const SmartInsightsScreen = () => {
  const insights = [
    {
      type: 'warning',
      title: 'Traffic Congestion Increasing Noise',
      desc: 'AI models detected a 12% spike in road traffic noise during evening rush hours. Central and East zones are most affected.',
      rec: 'Avoid Central zone between 5–7 PM',
    },
    {
      type: 'info',
      title: 'Evenings Are Peak Noise Times',
      desc: 'Noise levels peak at 88 dB between 5–7 PM daily. This pattern correlates with traffic volume and construction activity.',
      rec: 'Best visits: before 9 AM or after 9 PM',
    },
    {
      type: 'success',
      title: 'West London: Quietest Zone',
      desc: 'West London consistently records the lowest noise (avg 58 dB). Green spaces and low traffic density are contributing factors.',
      rec: 'Ideal for noise-sensitive activities',
    },
    {
      type: 'neutral',
      title: 'Tuesday Morning Pattern Detected',
      desc: 'Neural network identified a consistent 4 dB increase every Tuesday morning, correlated with local waste management schedules.',
      rec: 'Plan accordingly on Tuesday mornings',
    },
    {
      type: 'warning',
      title: 'Construction Hotspot: Piccadilly',
      desc: 'Ongoing construction near Piccadilly Circus is raising local dB levels to 82+ dB. Expected to persist for 3 more weeks.',
      rec: 'Use alternate routes through Covent Garden',
    },
    {
      type: 'success',
      title: 'Early Morning: Quietest Period',
      desc: 'Between 4–6 AM, city-wide noise drops to 43–50 dB. This is the most acoustically healthy time to commute.',
      rec: 'Early morning exercise recommended',
    },
  ];

  const typeConfig: Record<string, { color: string; bg: string; border: string; icon: React.ElementType }> = {
    warning: { color: 'text-error', bg: 'bg-error/5', border: 'border-error/20', icon: AlertTriangle },
    info: { color: 'text-primary', bg: 'bg-primary/5', border: 'border-primary/20', icon: Activity },
    success: { color: 'text-tertiary', bg: 'bg-tertiary/5', border: 'border-tertiary/20', icon: CheckCircle2 },
    neutral: { color: 'text-secondary', bg: 'bg-secondary/5', border: 'border-secondary/20', icon: Zap },
  };

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-10 bg-background/50 no-scrollbar">
      <div className="max-w-5xl mx-auto space-y-10">
        <header>
          <h1 className="text-4xl font-black font-headline tracking-tighter mb-2 italic">Smart Insights</h1>
          <p className="text-slate-400">AI-powered recommendations and pattern detection for your urban environment.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {insights.map((insight, i) => {
            const cfg = typeConfig[insight.type];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={cn('p-6 rounded-3xl border flex flex-col gap-4 hover:-translate-y-1 transition-all duration-300', cfg.bg, cfg.border)}
              >
                <div className="flex justify-between items-start">
                  <div className={cn('p-3 rounded-2xl bg-white/5', cfg.color)}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">AI Detected</span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold font-headline">{insight.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{insight.desc}</p>
                </div>
                <div className={cn('flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-white/5', cfg.color)}>
                  <ArrowRight className="w-3 h-3" />
                  {insight.rec}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Weekly Pattern */}
        <div className="bg-surface-container/40 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-5">
              <div className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary">
                Advanced Pattern Detection
              </div>
              <h2 className="text-2xl font-black font-headline tracking-tight">Weekly Sonic Footprint</h2>
              <p className="text-slate-400 leading-relaxed text-sm">
                Our neural network identified a consistent 4 dB increase every Tuesday morning, correlated with local
                waste management schedules and market activity.
              </p>
              <div className="flex gap-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Confidence</span>
                  <span className="text-xl font-black">94.2%</span>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Impact</span>
                  <span className="text-xl font-black text-error">High</span>
                </div>
              </div>
            </div>
            <div className="bg-surface-container-highest/30 p-5 rounded-3xl border border-white/5">
              <div className="flex items-end justify-between gap-2 h-28">
                {[40, 80, 50, 60, 45, 55, 42].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ delay: i * 0.1 }}
                      className={cn('w-full rounded-t-lg', i === 1 ? 'bg-error' : 'bg-primary/40')}
                    />
                    <span className="text-[9px] font-bold text-slate-500">
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

const RecordingScreen = ({ onFinish }: { onFinish: () => void }) => {
  const [db, setDb] = useState<number>(0);
  const [isListening, setIsListening] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [peak, setPeak] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const startMic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      setIsListening(true);

      const update = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const scaled = Math.min(110, Math.max(20, 20 + avg * 0.7));
        setDb(Math.round(scaled * 10) / 10);
        setPeak((p) => Math.max(p, Math.round(scaled * 10) / 10));
        setHistory((h) => [...h.slice(-19), Math.round(scaled)]);
        animFrameRef.current = requestAnimationFrame(update);
      };
      update();
    } catch {
      setPermissionDenied(true);
    }
  }, []);

  const stopMic = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    audioContextRef.current?.close();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setIsListening(false);
  }, []);

  useEffect(() => {
    startMic();
    return () => stopMic();
  }, [startMic, stopMic]);

  const handleSave = async () => {
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            await recordNoise(pos.coords.latitude, pos.coords.longitude, Math.round(db));
          },
          async () => {
            await recordNoise(51.505, -0.09, Math.round(db));
          }
        );
      } else {
        await recordNoise(51.505, -0.09, Math.round(db));
      }
    } catch {
      // silent
    }
    onFinish();
  };

  return (
    <section className="flex-1 overflow-y-auto flex flex-col items-center justify-center p-6 md:p-12 relative bg-background/50">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-error/5 rounded-full blur-[100px]" />
      </div>

      <div className="z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col items-center space-y-8">
          {/* Main meter */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center"
          >
            <div
              className="absolute inset-0 rounded-full animate-ping"
              style={{ backgroundColor: `${getDbColor(db)}10`, animationDuration: '2s' }}
            />
            <div className="absolute inset-4 rounded-full border-4 border-dashed border-primary/20 animate-[spin_20s_linear_infinite]" />
            <div className="relative w-full h-full rounded-full border-[10px] border-surface-container-highest flex flex-col items-center justify-center shadow-2xl bg-[#0b1326]/60 backdrop-blur-sm overflow-hidden">
              {/* Waveform */}
              <div className="absolute inset-0 flex items-center justify-center gap-0.5 px-4 opacity-30">
                {history.length > 0
                  ? history.map((h, i) => (
                      <motion.div
                        key={i}
                        animate={{ height: `${Math.max(5, (h / 110) * 100)}%` }}
                        className="flex-1 rounded-full"
                        style={{ backgroundColor: getDbColor(h) }}
                      />
                    ))
                  : Array.from({ length: 20 }).map((_, i) => (
                      <motion.div
                        key={i}
                        animate={{ height: ['20%', '60%', '20%'] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.05 }}
                        className="flex-1 bg-primary rounded-full"
                      />
                    ))}
              </div>

              <div className="text-center z-10 space-y-1">
                <div className="text-[10px] font-bold tracking-[0.2em] text-primary/60 uppercase">
                  {isListening ? 'Live Monitoring' : 'Microphone Off'}
                </div>
                <div
                  className="text-6xl md:text-7xl font-black font-headline tracking-tighter"
                  style={{ color: isListening ? getDbColor(db) : '#64748b' }}
                >
                  {isListening ? db.toFixed(1) : '--'}
                </div>
                <div className="text-base font-medium text-slate-400">decibels (dB)</div>
                <div
                  className={cn(
                    'mt-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border transition-colors duration-500',
                    db > 65
                      ? 'bg-error/20 text-error border-error/30'
                      : 'bg-tertiary/20 text-tertiary border-tertiary/30'
                  )}
                >
                  {isListening ? (db > 65 ? '⚠️ High Noise — Health Risk' : '✅ Safe Noise Level') : 'Waiting for mic...'}
                </div>
              </div>
            </div>
          </motion.div>

          {permissionDenied && (
            <div className="bg-error/10 border border-error/20 text-error text-sm px-5 py-3 rounded-2xl text-center max-w-xs">
              Microphone access denied. Please allow mic access in your browser and refresh.
            </div>
          )}

          <div className="flex items-center gap-4">
            <button
              onClick={isListening ? stopMic : startMic}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all',
                isListening
                  ? 'bg-error/20 text-error border border-error/30 hover:bg-error/30'
                  : 'bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30'
              )}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isListening ? 'Stop' : 'Start'} Microphone
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {db > 65 && isListening && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-[#2d3449]/60 backdrop-blur-xl rounded-xl p-5 border-l-4 border-error"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-error text-sm">65 dB Limit Exceeded</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Prolonged exposure above 65 dB is linked to sleep disruption, stress, and long-term hypertension.
                    Move to a quieter area.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Current</span>
              <span className="text-2xl font-black" style={{ color: getDbColor(db) }}>{isListening ? db.toFixed(1) : '--'} dB</span>
            </div>
            <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Peak</span>
              <span className="text-2xl font-black" style={{ color: getDbColor(peak) }}>{peak > 0 ? `${peak.toFixed(1)} dB` : '--'}</span>
            </div>
          </div>

          <div className="bg-surface-container/60 rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Noise Guide</p>
            {[
              { range: '< 55 dB', label: 'Safe — No health risk', color: '#2dd4bf' },
              { range: '55–65 dB', label: 'Moderate — Caution', color: '#facc15' },
              { range: '65–75 dB', label: 'Elevated — Health risk', color: '#fb923c' },
              { range: '75+ dB', label: 'Dangerous — Take action', color: '#f87171' },
            ].map((g) => (
              <div key={g.range} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                <span className="text-slate-500 w-20 shrink-0">{g.range}</span>
                <span className="text-slate-300">{g.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <button
              onClick={handleSave}
              className="w-full bg-gradient-to-r from-[#ffb2b7] to-[#ff506b] text-white font-bold py-3.5 rounded-xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save & Pin to Map
            </button>
            <button
              onClick={onFinish}
              className="w-full bg-surface-container-highest border border-outline-variant/30 text-slate-300 font-bold py-3.5 rounded-xl hover:bg-surface-container transition-all flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Discard
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const HomeScreen = ({ setScreen }: { setScreen: (s: Screen) => void }) => {
  const [stats, setStats] = useState({ avg: 72, hotspots: 3, totalReadings: 8 });

  useEffect(() => {
    fetchNoiseData()
      .then((d) => setStats({ avg: d.stats.avg, hotspots: d.stats.hotspots, totalReadings: d.count }))
      .catch(() => {});
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] relative no-scrollbar">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/8 rounded-full blur-[150px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-tertiary/8 rounded-full blur-[150px] pointer-events-none animate-pulse" />

      <div className="max-w-6xl mx-auto px-6 py-16 space-y-16">
        {/* Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center min-h-[70vh]">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-primary mb-6">
              <Radio className="w-3 h-3 animate-pulse" />
              Live Data Updating Now
            </div>
            <h1 className="text-7xl md:text-8xl font-black font-headline tracking-tighter mb-6 italic leading-[0.9]">
              Live.<br />
              <span className="text-primary relative">
                Predictive.
                <span className="absolute inset-0 bg-primary/20 blur-2xl -z-10 rounded-full scale-150 opacity-50" />
              </span><br />
              Scalable.
            </h1>
            <p className="text-sm font-bold text-primary uppercase tracking-[0.4em] mb-5">"Predicting noise before you hear it."</p>
            <p className="text-lg text-slate-400 leading-relaxed mb-10 max-w-lg">
              NoiseMap is a real-time urban acoustic intelligence platform. We predict noise pollution, map city soundscapes, and protect public health.
            </p>

            <div className="flex gap-4 mb-10">
              <button
                onClick={() => setScreen('live-map')}
                className="bg-gradient-to-r from-primary to-primary-container text-white px-6 py-3 rounded-xl font-bold text-sm hover:scale-105 transition-all shadow-lg shadow-primary/20 flex items-center gap-2"
              >
                <Map className="w-4 h-4" />
                Open Live Map
              </button>
              <button
                onClick={() => setScreen('analytics')}
                className="bg-white/5 border border-white/10 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-white/10 transition-all flex items-center gap-2"
              >
                <BarChart3 className="w-4 h-4" />
                View Analytics
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { value: `${stats.totalReadings}`, label: 'Live Readings', color: 'text-primary' },
                { value: `${stats.avg} dB`, label: 'City Avg', color: 'text-tertiary' },
                { value: `${stats.hotspots}`, label: 'Hotspots', color: 'text-error' },
              ].map((s) => (
                <div key={s.label} className="bg-surface-container/40 p-5 rounded-2xl border border-white/5 text-center hover:border-primary/20 transition-colors">
                  <div className={cn('text-3xl font-black font-headline', s.color)}>{s.value}</div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="bg-[#171f33]/60 backdrop-blur-xl p-10 rounded-[3rem] border border-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.5)] relative overflow-hidden group"
          >
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-700" />
            <h3 className="text-2xl font-bold font-headline mb-8 tracking-tight">Who is this for?</h3>
            <ul className="space-y-8">
              {[
                { title: 'Daily Commuters', desc: 'Find the quietest routes and protect your hearing during peak hours.', color: 'bg-primary/20', iconColor: 'text-primary' },
                { title: 'City Planners', desc: 'Data-driven insights for acoustic barrier placement and traffic regulation.', color: 'bg-tertiary/20', iconColor: 'text-tertiary' },
                { title: 'Health-Conscious Citizens', desc: 'Monitor exposure and understand the long-term health impacts of urban noise.', color: 'bg-secondary/20', iconColor: 'text-secondary' },
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-5 group/item">
                  <div className={cn('w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-1 group-hover/item:rotate-6 transition-transform', item.color)}>
                    <CheckCircle2 className={cn('w-5 h-5', item.iconColor)} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white mb-1 group-hover/item:text-primary transition-colors">{item.title}</p>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* System indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { icon: Activity, title: 'Live Data Updating', desc: 'Sensor network feeds data every 30 seconds from active monitoring nodes', color: 'text-tertiary', bg: 'bg-tertiary/10 border-tertiary/20', dot: 'bg-tertiary' },
            { icon: Zap, title: 'AI Prediction Active', desc: '98.2% accuracy model predicting noise levels up to 6 hours in advance', color: 'text-primary', bg: 'bg-primary/10 border-primary/20', dot: 'bg-primary' },
            { icon: Download, title: 'Processing 1.2k nodes/sec', desc: 'Distributed acoustic intelligence network with global coverage', color: 'text-secondary', bg: 'bg-secondary/10 border-secondary/20', dot: 'bg-secondary' },
          ].map((s) => (
            <div key={s.title} className={cn('rounded-2xl border p-6 flex gap-4', s.bg)}>
              <div className={cn('p-3 rounded-xl bg-white/5 h-fit', s.color)}>
                <s.icon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse', s.dot)} />
                  <h4 className={cn('text-sm font-bold', s.color)}>{s.title}</h4>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  return (
    <div className="bg-background text-on-background font-body selection:bg-primary/30 min-h-screen flex flex-col overflow-hidden">
      <Header onStartRecording={() => setScreen('recording')} screen={screen} setScreen={setScreen} />

      <div className="flex flex-1 pt-[72px] overflow-hidden h-screen">
        <Sidebar currentScreen={screen} setScreen={setScreen} />

        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex overflow-hidden"
          >
            {screen === 'home' && <HomeScreen setScreen={setScreen} />}
            {screen === 'live-map' && <LiveMapScreen />}
            {screen === 'analytics' && <AnalyticsScreen />}
            {screen === 'insights' && <SmartInsightsScreen />}
            {screen === 'recording' && <RecordingScreen onFinish={() => setScreen('live-map')} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <Chatbot />

      {/* Mobile Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#171f33]/95 backdrop-blur-lg h-20 flex items-center justify-around px-4 z-50 border-t border-white/5">
        <button onClick={() => setScreen('home')} className={cn('flex flex-col items-center gap-1', screen === 'home' ? 'text-primary' : 'text-slate-500')}>
          <Home className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase">Home</span>
        </button>
        <button onClick={() => setScreen('live-map')} className={cn('flex flex-col items-center gap-1', screen === 'live-map' ? 'text-tertiary' : 'text-slate-500')}>
          <Map className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase">Map</span>
        </button>
        <div className="relative -top-5">
          <button
            onClick={() => setScreen('recording')}
            className="w-14 h-14 bg-gradient-to-br from-[#ff1e56] to-[#ff506b] rounded-full flex items-center justify-center shadow-[0_10px_20px_rgba(255,30,86,0.4)] border-4 border-background"
          >
            <Mic className="w-6 h-6 text-white" />
          </button>
        </div>
        <button onClick={() => setScreen('analytics')} className={cn('flex flex-col items-center gap-1', screen === 'analytics' ? 'text-tertiary' : 'text-slate-500')}>
          <BarChart3 className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase">Trends</span>
        </button>
        <button onClick={() => setScreen('insights')} className={cn('flex flex-col items-center gap-1', screen === 'insights' ? 'text-primary' : 'text-slate-500')}>
          <Heart className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase">Insights</span>
        </button>
      </nav>
    </div>
  );
}
