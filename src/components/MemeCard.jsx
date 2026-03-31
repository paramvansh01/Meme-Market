import { motion } from 'framer-motion';
import Sparkline from './Sparkline';
import { MEME_SOURCES } from '../data/mockMemes';

export default function MemeCard({ meme, onClick, index = 0, isFresh = false }) {
  const source = MEME_SOURCES[meme.source];

  return (
    <motion.div
      className="meme-card"
      onClick={() => onClick(meme)}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: 'spring', damping: 20 }}
      whileHover={{ scale: 1.02 }}
      layout
    >
      <div className="meme-card-header">
        <img
          src={meme.image}
          alt={meme.title}
          className="meme-card-image"
          loading="lazy"
          onError={(e) => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect fill="%231a1a3a" width="64" height="64" rx="12"/><text x="32" y="40" text-anchor="middle" font-size="28">🐸</text></svg>'; }}
        />
        <div className="meme-card-info">
          <div className="meme-card-title">
            {meme.title}
            {isFresh && (
              <span style={{ marginLeft: 8, fontSize: '0.7em', padding: '2px 6px', background: 'var(--gradient-primary)', color: '#fff', borderRadius: 4, verticalAlign: 'middle', fontWeight: 'bold' }}>NEW</span>
            )}
          </div>
          <div className="meme-card-question">{meme.question}</div>
        </div>
      </div>

      <div className="meme-card-badges">
        {meme.hot && (
          <span className="badge badge-hot">🔥 HOT</span>
        )}
        <span className="badge badge-source" style={{ color: source?.color }}>
          {source?.emoji} {source?.name}
        </span>
        <span className="badge badge-time">⏰ Ends in {meme.timeLeft}</span>
      </div>

      <div className="sparkline-container">
        <Sparkline data={meme.priceHistory} />
      </div>

      <div className="odds-bar">
        <button className="odds-yes" onClick={(e) => { e.stopPropagation(); onClick(meme, 'yes'); }}>
          <span className="odds-label">Yes</span>
          {Math.round(meme.yesPrice * 100)}¢
        </button>
        <button className="odds-no" onClick={(e) => { e.stopPropagation(); onClick(meme, 'no'); }}>
          <span className="odds-label">No</span>
          {Math.round(meme.noPrice * 100)}¢
        </button>
      </div>

      <div className="meme-card-footer">
        <span>📊 {meme.volume.toLocaleString()} vol</span>
        <span>💬 {meme.comments}</span>
        <span>🎫 {meme.totalShares.toLocaleString()} shares</span>
      </div>
    </motion.div>
  );
}
