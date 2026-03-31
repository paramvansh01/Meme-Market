export default function Sparkline({ data, width = 280, height = 40, color = '#8B5CF6' }) {
  if (!data) return null;
  
  // Handle backend changes elegantly: fallback to flat array if old data
  const isObject = !Array.isArray(data) && data.past;
  const pastData = isObject ? data.past : data;
  const predictionData = isObject ? data.prediction : [];
  
  const allData = [...pastData, ...predictionData];
  if (allData.length < 2) return null;

  const min = Math.min(...allData);
  const max = Math.max(...allData);
  // Add vertical padding so peaks and troughs don't clip the SVG edge
  const range = (max - min) || 1; 
  const padding = height * 0.15; // 15% top/bottom
  const usableHeight = height - (padding * 2);

  const getY = (val) => height - padding - ((val - min) / range) * usableHeight;
  
  // X scaling mapping index to horizontal width
  const totalPoints = pastData.length + predictionData.length;
  if (totalPoints <= 1) return null;

  const getX = (i) => (i / (totalPoints - 1)) * width;

  // 1. Build Solid Past Graphic
  const pastPointsStr = pastData.map((val, i) => `${getX(i)},${getY(val)}`).join(' ');
  
  // 2. Build Dashed Future Prediction Graphic (Connecting to the last past point)
  let predictionPointsStr = '';
  if (predictionData.length > 0) {
    const anchorIdx = pastData.length - 1;
    const anchorPoint = `${getX(anchorIdx)},${getY(pastData[anchorIdx])}`;
    
    predictionPointsStr = predictionData.map((val, i) => `${getX(anchorIdx + 1 + i)},${getY(val)}`).join(' ');
    predictionPointsStr = anchorPoint + ' ' + predictionPointsStr;
  }
  
  // Trend color based purely on what ACTUALLY happened so far
  const isUp = pastData[pastData.length - 1] >= pastData[0];
  const lineColor = isUp ? '#10B981' : '#EF4444';
  const dashedColor = isUp ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)';
  
  // You Are Here Dot Coordinates
  const dotX = getX(pastData.length - 1);
  const dotY = getY(pastData[pastData.length - 1]);
  
  // Gradient fill covers both past and prediction to ground it
  const gradientId = `grad-${Math.random().toString(36).slice(2)}`;
  const combinedPointsStr = predictionPointsStr ? `${pastPointsStr} ${predictionPointsStr.substring(predictionPointsStr.indexOf(' ') + 1)}` : pastPointsStr;
  // Ensure the polygon drops straight down to the absolute bottom border
  const fillPoints = `${getX(0)},${height} ${combinedPointsStr} ${getX(totalPoints - 1)},${height}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline-svg">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lineColor} stopOpacity="0.25" />
          <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {/* Background fill */}
      <polygon points={fillPoints} fill={`url(#${gradientId})`} />
      
      {/* Solid Line (Past) */}
      <polyline
        points={pastPointsStr}
        fill="none"
        stroke={lineColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      {/* Dashed Line (Future Prediction) */}
      {predictionPointsStr && (
        <polyline
          points={predictionPointsStr}
          fill="none"
          stroke={dashedColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 6"
        />
      )}
      
      {/* Current Price Location Pulse */}
      <circle cx={dotX} cy={dotY} r="3" fill={lineColor}>
        <animate attributeName="r" values="3;6;3" dur="2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
      </circle>
      
      {/* Pure aesthetic: Inner glow dot */}
      <circle cx={dotX} cy={dotY} r="1.5" fill="#FFFFFF" />
    </svg>
  );
}
