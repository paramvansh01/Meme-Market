// Meme scraper service - connects to real backend API
// Falls back to mock data if backend is unreachable
import { initialMemes, mockEvents, MEME_SOURCES } from '../data/mockMemes';

const API_BASE = 'http://localhost:3001/api';
const POLL_INTERVAL = 5000; // 5 seconds
const PRICE_UPDATE_INTERVAL = 3000;

class MemeScraperService {
  constructor() {
    this.memes = [...initialMemes];
    this.events = [...mockEvents];
    this.listeners = new Set();
    this.eventListeners = new Set();
    this.scannerListeners = new Set();
    this.pollInterval = null;
    this.priceInterval = null;
    this.isBackendConnected = false;
    this.lastScrapeCount = 0;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  subscribeEvents(listener) {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  subscribeScanner(listener) {
    this.scannerListeners.add(listener);
    return () => this.scannerListeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn([...this.memes]));
  }

  notifyEvents() {
    this.eventListeners.forEach(fn => fn([...this.events]));
  }

  notifyScanner(data) {
    this.scannerListeners.forEach(fn => fn(data));
  }

  getMemes() {
    return [...this.memes];
  }

  getEvents() {
    return [...this.events];
  }

  getMemeById(id) {
    return this.memes.find(m => m.id === id) || null;
  }

  // Fetch memes from backend
  async fetchMemes() {
    try {
      const res = await fetch(`${API_BASE}/memes`);
      if (!res.ok) throw new Error('Backend error');

      const data = await res.json();
      if (data.memes && data.memes.length > 0) {
        this.memes = data.memes;
        this.isBackendConnected = true;

        // Check if new memes were scraped
        if (data.scrapeCount > this.lastScrapeCount) {
          this.lastScrapeCount = data.scrapeCount;
          this.notifyScanner({
            scanning: false,
            source: null,
            found: null,
            backendConnected: true,
            totalMemes: data.total,
            lastScan: data.lastScan,
          });
        }

        this.notify();
      }
    } catch (err) {
      if (this.isBackendConnected) {
        console.warn('Backend disconnected, falling back to mock data');
        this.isBackendConnected = false;
        this.memes = [...initialMemes];
        this.notify();
      }
    }
  }

  // Fetch events from backend
  async fetchEvents() {
    try {
      const res = await fetch(`${API_BASE}/events`);
      if (!res.ok) throw new Error('Backend error');

      const data = await res.json();
      if (data.events && data.events.length > 0) {
        this.events = data.events;
        this.notifyEvents();
      }
    } catch {
      // Keep existing events on failure
    }
  }

  // Fetch scanner status from backend
  async fetchScannerStatus() {
    try {
      const res = await fetch(`${API_BASE}/scanner/status`);
      if (!res.ok) throw new Error('Backend error');

      const status = await res.json();
      this.notifyScanner({
        scanning: status.scanning,
        source: status.source,
        found: null,
        backendConnected: true,
        totalMemes: status.totalMemes,
        memesFound: status.memesFound,
        lastScan: status.lastScan,
      });
    } catch {
      // Silent fail
    }
  }

  // Add a meme from an event to the market (via backend)
  async addMemeFromEvent(memeData) {
    if (this.isBackendConnected) {
      try {
        const res = await fetch(`${API_BASE}/memes/add-to-market`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            memeId: memeData.id,
            title: memeData.title,
            source: memeData.source,
            image: memeData.image,
            virality: memeData.virality,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          return { success: false, reason: data.reason || data.error };
        }

        // Refresh data
        await this.fetchMemes();
        await this.fetchEvents();
        return { success: true, meme: data.meme };
      } catch (err) {
        return { success: false, reason: err.message };
      }
    }

    // Fallback: local add if backend is down
    return this._localAddMeme(memeData);
  }

  _localAddMeme(memeData) {
    const existing = this.memes.find(m =>
      m.title.toLowerCase() === memeData.title.toLowerCase()
    );
    if (existing) return { success: false, reason: 'Already in market' };

    const yesPrice = parseFloat((0.3 + Math.random() * 0.4).toFixed(2));
    const newMeme = {
      id: `local-${Date.now()}`,
      title: memeData.title,
      description: `Added from ${memeData.source || 'event detection'}`,
      image: memeData.image || '',
      yesPrice,
      noPrice: parseFloat((1 - yesPrice).toFixed(2)),
      volume: Math.floor(Math.random() * 5000) + 500,
      totalShares: Math.floor(Math.random() * 10000) + 1000,
      priceHistory: Array.from({ length: 24 }, () => parseFloat((yesPrice + (Math.random() - 0.5) * 0.1).toFixed(2))),
      category: 'new',
      source: memeData.source || 'MANUAL',
      timeLeft: '7d 0h',
      createdAt: Date.now(),
      comments: 0,
      hot: (memeData.virality || 0) > 0.7,
      resolved: false,
      question: `Will "${memeData.title}" go viral?`,
    };

    this.memes.unshift(newMeme);
    this.notify();
    return { success: true, meme: newMeme };
  }

  // Simulate local price updates (when backend is down)
  updatePricesLocal() {
    if (this.isBackendConnected) return; // Backend handles this

    this.memes = this.memes.map(meme => {
      if (meme.resolved) return meme;
      const change = (Math.random() - 0.5) * 0.04;
      const newYes = Math.max(0.01, Math.min(0.99, meme.yesPrice + change));
      return {
        ...meme,
        yesPrice: parseFloat(newYes.toFixed(2)),
        noPrice: parseFloat((1 - newYes).toFixed(2)),
        priceHistory: [...meme.priceHistory.slice(1), newYes],
        volume: meme.volume + Math.floor(Math.random() * 100),
      };
    });
    this.notify();
  }

  // Force a rescan
  async forceRescan() {
    try {
      await fetch(`${API_BASE}/scanner/rescan`, { method: 'POST' });
    } catch {
      // Silent
    }
  }

  start() {
    if (this.pollInterval) return;

    // Try to connect to backend immediately
    this.fetchMemes();
    this.fetchEvents();
    this.fetchScannerStatus();

    // Poll backend every 5 seconds
    this.pollInterval = setInterval(() => {
      this.fetchMemes();
      this.fetchScannerStatus();
    }, POLL_INTERVAL);

    // Poll events less frequently (every 15 seconds)
    this.eventInterval = setInterval(() => {
      this.fetchEvents();
    }, 15000);

    // Local price updates every 3 seconds (fallback only)
    this.priceInterval = setInterval(() => {
      this.updatePricesLocal();
    }, PRICE_UPDATE_INTERVAL);
  }

  stop() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    if (this.eventInterval) {
      clearInterval(this.eventInterval);
      this.eventInterval = null;
    }
    if (this.priceInterval) {
      clearInterval(this.priceInterval);
      this.priceInterval = null;
    }
  }
}

// Singleton
const scraperService = new MemeScraperService();
export default scraperService;
