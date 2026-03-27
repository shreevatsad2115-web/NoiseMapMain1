import React, { useState, useEffect, useRef } from 'react';
import { 
  Map, 
  BarChart3, 
  Heart, 
  Home,
  Settings, 
  Mic, 
  Bell, 
  Search, 
  Navigation, 
  Plus, 
  Minus, 
  Layers, 
  Shield, 
  HelpCircle, 
  ArrowRight, 
  CheckCircle2, 
  Maximize2,
  Trash2,
  Save,
  AlertTriangle,
  TrendingUp,
  Download,
  ExternalLink,
  MessageSquare,
  X,
  Send,
  Image as ImageIcon,
  Loader2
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
  Cell 
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import { getGeminiResponse, searchUrbanZones, generateSonicImage, getSmartInsights } from './lib/gemini';
import { cn } from './lib/utils';

// --- Types ---
type Screen = 'home' | 'live-map' | 'analytics' | 'insights' | 'recording';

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
  { time: '20:00', level: 70, fontcast: 72 },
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

const FORECAST_DATA = [
  { time: '22:00', predicted: 60 },
  { time: '23:00', predicted: 55 },
  { time: '00:00', predicted: 50 },
  { time: '01:00', predicted: 48 },
  { time: '02:00', predicted: 45 },
  { time: '03:00', predicted: 44 },
];

const MICRO_SEGMENTS = [
  { id: 'PX-742-N', mean: 74.2, reliability: 98.2, status: 'CRITICAL', color: '#ff1e56' },
  { id: 'PX-118-S', mean: 58.1, reliability: 94.5, status: 'ELEVATED', color: '#ffb2b7' },
  { id: 'PX-909-W', mean: 42.0, reliability: 89.1, status: 'OPTIMAL', color: '#00e475' },
  { id: 'PX-332-E', mean: 62.5, reliability: 96.7, status: 'MODERATE', color: '#ffb2b7' },
];

// --- Components ---

const Sidebar = ({ currentScreen, setScreen }: { currentScreen: Screen, setScreen: (s: Screen) => void }) => {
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
          <span className="w-2 h-2 rounded-full bg-tertiary mr-2 animate-pulse"></span>
          68dB - High Activity
        </div>
      </div>
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => item.id !== 'settings' && setScreen(item.id as Screen)}
            className={cn(
              "w-full flex items-center space-x-4 px-6 py-3 transition-all duration-200 rounded-lg mx-2 max-w-[calc(100%-1rem)]",
              currentScreen === item.id 
                ? "bg-[#2d3449] text-[#00e475]" 
                : "text-slate-400 hover:bg-[#2d3449]/50 hover:translate-x-1"
            )}
          >
            <item.icon className={cn("w-5 h-5", currentScreen === item.id && "fill-current")} />
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>
      <div className="px-4 mt-auto space-y-4">
        <div className="bg-surface-container-highest/30 p-4 rounded-xl border border-outline-variant/10">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">Quarterly Report</p>
          <button className="w-full text-xs font-bold py-2 bg-surface-container-highest text-primary rounded-lg border border-primary/20 hover:bg-primary/10 transition-colors">
            View WHO Report
          </button>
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

const Header = ({ onStartRecording, screen, setScreen }: { onStartRecording: () => void, screen: Screen, setScreen: (s: Screen) => void }) => {
  return (
    <header className="fixed top-0 z-50 w-full bg-[#0b1326]/60 backdrop-blur-xl shadow-[0_20px_40px_rgba(6,14,32,0.4)] flex justify-between items-center px-6 py-4">
      <div className="flex flex-col">
        <div className="text-2xl font-bold tracking-tighter text-[#ff1e56] font-headline">NoiseMap</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold hidden sm:block">Real-time Urban Noise Intelligence System</div>
      </div>
      <nav className="hidden lg:flex items-center space-x-8">
        <button 
          onClick={() => setScreen('home')}
          className={cn("pb-1 font-medium transition-all", screen === 'home' ? "text-primary border-b-2 border-primary" : "text-slate-400 hover:text-white")}
        >
          Home
        </button>
        <button 
          onClick={() => setScreen('live-map')}
          className={cn("pb-1 font-medium transition-all", screen === 'live-map' ? "text-primary border-b-2 border-primary" : "text-slate-400 hover:text-white")}
        >
          Live Map
        </button>
        <button 
          onClick={() => setScreen('analytics')}
          className={cn("pb-1 font-medium transition-all", screen === 'analytics' ? "text-primary border-b-2 border-primary" : "text-slate-400 hover:text-white")}
        >
          Analytics
        </button>
        <button 
          onClick={() => setScreen('insights')}
          className={cn("pb-1 font-medium transition-all", screen === 'insights' ? "text-primary border-b-2 border-primary" : "text-slate-400 hover:text-white")}
        >
          Smart Insights
        </button>
      </nav>
      <div className="flex items-center space-x-6">
        <Bell className="w-5 h-5 text-slate-400 hover:text-white cursor-pointer transition-colors" />
        <div className="hidden sm:flex items-center space-x-3 bg-surface-container-highest/40 pl-1 pr-4 py-1 rounded-full group cursor-pointer border border-outline-variant/10">
          <img 
            alt="User profile avatar" 
            className="w-8 h-8 rounded-full object-cover border border-primary/20" 
            src="https://picsum.photos/seed/explorer/100/100"
            referrerPolicy="no-referrer"
          />
          <span className="text-sm font-semibold font-headline tracking-wide uppercase group-hover:text-primary transition-colors">Explorer_04</span>
        </div>
        <button 
          onClick={onStartRecording}
          className="bg-gradient-to-br from-[#ffb2b7] to-[#ff506b] text-white px-5 py-2 rounded-lg font-bold text-sm active:scale-95 duration-150 shadow-lg shadow-primary/20"
        >
          Measure Noise Around You
        </button>
      </div>
    </header>
  );
};

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'model', content: string }[]>([]);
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
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      if (userMsg.toLowerCase().includes('generate image') || userMsg.toLowerCase().includes('show me a picture')) {
        const imageUrl = await generateSonicImage(userMsg);
        if (imageUrl) {
          setMessages(prev => [...prev, { role: 'model', content: `Here is a sonic visualization based on your request: \n\n![Generated Image](${imageUrl})` }]);
        } else {
          setMessages(prev => [...prev, { role: 'model', content: "I couldn't generate an image at this time." }]);
        }
      } else {
        const response = await getGeminiResponse(userMsg, messages);
        setMessages(prev => [...prev, { role: 'model', content: response }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-[#171f33] border border-white/10 w-80 md:w-96 h-[500px] rounded-2xl shadow-2xl flex flex-col mb-4 overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#0b1326]/50">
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
                <div className="text-center text-slate-500 text-sm mt-10">
                  Ask me anything about urban noise, health impacts, or sonic data.
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[80%] p-3 rounded-2xl text-sm",
                    msg.role === 'user' 
                      ? "bg-primary text-white rounded-tr-none" 
                      : "bg-surface-container-highest text-on-surface rounded-tl-none"
                  )}>
                    <div className="markdown-body prose prose-invert prose-sm">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-surface-container-highest p-3 rounded-2xl rounded-tl-none">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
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
                placeholder="Type a message..."
                className="flex-1 bg-[#0b1326] border-none rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-primary"
              />
              <button 
                onClick={handleSend}
                disabled={isLoading}
                className="bg-primary p-2 rounded-xl text-white hover:opacity-90 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="bg-primary w-14 h-14 rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 hover:scale-105 transition-transform"
      >
        <MessageSquare className="w-6 h-6 text-white" />
      </button>
    </div>
  );
};

const LiveMapScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any>(null);
  const [mapPopup, setMapPopup] = useState<{ x: number, y: number, db: number } | null>(null);
  const [isMapLoading, setIsMapLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsMapLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const result = await searchUrbanZones(searchQuery);
      setSearchResults(result);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleMapClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // Generate a random but plausible dB value for the clicked area
    const predictedDb = Math.floor(Math.random() * (85 - 40) + 40);
    setMapPopup({ x, y, db: predictedDb });
    
    // Auto-close popup after 3 seconds
    setTimeout(() => setMapPopup(null), 3000);
  };

  return (
    <div className="flex-1 relative overflow-hidden bg-surface-container-lowest">
      {/* Map Loading Overlay */}
      <AnimatePresence>
        {isMapLoading && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[60] bg-[#0b0f19] flex flex-col items-center justify-center gap-4"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Map className="w-6 h-6 text-primary" />
              </div>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-black uppercase tracking-[0.3em] text-white animate-pulse">Initializing Neural Grid</span>
              <span className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Fetching Global Acoustic Data...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-0 z-0 cursor-crosshair" onClick={handleMapClick}>
        <img 
          alt="London city map overview" 
          className="w-full h-full object-cover grayscale opacity-40 pointer-events-none" 
          src="https://picsum.photos/seed/london-map/1920/1080"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,30,86,0.4)_0%,transparent_40%),radial-gradient(circle_at_70%_60%,rgba(255,178,183,0.3)_0%,transparent_35%),radial-gradient(circle_at_50%_20%,rgba(0,228,117,0.2)_0%,transparent_30%)] pointer-events-none" />
      </div>

      {/* Map Popup */}
      <AnimatePresence>
        {mapPopup && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{ left: mapPopup.x, top: mapPopup.y }}
            className="absolute z-30 -translate-x-1/2 -translate-y-full mb-4 bg-[#171f33] border border-primary/30 p-3 rounded-xl shadow-2xl pointer-events-none"
          >
            <div className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">Point Analysis</div>
            <div className="text-lg font-black font-headline">Predicted Noise: {mapPopup.db} dB</div>
            <div className={cn(
              "text-[10px] font-bold uppercase tracking-widest",
              mapPopup.db > 65 ? "text-error" : mapPopup.db > 55 ? "text-primary" : "text-tertiary"
            )}>
              Status: {mapPopup.db > 65 ? "Dangerous" : mapPopup.db > 55 ? "Moderate" : "Safe"}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Status */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2">
        <div className="bg-[#0b0f19]/80 backdrop-blur-md px-4 py-1.5 rounded-full border border-tertiary/30 flex items-center gap-2 shadow-xl">
          <div className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
          <span className="text-[10px] font-bold text-tertiary uppercase tracking-widest">🤖 AI Prediction Model Running</span>
        </div>
        <div className="text-[9px] text-slate-500 font-medium uppercase tracking-tighter">Processing 1.2k nodes/sec</div>
      </div>

      {/* Live Data Feed (Scalability Flex) */}
      <div className="absolute bottom-6 left-6 z-10 w-64 hidden xl:block">
        <div className="bg-[#171f33]/60 backdrop-blur-xl p-4 rounded-2xl border border-white/5 shadow-2xl">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary">Live Ingestion</span>
            <span className="text-[9px] text-slate-500 font-mono">v2.4.0-stable</span>
          </div>
          <div className="space-y-2 h-32 overflow-hidden relative">
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#171f33] to-transparent z-10" />
            <motion.div 
              animate={{ y: [0, -200] }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="space-y-2"
            >
              {[...Array(20)].map((_, i) => (
                <div key={i} className="flex items-center justify-between text-[9px] font-mono text-slate-400 border-b border-white/5 pb-1">
                  <span>PKT_{Math.floor(Math.random() * 9999)}</span>
                  <span className="text-tertiary">{Math.floor(Math.random() * 100)}dB</span>
                  <span className="text-slate-600">0.0{Math.floor(Math.random() * 9)}s</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-md px-4">
        <div className="relative group">
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search urban zones (e.g., 'Quiet parks in London')"
            className="w-full bg-[#171f33]/80 backdrop-blur-xl border border-white/10 rounded-2xl px-6 py-4 pr-12 text-sm shadow-2xl focus:ring-2 focus:ring-primary/50 transition-all"
          />
          <button 
            onClick={handleSearch}
            disabled={isSearching}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white disabled:opacity-50"
          >
            {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
          </button>
        </div>

        <AnimatePresence>
          {searchResults && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-4 bg-[#171f33]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl max-h-60 overflow-y-auto no-scrollbar"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-xs font-bold text-primary uppercase tracking-widest">Zone Insights</h3>
                <button onClick={() => setSearchResults(null)} className="text-slate-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-4">{searchResults.text}</p>
              {searchResults.grounding && (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Sources</p>
                  {searchResults.grounding.map((chunk: any, i: number) => (
                    chunk.web && (
                      <a 
                        key={i} 
                        href={chunk.web.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-xs text-tertiary hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {chunk.web.title}
                      </a>
                    )
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <section className="absolute top-6 left-6 w-80 z-10 space-y-6 pointer-events-none">
        <div className="bg-[#2d3449]/60 backdrop-blur-xl p-6 rounded-2xl shadow-2xl border border-white/5 pointer-events-auto">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#ff1e56] mb-6 flex items-center justify-between">
            Live Insights
            <span className="inline-block w-2 h-2 rounded-full bg-error animate-pulse"></span>
          </h2>
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Trending Hotspots</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between group">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-on-surface">Piccadilly Circus</span>
                    <span className="text-[10px] text-slate-500">Construction Activity</span>
                  </div>
                  <span className="px-2 py-1 rounded-md bg-error-container text-on-error-container text-[10px] font-black">84dB</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-on-surface">Waterloo Station</span>
                    <span className="text-[10px] text-slate-500">Commuter Peak</span>
                  </div>
                  <span className="px-2 py-1 rounded-md bg-secondary-container text-on-secondary-container text-[10px] font-black">71dB</span>
                </div>
              </div>
            </div>
            
            {/* Mini Stats Panel */}
            <div className="bg-[#171f33]/50 p-4 rounded-xl border border-white/5 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400">📍 Readings</span>
                <span className="text-white">124</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400">🔥 Hotspots</span>
                <span className="text-error">8</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400">📉 Avg Noise</span>
                <span className="text-primary">61 dB</span>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Recent Reports</p>
              <div className="flex -space-x-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-surface bg-surface-container overflow-hidden">
                    <img alt="User avatar" src={`https://picsum.photos/seed/user${i}/100/100`} referrerPolicy="no-referrer" />
                  </div>
                ))}
                <div className="w-8 h-8 rounded-full border-2 border-surface bg-surface-container flex items-center justify-center text-[10px] font-bold text-slate-300">
                  +12
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">12 volunteers contributing live data in this sector.</p>
            </div>
          </div>
        </div>

        <div className="bg-[#2d3449]/60 backdrop-blur-xl p-6 rounded-2xl shadow-2xl border border-white/5 pointer-events-auto">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#00e475] mb-3">Weekly Digest</p>
          <div className="flex items-end justify-between gap-1 h-12">
            {[40, 65, 100, 35, 55, 45, 60].map((h, i) => (
              <div key={i} className={cn("w-full rounded-t-sm", i === 2 ? "bg-[#ffb2b7]" : "bg-[#00e475]/20")} style={{ height: `${h}%` }}></div>
            ))}
          </div>
          <p className="text-xs text-on-surface-variant mt-3">Noise levels are <span className="text-[#00e475] font-bold">12% lower</span> than last week.</p>
        </div>
      </section>

      <section className="absolute bottom-6 right-6 z-10 pointer-events-auto">
        <div className="bg-[#2d3449]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 shadow-2xl min-w-[220px]">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-4">Acoustic Safety Guide</p>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded-full bg-[#00e475] shadow-[0_0_12px_rgba(0,228,117,0.6)]"></div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Safe</span>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest">&lt;55 dB</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded-full bg-[#ffb2b7] shadow-[0_0_12px_rgba(255,178,183,0.4)]"></div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Moderate</span>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest">55-65 dB</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded-full bg-[#ff1e56] shadow-[0_0_12px_rgba(255,30,86,0.6)]"></div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Dangerous</span>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest">&gt;65 dB</span>
              </div>
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-white/5">
            <p className="text-[9px] text-slate-500 italic leading-tight">Instant safety classification for urban environments.</p>
          </div>
        </div>
      </section>

      <section className="absolute top-6 right-6 z-10 flex flex-col gap-3 pointer-events-auto">
        {[Navigation, Plus, Minus, Layers].map((Icon, i) => (
          <button key={i} className="w-10 h-10 bg-[#2d3449]/60 backdrop-blur-xl flex items-center justify-center rounded-lg border border-white/5 text-slate-300 hover:text-white transition-all">
            <Icon className="w-5 h-5" />
          </button>
        ))}
      </section>
    </div>
  );
};

const AnalyticsScreen = () => {
  const [timeRange, setTimeRange] = useState(12);
  const [feedback, setFeedback] = useState<null | 'helpful' | 'not-helpful'>(null);

  const stats = [
    { label: 'Average Noise Level', value: '64.2', unit: 'dB', icon: BarChart3, color: 'text-primary' },
    { label: 'Peak Noise Time', value: '18:00', unit: 'PM', icon: TrendingUp, color: 'text-error' },
    { label: 'Quietest Zone', value: 'West', unit: 'Sector', icon: Shield, color: 'text-success' },
    { label: 'Noisiest Zone', value: 'Central', unit: 'Sector', icon: AlertTriangle, color: 'text-error' },
  ];

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-8 bg-background/50 no-scrollbar">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-surface-container/40 backdrop-blur-md p-6 rounded-3xl border border-white/5 hover:border-primary/20 transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={cn("p-3 rounded-2xl bg-white/5", stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black font-headline tracking-tighter">{stat.value}</span>
              <span className="text-sm font-medium text-slate-500">{stat.unit}</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Chart: 24h Trends */}
        <div className="lg:col-span-8 bg-surface-container/40 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h3 className="text-2xl font-black font-headline tracking-tight">Acoustic Temporal Variance</h3>
              <p className="text-xs text-slate-400">24-hour noise level monitoring & AI forecast</p>
            </div>
            <div className="flex bg-surface-container-highest/50 p-1 rounded-xl border border-white/5">
              {[12, 24, 48].map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={cn(
                    "px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all",
                    timeRange === r ? "bg-primary text-on-primary shadow-lg" : "text-slate-400 hover:text-white"
                  )}
                >
                  {r}H
                </button>
              ))}
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={HOURLY_DATA}>
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="time" 
                  stroke="#475569" 
                  fontSize={10} 
                  axisLine={false} 
                  tickLine={false} 
                  dy={10}
                />
                <YAxis 
                  stroke="#475569" 
                  fontSize={10} 
                  axisLine={false} 
                  tickLine={false} 
                  dx={-10}
                  domain={[40, 100]}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '16px', backdropFilter: 'blur(10px)' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="level" 
                  stroke="var(--color-primary)" 
                  strokeWidth={4} 
                  dot={{ r: 4, fill: 'var(--color-primary)', strokeWidth: 2, stroke: '#0f172a' }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="forecast" 
                  stroke="var(--color-secondary)" 
                  strokeWidth={2} 
                  strokeDasharray="5 5"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-6 mt-6 pt-6 border-t border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-3 h-1 bg-primary rounded-full" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">Historical Data</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-1 bg-secondary border-t-2 border-dashed rounded-full" />
              <span className="text-[10px] font-bold text-slate-400 uppercase">AI Forecast</span>
            </div>
          </div>
        </div>

        {/* Side Chart: Distribution */}
        <div className="lg:col-span-4 bg-surface-container/40 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5 flex flex-col">
          <h3 className="text-xl font-black font-headline tracking-tight mb-2">Zone Distribution</h3>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-8">Safety classification across sectors</p>
          <div className="flex-1 min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={DISTRIBUTION_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {DISTRIBUTION_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4">
            {DISTRIBUTION_DATA.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-medium text-slate-300">{item.name}</span>
                </div>
                <span className="text-xs font-bold">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Zone Comparison */}
        <div className="lg:col-span-7 bg-surface-container/40 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5">
          <h3 className="text-xl font-black font-headline tracking-tight mb-6">Cross-Sector Comparison</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ZONE_DATA} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="zone" 
                  type="category" 
                  stroke="#475569" 
                  fontSize={10} 
                  axisLine={false} 
                  tickLine={false} 
                  width={60}
                />
                <Tooltip 
                  cursor={{ fill: '#ffffff05' }}
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                />
                <Bar 
                  dataKey="level" 
                  radius={[0, 10, 10, 0]} 
                  barSize={20}
                >
                  {ZONE_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.level > 75 ? 'var(--color-error)' : entry.level > 60 ? 'var(--color-primary)' : 'var(--color-tertiary)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap Timeline Slider (Simulated) */}
        <div className="lg:col-span-5 bg-surface-container/40 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/5">
          <h3 className="text-xl font-black font-headline tracking-tight mb-2">Heatmap Timeline</h3>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-8">Scrub through temporal noise shifts</p>
          
          <div className="space-y-8">
            <div className="relative h-24 bg-surface-container-highest/30 rounded-2xl overflow-hidden border border-white/5">
              <div className="absolute inset-0 flex items-center justify-around px-4">
                {[...Array(12)].map((_, i) => {
                  const hour = i * 2;
                  // Simple logic to vary height based on "time of day"
                  const baseHeight = hour > 7 && hour < 21 ? 60 : 30;
                  return (
                    <div 
                      key={i} 
                      className="w-4 rounded-full bg-primary/20 transition-all duration-500" 
                      style={{ height: `${baseHeight + Math.random() * 30}%` }}
                    />
                  );
                })}
              </div>
              <motion.div 
                className="absolute top-0 bottom-0 w-1 bg-primary shadow-[0_0_15px_rgba(34,211,238,0.8)] z-10"
                style={{ left: `${(timeRange / 48) * 100}%` }}
              />
            </div>

            <div className="space-y-4">
              <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                <span>00:00</span>
                <span>12:00</span>
                <span>23:59</span>
              </div>
              <input 
                type="range" 
                min="0"
                max="48"
                value={timeRange}
                onChange={(e) => setTimeRange(parseInt(e.target.value))}
                className="w-full h-1.5 bg-surface-container-highest rounded-full appearance-none cursor-pointer accent-primary"
              />
            </div>

            <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Maximize2 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Peak Shift Detected</p>
                  <p className="text-[10px] text-slate-400">Noise peak shifted {Math.floor(timeRange / 2)}m earlier today due to traffic.</p>
                </div>
              </div>
            </div>

            {/* Feedback Feature */}
            <div className="pt-6 border-t border-white/5">
              <p className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-widest">Was this analysis helpful?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setFeedback('helpful')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all",
                    feedback === 'helpful' ? "bg-success text-on-success" : "bg-white/5 text-slate-400 hover:bg-white/10"
                  )}
                >
                  <CheckCircle2 className="w-4 h-4" /> Yes, helpful
                </button>
                <button 
                  onClick={() => setFeedback('not-helpful')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all",
                    feedback === 'not-helpful' ? "bg-error text-on-error" : "bg-white/5 text-slate-400 hover:bg-white/10"
                  )}
                >
                  <X className="w-4 h-4" /> Not really
                </button>
              </div>
              {feedback && (
                <motion.p 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[10px] text-primary mt-3 font-medium"
                >
                  Thank you for your feedback! This helps improve our AI models.
                </motion.p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

const SmartInsightsScreen = () => {
  const [insights, setInsights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      setLoading(true);
      const data = {
        hourly: HOURLY_DATA,
        zones: ZONE_DATA,
        distribution: DISTRIBUTION_DATA
      };
      const result = await getSmartInsights(data);
      if (result && result.length > 0) {
        setInsights(result);
      } else {
        // Fallback
        setInsights([
          {
            title: "Congestion Impact",
            desc: "Traffic congestion in the Central Zone is causing a 15% spike in ambient noise levels between 8 AM and 10 AM.",
            type: "warning"
          },
          {
            title: "Weekly Pattern",
            desc: "Weekends are significantly quieter (avg 52dB) compared to weekdays (avg 68dB), especially in the North Sector.",
            type: "info"
          },
          {
            title: "Optimal Visiting Time",
            desc: "The best time to visit Hyde Park for a quiet experience is before 9 AM or after 8 PM today.",
            type: "success"
          },
          {
            title: "Acoustic Recovery",
            desc: "Nighttime recovery periods are currently optimal for sleep hygiene in the West Sector.",
            type: "neutral"
          }
        ]);
      }
      setLoading(false);
    };
    fetchInsights();
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'warning': return AlertTriangle;
      case 'info': return TrendingUp;
      case 'success': return CheckCircle2;
      default: return Shield;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'warning': return "text-error";
      case 'info': return "text-primary";
      case 'success': return "text-success";
      default: return "text-tertiary";
    }
  };

  const getBg = (type: string) => {
    switch (type) {
      case 'warning': return "bg-error/10";
      case 'info': return "bg-primary/10";
      case 'success': return "bg-success/10";
      default: return "bg-tertiary/10";
    }
  };

  const getBorder = (type: string) => {
    switch (type) {
      case 'warning': return "border-error/20";
      case 'info': return "border-primary/20";
      case 'success': return "border-success/20";
      default: return "border-tertiary/20";
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-6 lg:p-10 space-y-10 bg-background/50 no-scrollbar">
      <div className="max-w-5xl mx-auto space-y-10">
        <header>
          <h1 className="text-4xl font-black font-headline tracking-tighter mb-2 italic">Smart Insights</h1>
          <p className="text-slate-400">AI-powered recommendations and pattern detection for your urban environment.</p>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-48 bg-surface-container/40 animate-pulse rounded-[2.5rem]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {insights.map((insight, i) => {
              const Icon = getIcon(insight.type);
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={cn(
                    "p-8 rounded-[2.5rem] border flex flex-col gap-6 transition-all hover:translate-y-[-4px]",
                    getBg(insight.type), getBorder(insight.type)
                  )}
                >
                  <div className="flex justify-between items-start">
                    <div className={cn("p-4 rounded-2xl bg-white/10", getColor(insight.type))}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-50">AI Generated</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold font-headline">{insight.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{insight.desc}</p>
                  </div>
                  <button className="mt-auto flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:gap-3 transition-all">
                    Learn More <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Pattern Detection Card */}
        <div className="bg-surface-container/40 backdrop-blur-md p-10 rounded-[3rem] border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary">
                Advanced Pattern Detection
              </div>
              <h2 className="text-3xl font-black font-headline tracking-tight">Weekly Sonic Footprint</h2>
              <p className="text-slate-400 leading-relaxed">
                Our neural network has identified a consistent 4dB increase in noise levels every Tuesday morning, likely correlated with local waste management schedules.
              </p>
              <div className="flex gap-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Confidence</span>
                  <span className="text-xl font-black">94.2%</span>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Impact Score</span>
                  <span className="text-xl font-black text-error">High</span>
                </div>
              </div>
            </div>
            <div className="bg-surface-container-highest/30 p-6 rounded-3xl border border-white/5">
              <div className="flex items-end justify-between gap-2 h-32">
                {[40, 45, 80, 50, 60, 45, 40].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      className={cn("w-full rounded-t-xl", i === 2 ? "bg-error" : "bg-primary/40")}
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
  const [db, setDb] = useState(68.5);

  useEffect(() => {
    const interval = setInterval(() => {
      setDb(prev => +(prev + (Math.random() - 0.5) * 4).toFixed(1));
    }, 300);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="flex-1 relative overflow-hidden flex flex-col items-center justify-center p-6 md:p-12">
      <div className="absolute inset-0 z-0 opacity-40 blur-md pointer-events-none">
        <img className="w-full h-full object-cover" src="https://picsum.photos/seed/recording-bg/1200/800" referrerPolicy="no-referrer" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50"></div>
      </div>

      <div className="z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-10">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-72 h-72 md:w-96 md:h-96 flex items-center justify-center"
          >
            <div className="absolute inset-0 rounded-full bg-primary/5 animate-ping duration-[3000ms]"></div>
            <div className="absolute inset-4 rounded-full border-4 border-dashed border-primary/20 animate-[spin_20s_linear_infinite]"></div>
            <div className="relative w-full h-full rounded-full border-[12px] border-surface-container-highest flex flex-col items-center justify-center shadow-2xl shadow-primary/20 bg-[#0b1326]/40 backdrop-blur-sm overflow-hidden">
              {/* Waveform Visualization */}
              <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-20">
                {Array.from({ length: 40 }).map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      height: [
                        `${20 + Math.random() * 60}%`, 
                        `${10 + Math.random() * 40}%`, 
                        `${30 + Math.random() * 70}%`
                      ] 
                    }}
                    transition={{ 
                      duration: 0.5 + Math.random(), 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                    className="w-1 bg-primary rounded-full"
                  />
                ))}
              </div>

              <div className="text-center z-10 space-y-1">
                <div className="text-sm font-bold tracking-[0.2em] text-primary/60 uppercase font-headline">Live Monitoring</div>
                <div className="text-6xl md:text-8xl font-black font-headline tracking-tighter text-white">
                  <span id="dbValue">{db}</span>
                </div>
                <div className="text-xl font-medium text-on-surface-variant font-headline">decibels (dB)</div>
                
                {/* Alert System */}
                <div className={cn(
                  "mt-4 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border transition-colors duration-300",
                  db > 65 ? "bg-error/20 text-error border-error/30" : "bg-tertiary/20 text-tertiary border-tertiary/30"
                )}>
                  <p id="alert">
                    {db > 65 ? "⚠️ High Noise! Health Risk" : "✅ Safe Noise Level"}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-3 bg-surface-container-highest px-6 py-2 rounded-full border border-primary/10">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              <span className="font-headline font-bold text-sm text-primary tracking-widest uppercase">Current Noise Level: <span id="dbValue" className="text-white">{db}</span> dB</span>
              <span className="h-4 w-[1px] bg-outline-variant"></span>
              <span className="text-white font-mono text-sm">00:02:45</span>
            </div>
            <div className="flex items-center gap-2 text-on-surface-variant text-sm bg-surface-container/40 backdrop-blur-md px-4 py-1.5 rounded-lg border border-white/5">
              <Navigation className="w-3 h-3" />
              <span>Current Location: <span className="text-white font-medium">Oxford St, London</span></span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#2d3449]/60 backdrop-blur-xl rounded-xl p-6 border-l-4 border-error shadow-lg">
            <div className="flex items-start gap-4">
              <div className="bg-error-container/20 p-2 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-error" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold font-headline text-error">65dB Limit Exceeded</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Current levels are 3.5dB above recommended residential safety thresholds. Prolonged exposure at this intensity is linked to increased cortisol levels, sleep disruption, and potential long-term hypertension.
                </p>
                <div className="pt-2">
                  <span className="text-[10px] uppercase font-black tracking-widest text-error-container bg-error px-2 py-0.5 rounded">High Risk Zone</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase font-headline">Avg. 5s Window</span>
              <span className="text-2xl font-bold font-headline">67.2 dB</span>
            </div>
            <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase font-headline">Peak Pulse</span>
              <span className="text-2xl font-bold font-headline text-error">74.1 dB</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-4">
            <button 
              onClick={onFinish}
              className="w-full bg-gradient-to-r from-[#ffb2b7] to-[#ff506b] text-white font-headline font-black py-4 rounded-xl shadow-lg shadow-primary-container/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
            >
              <Save className="w-5 h-5" />
              Save & Pin to Map
            </button>
            <button 
              onClick={onFinish}
              className="w-full bg-surface-container-highest border border-outline-variant/30 text-white font-headline font-bold py-4 rounded-xl hover:bg-surface-container transition-all flex items-center justify-center gap-3"
            >
              <Trash2 className="w-5 h-5" />
              Discard Contribution
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const HomeScreen = () => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f19] relative">
      {/* Background Accents */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[150px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-tertiary/10 rounded-full blur-[150px] pointer-events-none animate-pulse" />
      
      <div className="max-w-6xl mx-auto px-6 py-24 min-h-full flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <h1 className="text-7xl md:text-8xl font-black font-headline tracking-tighter mb-8 italic leading-[0.9]">
              Live.<br />
              <span className="text-primary relative">
                Predictive.
                <span className="absolute inset-0 bg-primary/20 blur-2xl -z-10 rounded-full scale-150 opacity-50" />
              </span><br />
              Scalable.
            </h1>
            <p className="text-sm font-bold text-primary uppercase tracking-[0.4em] mb-6">“Predicting noise before you hear it.”</p>
            <p className="text-xl text-slate-400 leading-relaxed mb-12 max-w-lg">
              NoiseMap is the world's first decentralized acoustic intelligence network. We don't just measure noise; we predict it, mapping the urban soundscape to protect public health and optimize city planning.
            </p>
            
            <div className="grid grid-cols-2 gap-8">
              <div className="bg-surface-container/40 backdrop-blur-sm p-8 rounded-[2.5rem] border border-white/5 hover:border-primary/30 transition-all duration-500 group">
                <div className="text-4xl font-black font-headline text-primary mb-2 group-hover:scale-110 transition-transform origin-left">98%</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Model Accuracy</div>
              </div>
              <div className="bg-surface-container/40 backdrop-blur-sm p-8 rounded-[2.5rem] border border-white/5 hover:border-tertiary/30 transition-all duration-500 group">
                <div className="text-4xl font-black font-headline text-tertiary mb-2 group-hover:scale-110 transition-transform origin-left">24/7</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Live Monitoring</div>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="bg-[#171f33]/60 backdrop-blur-xl p-12 rounded-[4rem] border border-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.5)] relative overflow-hidden group"
          >
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-700" />
            <h3 className="text-3xl font-bold font-headline mb-12 tracking-tight">Who is this for?</h3>
            <ul className="space-y-10">
              {[
                { title: 'Daily Commuters', desc: 'Find the quietest routes and protect your hearing during peak hours.', color: 'bg-primary/20', iconColor: 'text-primary' },
                { title: 'City Planners', desc: 'Data-driven insights for acoustic barrier placement and traffic regulation.', color: 'bg-tertiary/20', iconColor: 'text-tertiary' },
                { title: 'Health-Conscious Citizens', desc: 'Monitor exposure levels and understand the long-term health impacts of urban noise.', color: 'bg-secondary/20', iconColor: 'text-secondary' }
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-6 group/item">
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mt-1 transition-all duration-300 group-hover/item:rotate-12 group-hover/item:scale-110", item.color)}>
                    <CheckCircle2 className={cn("w-6 h-6", item.iconColor)} />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white mb-2 group-hover/item:text-primary transition-colors">{item.title}</p>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  return (
    <div className="bg-background text-on-background font-body selection:bg-primary/30 min-h-screen flex flex-col overflow-hidden">
      <Header 
        onStartRecording={() => setScreen('recording')} 
        screen={screen}
        setScreen={setScreen}
      />
      
      <div className="flex flex-1 pt-20 overflow-hidden">
        <Sidebar currentScreen={screen} setScreen={setScreen} />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex overflow-hidden"
          >
            {screen === 'home' && <HomeScreen />}
            {screen === 'live-map' && <LiveMapScreen />}
            {screen === 'analytics' && <AnalyticsScreen />}
            {screen === 'insights' && <SmartInsightsScreen />}
            {screen === 'recording' && <RecordingScreen onFinish={() => setScreen('live-map')} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <Chatbot />

      {/* Mobile Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#171f33]/90 backdrop-blur-lg h-20 flex items-center justify-around px-4 z-50 border-t border-white/5">
        <button onClick={() => setScreen('home')} className={cn("flex flex-col items-center gap-1", screen === 'home' ? "text-primary" : "text-slate-400")}>
          <Home className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Home</span>
        </button>
        <button onClick={() => setScreen('live-map')} className={cn("flex flex-col items-center gap-1", screen === 'live-map' ? "text-[#00e475]" : "text-slate-400")}>
          <Map className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Map</span>
        </button>
        <div className="relative -top-6">
          <button 
            onClick={() => setScreen('recording')}
            className="w-14 h-14 bg-gradient-to-br from-[#ff1e56] to-[#ff506b] rounded-full flex items-center justify-center shadow-[0_10px_20px_rgba(255,30,86,0.4)] border-4 border-background"
          >
            <Mic className="w-6 h-6 text-white" />
          </button>
        </div>
        <button onClick={() => setScreen('analytics')} className={cn("flex flex-col items-center gap-1", screen === 'analytics' ? "text-[#00e475]" : "text-slate-400")}>
          <BarChart3 className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Trends</span>
        </button>
        <button onClick={() => setScreen('insights')} className={cn("flex flex-col items-center gap-1", screen === 'insights' ? "text-primary" : "text-slate-400")}>
          <Heart className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Insights</span>
        </button>
      </nav>
    </div>
  );
}
