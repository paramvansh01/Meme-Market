import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useState } from 'react';
import { MEME_SOURCES } from '../data/mockMemes';

export default function SwipeableMemeCard({ meme, onSwipe, index, isTop, isFresh }) {
  const [exitX, setExitX] = useState(0);
  const x = useMotionValue(0);
  const scale = useTransform(x, [-150, 0, 150], [0.8, 1, 0.8]);
  const rotate = useTransform(x, [-150, 0, 150], [-10, 0, 10]);
  const opacity = useTransform(x, [-150, -50, 0, 50, 150], [0, 1, 1, 1, 0]);
  const yesOpacity = useTransform(x, [0, 50, 150], [0, 0.2, 1]);
  const noOpacity = useTransform(x, [-150, -50, 0], [1, 0.2, 0]);

  const source = MEME_SOURCES[meme.source];

  const handleDragEnd = (event, info) => {
    // Threshold for swipe
    if (info.offset.x > 100) {
      setExitX(300);
      onSwipe('yes', meme);
    } else if (info.offset.x < -100) {
      setExitX(-300);
      onSwipe('no', meme);
    }
  };

  return (
    <motion.div
      className="swipe-card-wrapper"
      style={{
        zIndex: isTop ? 10 : 9,
        x: isTop ? x : 0,
        scale: isTop ? scale : 0.95,
        rotate: isTop ? rotate : 0,
        y: isTop ? 0 : 20,
        opacity: isTop ? opacity : 0.6,
        pointerEvents: isTop ? 'auto' : 'none',
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={1}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.95, y: 20, opacity: 0 }}
      animate={{ scale: isTop ? 1 : 0.95, y: isTop ? 0 : 20, opacity: isTop ? 1 : 0.6 }}
      exit={{ x: exitX, opacity: 0, scale: 0.8, transition: { duration: 0.3 } }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <div 
        style={{ 
          position: 'relative', 
          height: '100%', 
          width: '100%',
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: '#000',
          boxShadow: '0 12px 40px rgba(0,0,0,0.5), inset 0 0 0 1px var(--border-color)'
        }}
      >
        {/* Blurred Background to fill empty space */}
        <img
          src={meme.image}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0, filter: 'blur(30px) brightness(0.4)', transform: 'scale(1.1)' }}
        />

        {/* Content Image, fully visible with no cropping */}
        <img
          src={meme.image}
          alt={meme.title}
          style={{ width: '100%', height: '100%', objectFit: 'contain', position: 'absolute', top: 0, left: 0 }}
          loading="lazy"
          onError={(e) => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect fill="%231a1a3a" width="400" height="600" /><text x="200" y="300" text-anchor="middle" font-size="48">🐸</text></svg>'; }}
        />

        {/* Gradient Overlay for Text Readability */}
        <div style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0, height: '60%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)',
          pointerEvents: 'none'
        }}></div>

        {/* Swipe Indicators overlay */}
        {isTop && (
          <>
            <motion.div
              style={{
                position: 'absolute',
                top: 40,
                left: 40,
                padding: '8px 24px',
                border: '4px solid var(--green)',
                color: 'var(--green)',
                borderRadius: 16,
                fontSize: 36,
                fontWeight: 900,
                transform: 'rotate(-15deg)',
                opacity: yesOpacity,
                zIndex: 100,
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                backdropFilter: 'blur(4px)',
                textShadow: '0 0 10px rgba(16, 185, 129, 0.5)'
              }}
            >
              🚀 INVEST
            </motion.div>
            <motion.div
              style={{
                position: 'absolute',
                top: 40,
                right: 40,
                padding: '8px 24px',
                border: '4px solid var(--red)',
                color: 'var(--red)',
                borderRadius: 16,
                fontSize: 36,
                fontWeight: 900,
                transform: 'rotate(15deg)',
                opacity: noOpacity,
                zIndex: 100,
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                backdropFilter: 'blur(4px)',
                textShadow: '0 0 10px rgba(239, 68, 68, 0.5)'
              }}
            >
              PASS ❌
            </motion.div>
          </>
        )}
        
        {/* Content Overlay */}
        <div style={{ position: 'absolute', bottom: 0, padding: 24, width: '100%' }}>
          {isFresh && (
            <div style={{ display: 'inline-block', marginBottom: 12, fontSize: '0.75rem', padding: '4px 8px', background: 'var(--gradient-primary)', color: '#fff', borderRadius: 6, fontWeight: 'bold' }}>
              ✨ NEW MARKET
            </div>
          )}
          
          <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: 8, lineHeight: 1.1, textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
            {meme.title}
          </h2>
          
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: 20, textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
            {meme.question}
          </p>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20 }}>
            {meme.hot && <span style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ff6b6b', padding: '4px 10px', borderRadius: 8, fontSize: 13, fontWeight: 'bold' }}>🔥 HOT</span>}
            <span style={{ background: 'rgba(255,255,255,0.1)', color: source?.color, padding: '4px 10px', borderRadius: 8, fontSize: 13, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 6 }}>
              {source?.emoji} {source?.name}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1, padding: '12px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--green)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>YES</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>{Math.round(meme.yesPrice * 100)}¢</div>
            </div>
            <div style={{ flex: 1, padding: '12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--red)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>NO</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>{Math.round(meme.noPrice * 100)}¢</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
