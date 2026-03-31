import { motion } from 'framer-motion';
import AnimatedCounter from '../components/AnimatedCounter';
import { useAuth } from '../context/AuthContext';
import { achievements } from '../data/mockMemes';

export default function PortfolioPage() {
  const { user } = useAuth();

  const activeBets = user?.bets?.filter(b => b.status === 'active') || [];
  const totalInvested = activeBets.reduce((sum, b) => sum + b.amount, 0);

  // Simulated P&L for active bets
  const betsWithPnl = activeBets.map(bet => {
    const pnlPercent = (Math.random() * 60 - 20); // -20% to +40%
    const pnl = parseFloat((bet.amount * pnlPercent / 100).toFixed(2));
    return { ...bet, pnl, pnlPercent };
  });

  const totalPnl = betsWithPnl.reduce((sum, b) => sum + b.pnl, 0);

  // Check which achievements are earned
  const earnedAchievements = achievements.map(a => {
    let earned = false;
    if (a.id === 'first-bet' && activeBets.length >= 1) earned = true;
    if (a.id === 'ten-bets' && activeBets.length >= 10) earned = true;
    if (a.id === 'whale' && user?.balance >= 50000) earned = true;
    return { ...a, earned };
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span>Portfolio</span> 💼
        </h1>
      </div>

      {/* Portfolio Header */}
      <motion.div
        className="portfolio-header"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="portfolio-balance">
          <div className="portfolio-balance-label">Total Balance</div>
          <div className="portfolio-balance-value">
            <AnimatedCounter value={user?.balance || 0} prefix="💰 " />
          </div>
        </div>

        <div className="portfolio-stat-box">
          <div className="stat-value" style={{ color: 'var(--purple)' }}>
            {activeBets.length}
          </div>
          <div className="stat-label">Active Bets</div>
        </div>

        <div className="portfolio-stat-box">
          <div className="stat-value">
            <AnimatedCounter value={totalInvested} />
          </div>
          <div className="stat-label">Invested</div>
        </div>

        <div className="portfolio-stat-box">
          <div className="stat-value" style={{ color: totalPnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
            {totalPnl >= 0 ? '+' : ''}{totalPnl.toFixed(0)}
          </div>
          <div className="stat-label">P&L</div>
        </div>

        <div className="portfolio-stat-box">
          <div className="stat-value" style={{ color: 'var(--yellow)' }}>
            {user?.wins || 0}
          </div>
          <div className="stat-label">Wins</div>
        </div>
      </motion.div>

      {/* Active Bets */}
      <h3 className="section-title">📊 Active Bets</h3>
      {betsWithPnl.length > 0 ? (
        <div className="bets-list">
          {betsWithPnl.map((bet, i) => (
            <motion.div
              key={bet.id}
              className="bet-item"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="bet-item-info">
                <div className={`bet-item-side ${bet.side}`}>
                  {bet.side === 'yes' ? '✅' : '❌'}
                </div>
                <div>
                  <div className="bet-item-title">{bet.memeTitle}</div>
                  <div className="bet-item-amount">
                    {bet.amount.toLocaleString()} MemeBucks @ {Math.round(bet.odds * 100)}¢
                  </div>
                </div>
              </div>
              <div className={`bet-item-pnl ${bet.pnl >= 0 ? 'positive' : 'negative'}`}>
                {bet.pnl >= 0 ? '+' : ''}{bet.pnl.toFixed(0)}
                <span style={{ fontSize: 11, opacity: 0.7, marginLeft: 4 }}>
                  ({bet.pnlPercent >= 0 ? '+' : ''}{bet.pnlPercent.toFixed(1)}%)
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          className="empty-state"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="empty-state-emoji">📭</div>
          <div className="empty-state-title">No active bets yet</div>
          <div className="empty-state-desc">Head to the markets and place your first bet!</div>
        </motion.div>
      )}

      {/* Achievements */}
      <h3 className="section-title" style={{ marginTop: 32 }}>🏆 Achievements</h3>
      <div className="achievements-grid">
        {earnedAchievements.map((ach, i) => (
          <motion.div
            key={ach.id}
            className={`achievement-card ${ach.earned ? 'earned' : 'locked'}`}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ scale: ach.earned ? 1.05 : 1 }}
          >
            <div className="achievement-emoji">{ach.emoji}</div>
            <div className="achievement-title">{ach.title}</div>
            <div className="achievement-desc">{ach.desc}</div>
            {!ach.earned && <div style={{ fontSize: 10, marginTop: 6, color: 'var(--text-muted)' }}>🔒 Locked</div>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
