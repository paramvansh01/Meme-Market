// Event Detector - analyzes scraped memes to detect trending events/topics

const EVENT_KEYWORDS = {
  'Tech': ['ai', 'chatgpt', 'gemini', 'openai', 'apple', 'google', 'microsoft', 'spacex', 'tesla', 'elon', 'robot', 'iphone', 'android', 'crypto', 'bitcoin', 'nvidia', 'vr', 'metaverse', 'starship', 'launch'],
  'Politics': ['election', 'president', 'vote', 'congress', 'senate', 'democrat', 'republican', 'trump', 'biden', 'debate', 'campaign', 'government', 'political', 'policy', 'supreme court'],
  'Sports': ['nfl', 'nba', 'super bowl', 'world cup', 'olympics', 'football', 'basketball', 'soccer', 'cricket', 'champion', 'playoffs', 'finals', 'touchdown', 'goal'],
  'Pop Culture': ['oscar', 'grammy', 'netflix', 'movie', 'celebrity', 'taylor swift', 'beyonce', 'album', 'concert', 'tv show', 'streaming', 'disney', 'marvel', 'anime'],
  'Crypto': ['bitcoin', 'ethereum', 'crypto', 'nft', 'defi', 'blockchain', 'hodl', 'moon', 'bull', 'bear', 'altcoin', 'trading', 'pump', 'dump', 'whale'],
  'Gaming': ['game', 'gaming', 'steam', 'playstation', 'xbox', 'nintendo', 'fortnite', 'minecraft', 'elden ring', 'gta', 'valorant', 'league', 'esports'],
};

const CATEGORY_EMOJIS = {
  'Tech': '🚀',
  'Politics': '🗳️',
  'Sports': '🏈',
  'Pop Culture': '🎬',
  'Crypto': '💰',
  'Gaming': '🎮',
};

export function detectEvents(memes) {
  const events = [];
  const categoryMemes = {};

  // Group memes by detected category
  for (const meme of memes) {
    const titleLower = (meme.title + ' ' + (meme.description || '')).toLowerCase();

    for (const [category, keywords] of Object.entries(EVENT_KEYWORDS)) {
      const matchedKeywords = keywords.filter(kw => titleLower.includes(kw));
      if (matchedKeywords.length > 0) {
        if (!categoryMemes[category]) categoryMemes[category] = [];
        categoryMemes[category].push({
          ...meme,
          matchedKeywords,
          relevanceScore: matchedKeywords.length,
        });
      }
    }
  }

  // Create events from categories that have enough memes
  for (const [category, catMemes] of Object.entries(categoryMemes)) {
    if (catMemes.length < 1) continue;

    // Sort by relevance and virality
    catMemes.sort((a, b) => (b.relevanceScore + b.virality) - (a.relevanceScore + a.virality));

    // Find the most common keywords to generate event title
    const keywordCounts = {};
    for (const m of catMemes) {
      for (const kw of m.matchedKeywords) {
        keywordCounts[kw] = (keywordCounts[kw] || 0) + 1;
      }
    }
    const topKeyword = Object.entries(keywordCounts)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || category;

    const emoji = CATEGORY_EMOJIS[category] || '📌';

    events.push({
      id: `event-${category.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      title: `${emoji} ${capitalize(topKeyword)} Memes Trending`,
      description: `${catMemes.length} meme(s) detected related to ${category.toLowerCase()} topics. Keywords: ${Object.keys(keywordCounts).slice(0, 5).join(', ')}`,
      category,
      timestamp: Date.now(),
      active: true,
      detectedMemes: catMemes.slice(0, 6).map(m => ({
        title: m.title,
        source: m.source,
        virality: m.virality,
        inMarket: false,
        id: m.id,
        image: m.image,
      })),
    });
  }

  // Sort events by number of detected memes
  events.sort((a, b) => b.detectedMemes.length - a.detectedMemes.length);

  console.log(`Events: Detected ${events.length} trending events`);
  return events;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
