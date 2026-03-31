import { useState } from 'react';
import { motion } from 'framer-motion';
import { mockLeaderboard } from '../data/mockMemes';
import { useAuth } from '../context/AuthContext';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState('all');

  // Add current user to leaderboard if not already there
  const leaderboard = [...mockLeaderboard];
  if (user && !leaderboard.find(l => l.username === user.username)) {
    leaderboard.push({
      rank: leaderboard.length + 1,
      username: user.username,
      balance: user.balance,
      profit: user.balance - 10000,
      wins: user.wins || 0,
      avatar: '🎮',
      isUser: true,
    });
    leaderboard.sort((a, b) => b.balance - a.balance);
    leaderboard.forEach((item, i) => { item.rank = i + 1; });
  }

  const getRankEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">
          <span>Leaderboard</span> 🏆
        </h1>
      </div>

      {/* Timeframe Tabs */}
      <div className="filter-tabs" style={{ marginBottom: 24 }}>
        {['weekly', 'monthly', 'all'].map(t => (
          <button
            key={t}
            className={`filter-tab ${timeframe === t ? 'active' : ''}`}
            onClick={() => setTimeframe(t)}
          >
            {t === 'weekly' ? '📅 Weekly' : t === 'monthly' ? '📆 Monthly' : '🌟 All Time'}
          </button>
        ))}
      </div>

      {/* Top 3 Podium */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginBottom: 32, alignItems: 'flex-end' }}>
        {[1, 0, 2].map((idx, i) => {
          const player = leaderboard[idx];
          if (!player) return null;
          const heights = [160, 200, 130];
          const sizes = [90, 110, 80];
          return (
            <motion.div
              key={player.username}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.15, type: 'spring' }}
              style={{
                textAlign: 'center',
                background: 'var(--bg-card)',
                borderRadius: 20,
                border: '1px solid var(--border-color)',
                padding: '24px 20px',
                width: sizes[i],
                minHeight: heights[i],
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                boxShadow: idx === 0 ? '0 0 40px var(--purple-glow)' : 'none',
                borderColor: idx === 0 ? 'var(--purple)' : 'var(--border-color)',
              }}
            >
              <div style={{ fontSize: idx === 0 ? 48 : 36, marginBottom: 8 }}>
                {player.avatar}
              </div>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{getRankEmoji(player.rank)}</div>
              <div style={{
                fontSize: 13,
                fontWeight: 700,
                color: player.isUser ? 'var(--purple)' : 'var(--text-primary)',
                marginBottom: 4,
              }}>
                {player.username}
              </div>
              <div style={{
                fontFamily: 'JetBrains Mono',
                fontSize: 14,
                color: 'var(--green)',
                fontWeight: 600,
              }}>
                +{player.profit.toLocaleString()}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Leaderboard Table */}
      <div className="leaderboard-table">
        <div className="leaderboard-row header">
          <span className="lb-rank">Rank</span>
          <span className="lb-user">Trader</span>
          <span className="lb-balance">Balance</span>
          <span className="lb-profit">Profit</span>
          <span className="lb-wins">Wins</span>
        </div>
        {leaderboard.map((player, i) => (
          <motion.div
            key={player.username}
            className={`leaderboard-row ${player.rank <= 3 ? 'top-3' : ''}`}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            style={{
              background: player.isUser ? 'rgba(139, 92, 246, 0.1)' : undefined,
              borderLeft: player.isUser ? '3px solid var(--purple)' : undefined,
            }}
          >
            <span className="lb-rank">
              <span className={`rank-${player.rank}`}>{getRankEmoji(player.rank)}</span>
            </span>
            <span className="lb-user">
              <span className="lb-avatar">{player.avatar}</span>
              <span style={{ color: player.isUser ? 'var(--purple)' : undefined }}>
                {player.username}
                {player.isUser && <span style={{ fontSize: 11, marginLeft: 6, color: 'var(--text-muted)' }}>(You)</span>}
              </span>
            </span>
            <span className="lb-balance">💰 {player.balance.toLocaleString()}</span>
            <span className="lb-profit">+{player.profit.toLocaleString()}</span>
            <span className="lb-wins">{player.wins}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
