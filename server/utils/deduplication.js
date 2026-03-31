// Deduplication utility - prevents same meme from appearing twice

// Jaccard similarity between two sets of words
function jaccardSimilarity(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2);
}

export function isDuplicate(newMeme, existingMemes, threshold = 0.5) {
  const newTokens = tokenize(newMeme.title);

  for (const existing of existingMemes) {
    // Exact URL match
    if (newMeme.image && existing.image && newMeme.image === existing.image) {
      return { isDup: true, reason: 'Same image URL', matchedWith: existing.id };
    }

    // Title similarity
    const existingTokens = tokenize(existing.title);
    const similarity = jaccardSimilarity(newTokens, existingTokens);

    if (similarity >= threshold) {
      return {
        isDup: true,
        reason: `Title similarity: ${(similarity * 100).toFixed(0)}%`,
        matchedWith: existing.id,
      };
    }
  }

  return { isDup: false };
}

export function deduplicateMemes(memes) {
  const unique = [];

  for (const meme of memes) {
    const check = isDuplicate(meme, unique, 0.5);
    if (!check.isDup) {
      unique.push(meme);
    }
  }

  const removed = memes.length - unique.length;
  if (removed > 0) {
    console.log(`Dedup: Removed ${removed} duplicate memes (${unique.length} remaining)`);
  }

  return unique;
}
