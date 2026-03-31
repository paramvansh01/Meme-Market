// MemeMarket Backend Server
// Scrapes real memes from Reddit, serves via REST API

import express from 'express';
import cors from 'cors';
import { scrapeReddit, redditMemeToMarket } from './scrapers/redditScraper.js';

import { detectEvents } from './scrapers/eventDetector.js';
import { deduplicateMemes, isDuplicate } from './utils/deduplication.js';
import { initTracker } from './ml/timeSeriesTracker.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ============= IN-MEMORY STORE =============
let marketMemes = [];
let scrapedRaw = { reddit: [] };
let detectedEvents = [];
let scannerState = { scanning: false, lastScan: null, source: null, memesFound: 0 };
let scrapeCount = 0;

// ============= SCRAPING ENGINE =============
async function runScrape() {
  scannerState = { scanning: true, lastScan: Date.now(), source: 'REDDIT', memesFound: 0 };
  console.log('\n🔍 Starting scrape cycle...');

  try {
    // Scrape Reddit
    scannerState.source = 'REDDIT';
    const redditMemes = await scrapeReddit();
    scrapedRaw.reddit = redditMemes;



    // Convert to market format
    const redditMarket = redditMemes.map(redditMemeToMarket);

    // Combine and deduplicate
    const allMemes = [...redditMarket];
    const uniqueMemes = deduplicateMemes(allMemes);

    // Merge with existing market (keep user bets intact)
    const existingIds = new Set(marketMemes.map(m => m.id));
    const newMemes = uniqueMemes.filter(m => !existingIds.has(m.id));
    
    // Update prices for existing memes
    for (const meme of marketMemes) {
      const fresh = uniqueMemes.find(m => m.id === meme.id);
      if (fresh) {
        meme.volume = fresh.volume;
        meme.comments = fresh.comments;
        // Simulate price movement
        const change = (Math.random() - 0.5) * 0.04;
        meme.yesPrice = parseFloat(Math.max(0.05, Math.min(0.95, meme.yesPrice + change)).toFixed(2));
        meme.noPrice = parseFloat((1 - meme.yesPrice).toFixed(2));
        
        // Ensure priceHistory is in new prediction format
        if (meme.priceHistory && meme.priceHistory.past) {
          meme.priceHistory.past = [...meme.priceHistory.past.slice(1), meme.yesPrice];
          meme.priceHistory.prediction = fresh.priceHistory.prediction; // update projection
        } else {
          meme.priceHistory = fresh.priceHistory; // migrate legacy
        }
      }
    }

    // Add new memes
    marketMemes = [...newMemes, ...marketMemes].slice(0, 100); // Cap at 100

    // Detect events from all scraped memes
    const allRawMemes = [...redditMemes];
    detectedEvents = detectEvents(allRawMemes);

    // Mark memes that are already in market
    for (const event of detectedEvents) {
      for (const dm of event.detectedMemes) {
        dm.inMarket = marketMemes.some(m => m.id === dm.id);
      }
    }

    scannerState = {
      scanning: false,
      lastScan: Date.now(),
      source: null,
      memesFound: newMemes.length,
      totalMemes: marketMemes.length,
    };

    scrapeCount++;
    console.log(`✅ Scrape #${scrapeCount} complete: ${marketMemes.length} total memes, ${newMemes.length} new, ${detectedEvents.length} events`);

  } catch (err) {
    console.error('❌ Scrape error:', err.message);
    scannerState = { scanning: false, lastScan: Date.now(), source: null, error: err.message, memesFound: 0 };
  }
}

// ============= API ENDPOINTS =============

// Get all market memes (with optional filters)
app.get('/api/memes', (req, res) => {
  let result = [...marketMemes];
  const { category, source, search, limit } = req.query;

  if (category && category !== 'all') {
    result = result.filter(m => m.category === category);
  }
  if (source) {
    result = result.filter(m => m.source === source.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    result = result.filter(m =>
      m.title.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q)
    );
  }
  if (limit) {
    result = result.slice(0, parseInt(limit));
  }

  res.json({
    memes: result,
    total: result.length,
    lastScan: scannerState.lastScan,
    scrapeCount,
  });
});

// Get single meme by ID
app.get('/api/memes/:id', (req, res) => {
  const meme = marketMemes.find(m => m.id === req.params.id);
  if (!meme) return res.status(404).json({ error: 'Meme not found' });
  res.json(meme);
});

// Get all detected events
app.get('/api/events', (req, res) => {
  res.json({
    events: detectedEvents,
    total: detectedEvents.length,
    lastScan: scannerState.lastScan,
  });
});

// Get scanner status
app.get('/api/scanner/status', (req, res) => {
  res.json(scannerState);
});

// Add a meme from an event to the market
app.post('/api/memes/add-to-market', (req, res) => {
  const { memeId, title, source, image, virality } = req.body;

  // Check if already in market
  const dupCheck = isDuplicate({ title, image }, marketMemes, 0.5);
  if (dupCheck.isDup) {
    return res.status(409).json({
      error: 'Duplicate',
      reason: dupCheck.reason,
      matchedWith: dupCheck.matchedWith,
    });
  }

  const yesPrice = parseFloat(Math.max(0.05, Math.min(0.95, 0.3 + (virality || 0.5) * 0.4)).toFixed(2));
  const newMeme = {
    id: memeId || `manual-${Date.now()}`,
    title,
    description: `Manually added from ${source || 'event detection'}. Virality: ${Math.round((virality || 0.5) * 100)}%`,
    image: image || '',
    yesPrice,
    noPrice: parseFloat((1 - yesPrice).toFixed(2)),
    volume: Math.floor(Math.random() * 1000 + 100),
    totalShares: Math.floor(Math.random() * 2000 + 200),
    priceHistory: Array.from({ length: 24 }, () => parseFloat((yesPrice + (Math.random() - 0.5) * 0.1).toFixed(2))),
    category: 'new',
    source: source || 'MANUAL',
    timeLeft: '7d 0h',
    createdAt: Date.now(),
    comments: 0,
    hot: (virality || 0) > 0.7,
    resolved: false,
    question: `Will "${title.slice(0, 40)}" go viral this week?`,
    realData: true,
  };

  marketMemes.unshift(newMeme);

  // Update event to mark as in-market
  for (const event of detectedEvents) {
    for (const dm of event.detectedMemes) {
      if (dm.id === memeId || dm.title === title) {
        dm.inMarket = true;
      }
    }
  }

  res.json({ success: true, meme: newMeme });
});

// Force a re-scrape
app.post('/api/scanner/rescan', async (req, res) => {
  if (scannerState.scanning) {
    return res.status(429).json({ error: 'Already scanning' });
  }
  res.json({ message: 'Scrape started' });
  runScrape();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    scrapeCount,
    totalMemes: marketMemes.length,
    totalEvents: detectedEvents.length,
  });
});

// ============= START =============
app.listen(PORT, async () => {
  console.log(`\n🐸 MemeMarket API running on http://localhost:${PORT}`);
  console.log('📡 Endpoints:');
  console.log('   GET  /api/memes          - All market memes');
  console.log('   GET  /api/memes/:id       - Single meme');
  console.log('   GET  /api/events          - Detected events');
  console.log('   GET  /api/scanner/status  - Scanner state');
  console.log('   POST /api/memes/add-to-market - Add meme');
  console.log('   POST /api/scanner/rescan  - Force rescan');
  console.log('\n🔍 Running initial scrape...\n');

  // Initialize background ML tracker
  initTracker();

  // Initial scrape
  await runScrape();

  // Periodic scrape every 30 seconds
  setInterval(runScrape, 30000);
});
