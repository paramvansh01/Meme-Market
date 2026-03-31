import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize DB relative to the server folder directly, to persist across restarts cleanly
const dbPath = path.join(__dirname, '..', 'ml_data.sqlite');
const db = new Database(dbPath, { verbose: console.log });

// Enable performance pragmas
db.pragma('journal_mode = WAL');

// Initialize schema
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracked_posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subreddit TEXT NOT NULL,
      author TEXT,
      created_utc INTEGER NOT NULL,
      tracked_at INTEGER NOT NULL,
      last_snapshot_at INTEGER,
      viral_status INTEGER DEFAULT -1, -- -1: analyzing, 0: dead, 1: viral
      max_upvotes INTEGER DEFAULT 0,
      tracking_completed INTEGER DEFAULT 0 -- boolean indicating if we've stopped tracking
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS engagement_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      age_minutes INTEGER NOT NULL,
      upvotes INTEGER NOT NULL,
      comments INTEGER NOT NULL,
      FOREIGN KEY(post_id) REFERENCES tracked_posts(id)
    );
  `);
  
  // Index for fast polling of active posts
  db.exec(`CREATE INDEX IF NOT EXISTS idx_tracking_completed ON tracked_posts(tracking_completed)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_post_id ON engagement_snapshots(post_id)`);
}

initSchema();

export function addTrackedPost(post) {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO tracked_posts (id, title, subreddit, author, created_utc, tracked_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  return stmt.run(post.id, post.title, post.subreddit, post.author || 'unknown', post.created_utc, Date.now());
}

export function getActivePosts() {
  // Get all posts that are not completed
  const stmt = db.prepare(`SELECT * FROM tracked_posts WHERE tracking_completed = 0`);
  return stmt.all();
}

export function addSnapshot(postId, createdUtc, upvotes, comments) {
  const now = Date.now();
  const ageMinutes = Math.floor((now - (createdUtc * 1000)) / 60000); // created_utc is strictly Reddit timestamp in sec
  
  db.transaction(() => {
    // Insert snapshot
    db.prepare(`
      INSERT INTO engagement_snapshots (post_id, timestamp, age_minutes, upvotes, comments)
      VALUES (?, ?, ?, ?, ?)
    `).run(postId, now, ageMinutes, upvotes, comments);

    // Update max upvotes and last_snapshot_at on the main post
    db.prepare(`
      UPDATE tracked_posts 
      SET max_upvotes = MAX(max_upvotes, ?), last_snapshot_at = ?
      WHERE id = ?
    `).run(upvotes, now, postId);
  })();
}

export function completeTracking(postId, viralStatus) {
  const stmt = db.prepare(`
    UPDATE tracked_posts
    SET tracking_completed = 1, viral_status = ?
    WHERE id = ?
  `);
  stmt.run(viralStatus, postId);
}

export default db;
