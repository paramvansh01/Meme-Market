// Reddit Scraper - uses public JSON API (no auth needed)
// Fetches trending meme posts from popular meme subreddits
import { addTrackedPost, addSnapshot } from '../ml/trackerDb.js';

const SUBREDDITS = ['memes', 'dankmemes', 'me_irl', 'MemeEconomy', 'AdviceAnimals', 'wholesomememes', 'Funny', 'DeepFriedMemes', 'PrequelMemes', 'SurrealMemes'];
const REDDIT_BASE = 'https://www.reddit.com';

// Rate limit: Reddit allows ~60 requests/minute for public JSON endpoints
const REQUEST_DELAY = 2000; // 2 seconds between subreddit requests

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isImageUrl(url) {
  if (!url) return false;
  return /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(url) ||
    url.includes('i.redd.it') ||
    url.includes('i.imgur.com');
}

function extractImageUrl(post) {
  // Direct image link
  if (isImageUrl(post.url)) return post.url;
  // Reddit preview images
  if (post.preview?.images?.[0]?.source?.url) {
    return post.preview.images[0].source.url.replace(/&amp;/g, '&');
  }
  // Reddit thumbnail
  if (post.thumbnail && post.thumbnail.startsWith('http')) {
    return post.thumbnail;
  }
  return null;
}

export async function scrapeReddit() {
  const allMemes = [];

  for (const sub of SUBREDDITS) {
    try {
      const url = `${REDDIT_BASE}/r/${sub}/rising.json?limit=15&raw_json=1`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'MemeMarket/1.0 (meme prediction market)',
        },
      });

      if (!response.ok) {
        console.warn(`Reddit: Failed to fetch r/${sub}: ${response.status}`);
        continue;
      }

      const data = await response.json();
      const posts = data?.data?.children || [];

      for (const { data: post } of posts) {
        // Skip stickied, self-posts, videos, and NSFW
        if (post.stickied || post.is_self || post.over_18 || post.is_video) continue;

        const imageUrl = extractImageUrl(post);
        if (!imageUrl) continue;

        const memeObj = {
          id: `reddit-${post.id}`,
          title: post.title.slice(0, 80),
          description: `Rising on r/${sub} with ${post.ups.toLocaleString()} upvotes. ${post.num_comments} comments.`,
          image: imageUrl,
          source: 'REDDIT',
          sourceUrl: `${REDDIT_BASE}${post.permalink}`,
          upvotes: post.ups,
          comments: post.num_comments,
          subreddit: sub,
          createdAt: post.created_utc * 1000,
          virality: Math.min(1, post.ups / 5000), // normalize to 0-1 for rising posts which have less upvotes
          rawScore: post.score,
        };

        allMemes.push(memeObj);

        // --- ML Tracking Data Collection ---
        try {
          // Register the meme if we haven't seen it
          addTrackedPost({
            id: memeObj.id,
            title: memeObj.title,
            subreddit: sub,
            author: post.author || 'unknown',
            created_utc: post.created_utc
          });
          // Push current snapshot
          addSnapshot(memeObj.id, post.created_utc, post.ups, post.num_comments);
        } catch (e) {
          console.error(`Reddit Tracker Error:`, e.message);
        }
      }

      await sleep(REQUEST_DELAY);
    } catch (err) {
      console.error(`Reddit: Error scraping r/${sub}:`, err.message);
    }
  }

  // Sort by score/upvotes
  allMemes.sort((a, b) => b.upvotes - a.upvotes);

  console.log(`Reddit: Scraped ${allMemes.length} memes from ${SUBREDDITS.length} subreddits`);
  return allMemes;
}

export function redditMemeToMarket(meme) {
  // Convert a reddit scraped meme to a market entry
  const virality = meme.virality;
  const ageInHours = (Date.now() - meme.createdAt) / 3600000;
  const freshnessBonus = Math.max(0, 0.2 - ageInHours * 0.05);
  const yesPrice = parseFloat(Math.max(0.05, Math.min(0.95, 0.3 + virality * 0.5 + freshnessBonus + (Math.random() * 0.1 - 0.05))).toFixed(2));

  return {
    id: meme.id,
    title: meme.title,
    description: meme.description,
    image: meme.image,
    yesPrice,
    noPrice: parseFloat((1 - yesPrice).toFixed(2)),
    volume: Math.floor(meme.upvotes * 0.3 + Math.random() * 1000),
    totalShares: Math.floor(meme.upvotes * 0.5 + Math.random() * 2000),
    priceHistory: generatePriceHistory(meme, yesPrice),
    category: virality > 0.5 ? 'trending' : 'new',
    source: 'REDDIT',
    sourceUrl: meme.sourceUrl,
    timeLeft: calculateTimeLeft(meme.createdAt),
    createdAt: meme.createdAt,
    addedAt: Date.now(),
    comments: meme.comments,
    hot: virality > 0.6,
    resolved: false,
    question: `Will "${meme.title.slice(0, 40)}..." go viral this week?`,
    realData: true,
  };
}

function generatePriceHistory(meme, currentPrice) {
  const past = [];
  const prediction = [];
  
  // Age in hours (minimum 1)
  const ageInHours = Math.max(1, (Date.now() - meme.createdAt) / 3600000);
  
  // 1. Generate Past History
  // Number of points: 2 per hour, capping at 24 to keep the graph readable
  const pastPointsCount = Math.max(6, Math.min(24, Math.ceil(ageInHours * 2)));
  const startPrice = 0.10; // Start cheap
  
  for (let i = 0; i < pastPointsCount; i++) {
    const progress = i / (pastPointsCount - 1); // 0.0 to 1.0
    // Easing: easeOutQuad to model explosive early growth flattening out
    const ease = progress * (2 - progress);
    let price = startPrice + (currentPrice - startPrice) * ease;
    // Add micro-volatility
    price += (Math.random() - 0.5) * 0.03 * ease; 
    past.push(parseFloat(Math.max(0.01, Math.min(0.99, price)).toFixed(2)));
  }
  
  // Force exactly match current price at the intersection
  past[past.length - 1] = parseFloat(currentPrice.toFixed(2));
  
  // 2. Generate Future Prediction
  const velocity = meme.upvotes / ageInHours; // upvotes per hour
  
  let targetFuturePrice;
  if (velocity > 800) targetFuturePrice = Math.min(0.95, currentPrice + 0.35); // Mooning
  else if (velocity > 300) targetFuturePrice = Math.min(0.85, currentPrice + 0.15); // Rising
  else targetFuturePrice = Math.max(0.05, currentPrice - 0.40); // Dying/Decaying
  
  const futurePointsCount = 24;
  for (let i = 1; i <= futurePointsCount; i++) {
    const progress = i / futurePointsCount;
    const ease = 1 - Math.pow(1 - progress, 3); // smooth approach to target
    
    let price = currentPrice + (targetFuturePrice - currentPrice) * ease;
    // Tiny variance
    price += (Math.random() - 0.5) * 0.01; 
    prediction.push(parseFloat(Math.max(0.01, Math.min(0.99, price)).toFixed(2)));
  }
  
  return { past, prediction, targetFuturePrice };
}

function calculateTimeLeft(createdAt) {
  const ageMs = Date.now() - createdAt;
  const remainMs = Math.max(0, 7 * 86400000 - ageMs); // 7 day markets
  const days = Math.floor(remainMs / 86400000);
  const hours = Math.floor((remainMs % 86400000) / 3600000);
  return `${days}d ${hours}h`;
}
