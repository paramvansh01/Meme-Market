import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, TrendingUp as TrendIcon, ArrowLeft } from 'lucide-react';
import SwipeableMemeCard from '../components/SwipeableMemeCard';
import scraperService from '../services/memeScraperService';
import { CATEGORIES } from '../data/mockMemes';

export default function MarketPage() {
  const navigate = useNavigate();
  const [memes, setMemes] = useState(scraperService.getMemes());
  const [activeFilter, setActiveFilter] = useState(() => sessionStorage.getItem('memeMarketFilter') || '⚡ All');
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('memeMarketSearch') || '');
  const [lastSync, setLastSync] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = sessionStorage.getItem('memeMarketIndex');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Save state on change
  useEffect(() => {
    sessionStorage.setItem('memeMarketFilter', activeFilter);
  }, [activeFilter]);
  
  useEffect(() => {
    sessionStorage.setItem('memeMarketSearch', searchQuery);
  }, [searchQuery]);
  
  useEffect(() => {
    sessionStorage.setItem('memeMarketIndex', currentIndex);
  }, [currentIndex]);

  useEffect(() => {
    const unsubscribeMemes = scraperService.subscribe(setMemes);
    const unsubscribeScanner = scraperService.subscribeScanner(status => {
      if (status.lastScan) setLastSync(status.lastScan);
    });
    
    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      unsubscribeMemes();
      unsubscribeScanner();
      clearInterval(interval);
    };
  }, []);

  const filteredMemes = useMemo(() => {
    let result = memes;

    // Filter by category
    if (activeFilter === '🔥 Trending') {
      result = result.filter(m => m.category === 'trending' || m.hot);
    } else if (activeFilter === '🆕 New') {
      result = result.filter(m => m.category === 'new' || (Date.now() - m.createdAt) < 86400000);
    } else if (activeFilter === '💀 Dead') {
      result = result.filter(m => m.category === 'dead' || m.yesPrice < 0.15);
    } else if (activeFilter === '🏆 Resolved') {
      result = result.filter(m => m.resolved);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(m =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.question.toLowerCase().includes(q)
      );
    }

    return result;
  }, [memes, activeFilter, searchQuery]);

  const handleMemeClick = (meme) => {
    navigate(`/trade/${meme.id}`);
  };

  const handleSwipe = (direction, meme) => {
    if (direction === 'yes') {
      handleMemeClick(meme);
    } else {
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 300); // Wait for the exit animation to finish
    }
  };

  const skipMeme = () => {
    setCurrentIndex(prev => prev + 1);
  };

  const investMeme = () => {
    if (filteredMemes[currentIndex]) {
      handleMemeClick(filteredMemes[currentIndex]);
    }
  };

  const handleFilterChange = (cat) => {
    setActiveFilter(cat);
    setCurrentIndex(0);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setCurrentIndex(0);
  };

  // Ticker data
  const tickerMemes = memes.slice(0, 8);
  const isSwiping = filteredMemes.length > 0 && currentIndex < filteredMemes.length;

  return (
    <div className="page-container" style={{ padding: isSwiping ? '16px' : '32px' }}>
      {!isSwiping && (
        <>
          <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1 className="page-title">
              <span>Meme Markets</span> 📈
            </h1>
            {lastSync && (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--green)', borderRadius: '50%', marginRight: 6, animation: 'pulse 2s infinite' }}></span>
                Last synced {Math.floor((now - lastSync) / 1000)}s ago
              </div>
            )}
          </div>

          {/* Price Ticker */}
          <div className="price-ticker">
            {tickerMemes.map(meme => {
              const change = meme.priceHistory.length >= 2
                ? ((meme.priceHistory[meme.priceHistory.length - 1] - meme.priceHistory[meme.priceHistory.length - 2]) * 100).toFixed(1)
                : 0;
              const isUp = parseFloat(change) >= 0;
              return (
                <motion.div
                  key={meme.id}
                  className="ticker-item"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ scale: 1.05 }}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleMemeClick(meme)}
                >
                  <span className="ticker-name">{meme.title.slice(0, 18)}{meme.title.length > 18 ? '…' : ''}</span>
                  <span className={`ticker-price ${isUp ? 'up' : 'down'}`}>
                    {Math.round(meme.yesPrice * 100)}¢
                  </span>
                  <span className={`ticker-change ${isUp ? 'up' : 'down'}`}>
                    {isUp ? '▲' : '▼'} {Math.abs(change)}%
                  </span>
                </motion.div>
              );
            })}
          </div>

          {/* Search */}
          <div className="search-bar">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search meme markets... 🔍"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          {/* Filter Tabs */}
          <div className="filter-tabs">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`filter-tab ${activeFilter === cat ? 'active' : ''}`}
                onClick={() => handleFilterChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Meme Swipe Stack */}
      <div className="swipe-container" style={{ maxWidth: 500, minHeight: 'calc(100vh - 80px)', position: 'relative' }}>
        {isSwiping && currentIndex > 0 && (
          <motion.button
            onClick={() => setCurrentIndex(prev => prev - 1)}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            style={{
              position: 'fixed',
              left: 24,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 100,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              width: 56,
              height: 56,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={28} />
          </motion.button>
        )}
        {filteredMemes.length > 0 && currentIndex < filteredMemes.length ? (
          <>
            <div className="swipe-stack">
              <AnimatePresence>
                {filteredMemes.slice(currentIndex, currentIndex + 2).reverse().map((meme, idx) => {
                  const isTop = idx === 1 || (filteredMemes.length - currentIndex === 1);
                  return (
                    <SwipeableMemeCard
                      key={meme.id}
                      meme={meme}
                      isTop={isTop}
                      index={idx}
                      onSwipe={handleSwipe}
                      isFresh={now - (meme.addedAt || meme.createdAt) < 600000}
                    />
                  );
                })}
              </AnimatePresence>
            </div>
            
            <div className="swipe-actions">
              <motion.button 
                className="swipe-btn pass" 
                onClick={skipMeme}
                whileTap={{ scale: 0.9 }}
              >
                <X size={32} />
              </motion.button>
              <motion.button 
                className="swipe-btn interested" 
                onClick={investMeme}
                whileTap={{ scale: 0.9 }}
              >
                <TrendIcon size={32} />
              </motion.button>
            </div>
          </>
        ) : (
          <motion.div
            className="empty-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ width: '100%', padding: '40px', background: 'var(--bg-card)', borderRadius: 20 }}
          >
            <div className="empty-state-emoji" style={{ fontSize: 64, marginBottom: 16 }}>📡</div>
            <div className="empty-state-title" style={{ fontSize: 24, fontWeight: 'bold' }}>All Markets Reviewed!</div>
            <div className="empty-state-desc" style={{ color: 'var(--text-secondary)' }}>You've scrolled through all available memes. The scanner is looking for more...</div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
