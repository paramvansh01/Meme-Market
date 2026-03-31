import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MessageSquare, TrendingUp, Clock, Users, ExternalLink } from 'lucide-react';
import Sparkline from '../components/Sparkline';
import AnimatedCounter from '../components/AnimatedCounter';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import scraperService from '../services/memeScraperService';
import { MEME_SOURCES } from '../data/mockMemes';
import Confetti from 'react-confetti';

export default function TradePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, placeBet } = useAuth();
  const { addToast } = useToast();
  const [meme, setMeme] = useState(null);
  const [betSide, setBetSide] = useState('yes');
  const [betAmount, setBetAmount] = useState(100);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const updateMeme = (memes) => {
      const found = memes.find(m => m.id === id);
      if (found) setMeme(found);
    };

    setMeme(scraperService.getMemeById(id));
    const unsub = scraperService.subscribe(updateMeme);
    return unsub;
  }, [id]);

  if (!meme) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <div className="empty-state-emoji">😵</div>
          <div className="empty-state-title">Meme not found</div>
          <button className="back-btn" onClick={() => navigate('/')}>← Back to Markets</button>
        </div>
      </div>
    );
  }

  const source = MEME_SOURCES[meme.source];
  const odds = betSide === 'yes' ? meme.yesPrice : meme.noPrice;
  const potentialPayout = betAmount > 0 ? parseFloat((betAmount / odds).toFixed(2)) : 0;
  const profit = potentialPayout - betAmount;

  const handlePlaceBet = () => {
    try {
      placeBet(meme.id, meme.title, betSide, betAmount, odds);
      setShowConfetti(true);
      addToast(
        `🎉 Bet placed! ${betAmount} MemeBucks on ${betSide.toUpperCase()} for "${meme.title}"`,
        'success'
      );
      setTimeout(() => setShowConfetti(false), 4000);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  // Chart - larger version
  const chartData = meme.priceHistory;

  const getTimeAgo = (ms) => {
    const diffMs = Date.now() - ms;
    const hours = Math.floor(diffMs / 3600000);
    if (hours < 1) {
      const min = Math.floor(diffMs / 60000);
      return `${min}m ago`;
    }
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="page-container">
      {showConfetti && <Confetti recycle={false} numberOfPieces={300} />}

      <button className="back-btn" onClick={() => navigate('/')}>
        <ArrowLeft size={16} /> Back to Markets
      </button>

      <div className="trade-layout">
        <div className="trade-main">
          {/* Meme Info Card */}
          <motion.div
            className="trade-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="trade-meme-header">
              <img
                src={meme.image}
                alt={meme.title}
                className="trade-meme-image"
                onError={(e) => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect fill="%231a1a3a" width="120" height="120" rx="16"/><text x="60" y="70" text-anchor="middle" font-size="40">🐸</text></svg>'; }}
              />
              <div className="trade-meme-info">
                <h2>{meme.title}</h2>
                <p className="trade-question">{meme.question}</p>
                <div className="meme-card-badges">
                  {meme.hot && <span className="badge badge-hot">🔥 HOT</span>}
                  <span className="badge badge-source" style={{ color: source?.color }}>
                    {source?.emoji} {source?.name}
                  </span>
                  <span className="badge badge-time">🕒 Uploaded {getTimeAgo(meme.createdAt)}</span>
                  <span className="badge badge-time">⏰ Ends in {meme.timeLeft}</span>
                  {meme.sourceUrl && (
                    <a href={meme.sourceUrl} target="_blank" rel="noopener noreferrer" className="badge badge-source" style={{ background: 'rgba(255,69,0,0.15)', color: '#ff4500', textDecoration: 'none', cursor: 'pointer' }}>
                      <ExternalLink size={12} style={{ marginRight: 4 }} /> View Post
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="trade-stats">
              <div className="trade-stat">
                <span className="trade-stat-label">Volume</span>
                <span className="trade-stat-value"><AnimatedCounter value={meme.volume} /></span>
              </div>
              <div className="trade-stat">
                <span className="trade-stat-label">Total Shares</span>
                <span className="trade-stat-value"><AnimatedCounter value={meme.totalShares} /></span>
              </div>
              <div className="trade-stat">
                <span className="trade-stat-label">Comments</span>
                <span className="trade-stat-value">{meme.comments}</span>
              </div>
              <div className="trade-stat">
                <span className="trade-stat-label">Yes Price</span>
                <span className="trade-stat-value" style={{ color: 'var(--green)' }}>
                  {Math.round(meme.yesPrice * 100)}¢
                </span>
              </div>
              <div className="trade-stat">
                <span className="trade-stat-label">No Price</span>
                <span className="trade-stat-value" style={{ color: 'var(--red)' }}>
                  {Math.round(meme.noPrice * 100)}¢
                </span>
              </div>
            </div>
          </motion.div>

          {/* Chart */}
          <motion.div
            className="trade-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h3 className="section-title">📊 Price Chart</h3>
            <div className="chart-container">
              <Sparkline data={chartData} width={800} height={240} />
            </div>
          </motion.div>

          {/* Description */}
          <motion.div
            className="trade-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h3 className="section-title">📝 About this Market</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {meme.description}
            </p>
          </motion.div>
        </div>

        {/* Bet Panel */}
        <div className="bet-panel">
          <motion.div
            className="bet-panel-card"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
          >
            <h3 className="section-title">🎯 Place Your Bet</h3>

            <div className="bet-type-tabs">
              <button
                className={`bet-type-tab ${betSide === 'yes' ? 'yes-active' : ''}`}
                onClick={() => setBetSide('yes')}
              >
                ✅ YES {Math.round(meme.yesPrice * 100)}¢
              </button>
              <button
                className={`bet-type-tab ${betSide === 'no' ? 'no-active' : ''}`}
                onClick={() => setBetSide('no')}
              >
                ❌ NO {Math.round(meme.noPrice * 100)}¢
              </button>
            </div>

            <div className="bet-amount-section">
              <div className="bet-amount-label">Amount (MemeBucks)</div>
              <input
                type="number"
                className="bet-amount-input"
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(0, parseInt(e.target.value) || 0))}
                min="1"
                max={user?.balance || 0}
              />
              <div className="bet-presets">
                {[50, 100, 250, 500, 1000].map(amt => (
                  <button
                    key={amt}
                    className="bet-preset"
                    onClick={() => setBetAmount(amt)}
                  >
                    {amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="bet-summary">
              <div className="bet-summary-row">
                <span className="label">Your Balance</span>
                <span className="value">💰 {user?.balance?.toLocaleString()}</span>
              </div>
              <div className="bet-summary-row">
                <span className="label">Bet Amount</span>
                <span className="value">{betAmount.toLocaleString()}</span>
              </div>
              <div className="bet-summary-row">
                <span className="label">Odds</span>
                <span className="value">{Math.round(odds * 100)}¢</span>
              </div>
              <div className="bet-summary-row payout">
                <span className="label">Potential Payout</span>
                <span className="value">
                  <AnimatedCounter value={potentialPayout} prefix="💰 " />
                </span>
              </div>
              <div className="bet-summary-row">
                <span className="label">Potential Profit</span>
                <span className="value" style={{ color: 'var(--green)' }}>
                  +{profit.toLocaleString()}
                </span>
              </div>
            </div>

            <motion.button
              className={`bet-submit ${betSide}`}
              onClick={handlePlaceBet}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={betAmount <= 0 || betAmount > (user?.balance || 0)}
            >
              {betSide === 'yes' ? '✅ Buy YES' : '❌ Buy NO'} — {betAmount.toLocaleString()} MemeBucks
            </motion.button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
