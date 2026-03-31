import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Zap, Briefcase, Trophy, BarChart3, Menu, X } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import ParticleBackground from './components/ParticleBackground';
import AnimatedCounter from './components/AnimatedCounter';
import AuthPage from './pages/AuthPage';
import MarketPage from './pages/MarketPage';
import TradePage from './pages/TradePage';
import EventsPage from './pages/EventsPage';
import PortfolioPage from './pages/PortfolioPage';
import LeaderboardPage from './pages/LeaderboardPage';
import scraperService from './services/memeScraperService';
import './App.css';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.2 }}
        style={{ height: '100%' }}
      >
        <Routes location={location}>
          <Route path="/" element={<MarketPage />} />
          <Route path="/trade/:id" element={<TradePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function AppLayout() {
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(true);

  useEffect(() => {
    scraperService.start();
    return () => scraperService.stop();
  }, []);

  return (
    <div className={`app-layout ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Mobile Toggle Overlay & Button */}
      <button 
        className="sidebar-toggle" 
        onClick={() => setIsCollapsed(!isCollapsed)}
        style={{ zIndex: 1000, position: 'absolute', top: 24, left: isCollapsed ? 24 : 284, background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '50%', width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-primary)', transition: 'left 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }}
      >
        {isCollapsed ? <Menu /> : <X />}
      </button>

      {/* Sidebar */}
      <nav className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        <NavLink to="/" className="sidebar-logo" style={{ textDecoration: 'none' }}>
          <motion.div
            className="logo-icon"
            whileHover={{ rotate: 15, scale: 1.1 }}
          >
            🐸
          </motion.div>
          <div>
            <h1>MemeMarket</h1>
            <span>Prediction Markets</span>
          </div>
        </NavLink>

        <div className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
            <TrendingUp className="nav-icon" />
            Markets
            <span className="nav-badge">LIVE</span>
          </NavLink>
          <NavLink to="/events" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Zap className="nav-icon" />
            Events
          </NavLink>
          <NavLink to="/portfolio" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Briefcase className="nav-icon" />
            Portfolio
          </NavLink>
          <NavLink to="/leaderboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Trophy className="nav-icon" />
            Leaderboard
          </NavLink>
        </div>

        {/* Wallet */}
        <div className="sidebar-wallet">
          <div className="wallet-label">💰 Your Balance</div>
          <div className="wallet-balance">
            <AnimatedCounter value={user?.balance || 0} />
          </div>
          <div className="wallet-currency">MemeBucks</div>
        </div>

        {/* User Info */}
        <div style={{ padding: '16px 20px', marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              👤 {user?.username}
            </span>
            <button
              onClick={logout}
              style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: 'var(--red)',
                padding: '4px 12px',
                borderRadius: 8,
                fontSize: 12,
                cursor: 'pointer',
                fontFamily: 'Space Grotesk, sans-serif',
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <ParticleBackground />
        <AnimatedRoutes />
      </main>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--bg-primary)', fontSize: 48,
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
        >
          🐸
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <AppLayout />;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}
