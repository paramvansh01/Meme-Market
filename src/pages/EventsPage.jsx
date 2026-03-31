import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import scraperService from '../services/memeScraperService';
import { MEME_SOURCES } from '../data/mockMemes';
import { useToast } from '../components/Toast';

export default function EventsPage() {
  const { addToast } = useToast();
  const [events, setEvents] = useState(scraperService.getEvents());
  const [scanState, setScanState] = useState({ scanning: false, source: null, found: null });
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    const unsubEvents = scraperService.subscribeEvents(setEvents);
    const unsubScanner = scraperService.subscribeScanner(setScanState);
    return () => { unsubEvents(); unsubScanner(); };
  }, []);

  const categories = ['All', 'Tech', 'Sports', 'Crypto', 'Pop Culture', 'Politics'];

  const filteredEvents = activeCategory === 'All'
    ? events
    : events.filter(e => e.category === activeCategory);

  const handleAddToMarket = (meme, eventId) => {
    const result = scraperService.addMemeFromEvent(meme);
    if (result.success) {
      addToast(`🐸 "${meme.title}" added to market!`, 'success');
    } else {
      addToast(`⚠️ "${meme.title}" is already in the market!`, 'error');
    }
  };

  const handleAutoAdd = () => {
    if (scanState.found) {
      const result = scraperService.addMemeFromEvent(scanState.found);
      if (result.success) {
        addToast(`🐸 "${scanState.found.title}" auto-added to market!`, 'success');
      }
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span>Live Events</span> 🌐
        </h1>
      </div>

      {/* Scanner Widget */}
      <motion.div
        className="scanner-widget"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="scanner-ring">
          <div className="scanner-inner">🔍</div>
        </div>

        <div className="scanner-text">
          {scanState.scanning ? (
            <motion.span
              key={scanState.source}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              Scanning {scanState.source ? MEME_SOURCES[scanState.source]?.name : 'platforms'}...
            </motion.span>
          ) : scanState.found ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <span style={{ color: 'var(--green)', fontWeight: 700 }}>🎯 New meme detected!</span>
              <br />
              <span style={{ fontSize: '16px', fontWeight: 600 }}>"{scanState.found.title}"</span>
              <br />
              <button
                className="add-to-market-btn"
                style={{ marginTop: 8 }}
                onClick={handleAutoAdd}
              >
                ➕ Add to Market
              </button>
            </motion.div>
          ) : scanState.duplicate ? (
            <span style={{ color: 'var(--yellow)' }}>
              ⚠️ Found "{scanState.duplicate}" — already in market
            </span>
          ) : (
            <span>Monitoring platforms for trending memes...</span>
          )}
        </div>

        <div className="scanner-sources">
          {Object.entries(MEME_SOURCES).map(([key, src]) => (
            <div
              key={key}
              className="scanner-source"
              style={{
                borderColor: scanState.source === key ? src.color : 'transparent',
                color: scanState.source === key ? src.color : undefined,
                opacity: scanState.source === key ? 1 : undefined,
              }}
            >
              {src.emoji} {src.name}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Category Filter */}
      <div className="filter-tabs">
        {categories.map(cat => (
          <button
            key={cat}
            className={`filter-tab ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Events List */}
      <div className="events-list">
        <AnimatePresence>
          {filteredEvents.map((event, i) => (
            <motion.div
              key={event.id}
              className="event-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="event-header">
                <div>
                  <div className="event-title">{event.title}</div>
                  <div className="event-desc">{event.description}</div>
                </div>
                <div className={`event-status ${event.active ? 'active' : 'ended'}`}>
                  {event.active && <div className="live-dot" />}
                  {event.active ? 'LIVE' : 'ENDED'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <span className="category-badge">{event.category}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {event.detectedMemes.length} memes detected
                </span>
              </div>

              <div className="detected-memes">
                {event.detectedMemes.map((meme, j) => {
                  const src = MEME_SOURCES[meme.source];
                  return (
                    <motion.div
                      key={j}
                      className="detected-meme"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 + j * 0.08 }}
                    >
                      <div className="detected-meme-info">
                        <span className="badge badge-source" style={{ color: src?.color }}>
                          {src?.emoji}
                        </span>
                        <div>
                          <div className="detected-meme-title">{meme.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                            Virality: {Math.round(meme.virality * 100)}%
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="virality-bar">
                          <div className="virality-fill" style={{ width: `${meme.virality * 100}%` }} />
                        </div>
                        {meme.inMarket ? (
                          <span className="add-to-market-btn in-market">✓ In Market</span>
                        ) : (
                          <button
                            className="add-to-market-btn"
                            onClick={() => handleAddToMarket(meme, event.id)}
                          >
                            ➕ Add
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
