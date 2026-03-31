import { getActivePosts, addSnapshot, completeTracking } from './trackerDb.js';

const TRACKING_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_AGE_MINUTES = 24 * 60; // 24 hours
const VIRAL_UPVOTE_THRESHOLD = 5000; // Hard threshold for classification

// Helper to chunk arrays
function chunkArray(array, size) {
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

export async function pollActivePosts() {
  try {
    const activePosts = getActivePosts();
    if (activePosts.length === 0) return;

    console.log(`[ML Tracker] Polling ${activePosts.length} active memes for engagement snapshots...`);

    // Reddit's /by_id/ endpoint accepts up to 100 comma-separated fullnames (t3_id)
    const chunks = chunkArray(activePosts, 100);

    for (const chunk of chunks) {
      // Create 't3_qwe123,t3_asd456' string
      const fullnames = chunk.map(post => `t3_${post.id.replace('reddit-', '')}`).join(',');
      const url = `https://www.reddit.com/by_id/${fullnames}.json`;

      const response = await fetch(url, {
        headers: { 'User-Agent': 'MemeMarketTracker/1.0' }
      });

      if (!response.ok) {
        console.error(`[ML Tracker] Failed batch fetch status=${response.status}`);
        continue;
      }

      const data = await response.json();
      const postsInfo = data?.data?.children || [];

      // Create a map to O(1) fetch the snapshot data
      const infoMap = new Map();
      postsInfo.forEach(({ data: post }) => {
        if (post && post.id) {
          infoMap.set(`reddit-${post.id}`, post);
        }
      });

      for (const trackedPost of chunk) {
        const liveData = infoMap.get(trackedPost.id);
        const ageMinutes = Math.floor((Date.now() - (trackedPost.created_utc * 1000)) / 60000);

        if (liveData) {
          // Add snapshot
          addSnapshot(trackedPost.id, trackedPost.created_utc, liveData.ups, liveData.num_comments);

          // Check if it reached max age (24 hours) or the post was deleted
          if (ageMinutes > MAX_AGE_MINUTES) {
            const viralStatus = Math.max(trackedPost.max_upvotes, liveData.ups) >= VIRAL_UPVOTE_THRESHOLD ? 1 : 0;
            completeTracking(trackedPost.id, viralStatus);
            console.log(`[ML Tracker] Completed tracking ${trackedPost.id}. Viral: ${viralStatus}`);
          }
        } else {
          // If post is completely missing from Reddit API (deleted/removed), stop tracking
          completeTracking(trackedPost.id, 0); // Mark dead
          console.log(`[ML Tracker] Terminated tracking ${trackedPost.id} (Deleted)`);
        }
      }

      // Small delay between batch chunks to respect rate limits
      await new Promise(r => setTimeout(r, 2000));
    }
  } catch (err) {
    console.error(`[ML Tracker] Polling error:`, err);
  }
}

let trackingLoop = null;

export function initTracker() {
  if (trackingLoop) return;
  console.log(`[ML Tracker] Job initialized. Background polling every 15m.`);
  
  // Run an initial poll slightly after startup
  setTimeout(pollActivePosts, 10000);
  
  // Schedule regular polling
  trackingLoop = setInterval(pollActivePosts, TRACKING_INTERVAL_MS);
}
