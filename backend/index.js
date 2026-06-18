const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const axios = require('axios');

const PORT = process.env.PORT || 3000;
const dbPath = path.join(__dirname, 'sportzfy.db');
const db = new DatabaseSync(dbPath);

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use('/admin', express.static(path.join(__dirname, '..', 'admin')));

function getConfig() {
  const rows = db.prepare('SELECT key, value FROM app_config').all();
  const config = {};
  for (const row of rows) config[row.key] = row.value;
  return config;
}

app.get('/api/v1/config', (req, res) => {
  const config = getConfig();
  res.json({
    app_name: config.app_name || 'StreamApp',
    app_version: config.app_version || '1.0.0',
    min_version: config.min_version || '1.0.0',
    api_base: config.api_base || `http://localhost:${PORT}/api/v1`,
    features: JSON.parse(config.features || '{}'),
    theme: JSON.parse(config.theme || '{}')
  });
});

app.get('/api/v1/categories', (req, res) => {
  const categories = db.prepare(`
    SELECT c.*, COUNT(ch.id) as channel_count
    FROM categories c
    LEFT JOIN channels ch ON ch.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order
  `).all();
  res.json(categories);
});

app.get('/api/v1/channels/:categoryId', (req, res) => {
  const categoryId = parseInt(req.params.categoryId, 10);
  const channels = db.prepare(`
    SELECT ch.*, COUNT(sl.id) as link_count
    FROM channels ch
    LEFT JOIN stream_links sl ON sl.channel_id = ch.id AND sl.is_active = 1 AND sl.is_healthy = 1
    WHERE ch.category_id = ?
    GROUP BY ch.id
    ORDER BY ch.featured DESC, ch.name
  `).all(categoryId);
  res.json(channels);
});

app.get('/api/v1/stream/:channelId', (req, res) => {
  const channelId = parseInt(req.params.channelId, 10);
  const channel = db.prepare('SELECT * FROM channels WHERE id = ?').get(channelId);
  if (!channel) return res.status(404).json({ error: 'Channel not found' });

  const links = db.prepare(`
    SELECT id, label, url, quality, is_healthy, last_checked
    FROM stream_links
    WHERE channel_id = ? AND is_active = 1
    ORDER BY is_healthy DESC, quality DESC
  `).all(channelId);

  res.json({ channel, links });
});

app.get('/api/v1/live', (req, res) => {
  const events = db.prepare(`
    SELECT le.*, ch.name as channel_name, ch.logo as channel_logo
    FROM live_events le
    LEFT JOIN channels ch ON ch.id = le.channel_id
    WHERE le.is_live = 1
    ORDER BY le.starts_at DESC
  `).all();

  const liveChannels = db.prepare(`
    SELECT ch.*, cat.name as category_name
    FROM channels ch
    JOIN categories cat ON cat.id = ch.category_id
    WHERE ch.is_live = 1
    ORDER BY ch.featured DESC
  `).all();

  res.json({ events, liveChannels });
});

app.get('/api/v1/search', (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);

  const results = db.prepare(`
    SELECT ch.*, cat.name as category_name
    FROM channels ch
    JOIN categories cat ON cat.id = ch.category_id
    WHERE ch.name LIKE ?
    ORDER BY ch.featured DESC, ch.name
    LIMIT 50
  `).all(`%${q}%`);
  res.json(results);
});

app.post('/api/v1/analytics', (req, res) => {
  const { event_name, params, device_id } = req.body;
  if (!event_name) return res.status(400).json({ error: 'event_name required' });

  db.prepare('INSERT INTO analytics_events (event_name, params, device_id) VALUES (?, ?, ?)')
    .run(event_name, JSON.stringify(params || {}), device_id || 'unknown');
  res.json({ ok: true });
});

app.post('/api/v1/crash-report', (req, res) => {
  const { message, stack, device_id } = req.body;
  db.prepare('INSERT INTO analytics_events (event_name, params, device_id) VALUES (?, ?, ?)')
    .run('crash', JSON.stringify({ message, stack }), device_id || 'unknown');
  res.json({ ok: true });
});

app.get('/api/v1/admin/stats', (req, res) => {
  res.json({
    categories: db.prepare('SELECT COUNT(*) as c FROM categories').get().c,
    channels: db.prepare('SELECT COUNT(*) as c FROM channels').get().c,
    stream_links: db.prepare('SELECT COUNT(*) as c FROM stream_links').get().c,
    healthy_links: db.prepare('SELECT COUNT(*) as c FROM stream_links WHERE is_healthy = 1 AND is_active = 1').get().c,
    analytics_events: db.prepare('SELECT COUNT(*) as c FROM analytics_events').get().c,
    telegram_users: db.prepare('SELECT COUNT(*) as c FROM telegram_users').get().c
  });
});

app.get('/api/v1/admin/channels', (req, res) => {
  const channels = db.prepare(`
    SELECT ch.*, cat.name as category_name,
      COUNT(sl.id) as total_links,
      SUM(CASE WHEN sl.is_healthy = 1 AND sl.is_active = 1 THEN 1 ELSE 0 END) as healthy_links
    FROM channels ch
    JOIN categories cat ON cat.id = ch.category_id
    LEFT JOIN stream_links sl ON sl.channel_id = ch.id
    GROUP BY ch.id
    ORDER BY cat.sort_order, ch.name
  `).all();
  res.json(channels);
});

app.get('/api/v1/admin/analytics', (req, res) => {
  const events = db.prepare(`
    SELECT event_name, COUNT(*) as count
    FROM analytics_events
    GROUP BY event_name
    ORDER BY count DESC
  `).all();
  res.json(events);
});

// ===== ADMIN CRUD: Categories =====

app.post('/api/v1/admin/categories', (req, res) => {
  const { name, slug, icon_url, sort_order } = req.body;
  if (!name || !slug) return res.status(400).json({ error: 'name and slug required' });
  const existing = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug);
  if (existing) return res.status(409).json({ error: 'Category slug already exists' });
  const result = db.prepare('INSERT INTO categories (name, slug, icon_url, sort_order) VALUES (?, ?, ?, ?)')
    .run(name, slug, icon_url || '', sort_order || 0);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(category);
});

app.put('/api/v1/admin/categories/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, slug, icon_url, sort_order } = req.body;
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  db.prepare('UPDATE categories SET name = ?, slug = ?, icon_url = ?, sort_order = ? WHERE id = ?')
    .run(
      name || existing.name,
      slug || existing.slug,
      icon_url !== undefined ? icon_url : existing.icon_url,
      sort_order !== undefined ? sort_order : existing.sort_order,
      id
    );
  const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/v1/admin/categories/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  const channelIds = db.prepare('SELECT id FROM channels WHERE category_id = ?').all(id).map(r => r.id);
  for (const chId of channelIds) {
    db.prepare('DELETE FROM stream_links WHERE channel_id = ?').run(chId);
  }
  db.prepare('DELETE FROM channels WHERE category_id = ?').run(id);
  db.prepare('DELETE FROM m3u_schedules WHERE target_category_id = ?').run(id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ ok: true, deleted: existing.name });
});

// ===== ADMIN CRUD: Channels =====

app.post('/api/v1/admin/channels', (req, res) => {
  const { category_id, name, logo, is_live, featured } = req.body;
  if (!category_id || !name) return res.status(400).json({ error: 'category_id and name required' });
  const catExists = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
  if (!catExists) return res.status(404).json({ error: 'Category not found' });
  const result = db.prepare('INSERT INTO channels (category_id, name, logo, is_live, featured) VALUES (?, ?, ?, ?, ?)')
    .run(category_id, name, logo || '', is_live ? 1 : 0, featured ? 1 : 0);
  const channel = db.prepare('SELECT ch.*, cat.name as category_name FROM channels ch JOIN categories cat ON cat.id = ch.category_id WHERE ch.id = ?').get(result.lastInsertRowid);
  res.status(201).json(channel);
});

app.put('/api/v1/admin/channels/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { category_id, name, logo, is_live, featured } = req.body;
  const existing = db.prepare('SELECT * FROM channels WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Channel not found' });
  db.prepare('UPDATE channels SET category_id = ?, name = ?, logo = ?, is_live = ?, featured = ? WHERE id = ?')
    .run(
      category_id || existing.category_id,
      name || existing.name,
      logo !== undefined ? logo : existing.logo,
      is_live !== undefined ? (is_live ? 1 : 0) : existing.is_live,
      featured !== undefined ? (featured ? 1 : 0) : existing.featured,
      id
    );
  const updated = db.prepare('SELECT ch.*, cat.name as category_name FROM channels ch JOIN categories cat ON cat.id = ch.category_id WHERE ch.id = ?').get(id);
  res.json(updated);
});

app.delete('/api/v1/admin/channels/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM channels WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Channel not found' });
  db.prepare('DELETE FROM stream_links WHERE channel_id = ?').run(id);
  db.prepare('UPDATE live_events SET channel_id = NULL WHERE channel_id = ?').run(id);
  db.prepare('DELETE FROM channels WHERE id = ?').run(id);
  res.json({ ok: true, deleted: existing.name });
});

// ===== ADMIN CRUD: Stream Links =====

app.get('/api/v1/admin/links/:channelId', (req, res) => {
  const channelId = parseInt(req.params.channelId, 10);
  const links = db.prepare('SELECT * FROM stream_links WHERE channel_id = ? ORDER BY quality DESC, id').all(channelId);
  res.json(links);
});

app.post('/api/v1/admin/links', (req, res) => {
  const { channel_id, label, url, quality, is_active } = req.body;
  if (!channel_id || !url) return res.status(400).json({ error: 'channel_id and url required' });
  const chExists = db.prepare('SELECT id FROM channels WHERE id = ?').get(channel_id);
  if (!chExists) return res.status(404).json({ error: 'Channel not found' });
  const result = db.prepare('INSERT INTO stream_links (channel_id, label, url, quality, is_active, is_healthy) VALUES (?, ?, ?, ?, ?, 1)')
    .run(channel_id, label || 'Server', url, quality || 'Auto', is_active !== undefined ? (is_active ? 1 : 0) : 1);
  const link = db.prepare('SELECT * FROM stream_links WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(link);
});

app.put('/api/v1/admin/links/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { label, url, quality, is_active } = req.body;
  const existing = db.prepare('SELECT * FROM stream_links WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Link not found' });
  db.prepare('UPDATE stream_links SET label = ?, url = ?, quality = ?, is_active = ? WHERE id = ?')
    .run(
      label || existing.label,
      url || existing.url,
      quality || existing.quality,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      id
    );
  const updated = db.prepare('SELECT * FROM stream_links WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/v1/admin/links/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM stream_links WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Link not found' });
  db.prepare('DELETE FROM stream_links WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ===== ADMIN CRUD: App Config =====

app.get('/api/v1/admin/config', (req, res) => {
  const config = db.prepare('SELECT * FROM app_config ORDER BY key').all();
  res.json(config);
});

app.put('/api/v1/admin/config', (req, res) => {
  const { key, value } = req.body;
  if (!key) return res.status(400).json({ error: 'key required' });
  db.prepare('INSERT OR REPLACE INTO app_config (key, value) VALUES (?, ?)').run(key, String(value));
  res.json({ ok: true, key, value: String(value) });
});

app.delete('/api/v1/admin/config/:key', (req, res) => {
  const key = req.params.key;
  db.prepare('DELETE FROM app_config WHERE key = ?').run(key);
  res.json({ ok: true });
});

// ===== ADMIN: Health Check =====

app.post('/api/v1/admin/check-health', async (req, res) => {
  const links = db.prepare('SELECT id, url FROM stream_links WHERE is_active = 1').all();
  let healthy = 0, dead = 0;
  for (const link of links) {
    const isHealthy = await validateStream(link.url);
    db.prepare('UPDATE stream_links SET is_healthy = ?, last_checked = datetime(\'now\') WHERE id = ?')
      .run(isHealthy ? 1 : 0, link.id);
    if (isHealthy) healthy++; else dead++;
  }
  res.json({ ok: true, checked: links.length, healthy, dead });
});

// ===== ADMIN: Telegram Users =====

app.get('/api/v1/admin/telegram-users', (req, res) => {
  const users = db.prepare('SELECT * FROM telegram_users ORDER BY created_at DESC').all();
  res.json(users);
});

// ===== ADMIN: Crash Logs =====

app.get('/api/v1/admin/crash-logs', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 100, 500);
  const offset = Math.max(parseInt(req.query.offset) || 0, 0);
  const total = db.prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_name = 'crash' OR event_name LIKE 'error_%'").get().c;
  const logs = db.prepare(`
    SELECT id, event_name, params, device_id, created_at
    FROM analytics_events
    WHERE event_name = 'crash' OR event_name LIKE 'error_%'
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);
  res.json({ total, logs: logs.map(l => ({ ...l, params: l.params ? JSON.parse(l.params) : null })) });
});

// ===== M3U Shared Parsing Logic =====

function parseM3U(body) {
  if (!body.includes('#EXTM3U')) return null;

  const lines = body.split(/\r?\n/);
  const parsed = [];
  let currentExtinf = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('#EXTINF:')) {
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const groupTitle = groupMatch ? groupMatch[1].trim() : null;
      const nameMatch = line.match(/,([^,]+)$/);
      const name = nameMatch ? nameMatch[1].trim() : null;
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const logo = logoMatch ? logoMatch[1] : null;
      currentExtinf = { groupTitle, name, logo };
    } else if (currentExtinf && line && !line.startsWith('#')) {
      parsed.push({
        groupTitle: currentExtinf.groupTitle,
        name: currentExtinf.name || 'Unknown Channel',
        logo: currentExtinf.logo || '',
        url: line
      });
      currentExtinf = null;
    }
  }

  return parsed.length > 0 ? parsed : null;
}

function importParsedEntries(parsed, targetCategoryId) {
  const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name, slug, icon_url, sort_order) VALUES (?, ?, ?, ?)');
  const getCategory = db.prepare('SELECT id FROM categories WHERE slug = ?');
  const insertChannel = db.prepare('INSERT OR IGNORE INTO channels (category_id, name, logo, is_live, featured) VALUES (?, ?, ?, 1, 0)');
  const getChannel = db.prepare('SELECT id FROM channels WHERE name = ? AND category_id = ?');
  const insertLink = db.prepare('INSERT OR IGNORE INTO stream_links (channel_id, label, url, quality, is_active, is_healthy) VALUES (?, ?, ?, \'Auto\', 1, 1)');

  let stats = { categoriesCreated: 0, categoriesSkipped: 0, channelsCreated: 0, channelsSkipped: 0, linksAdded: 0 };

  for (const entry of parsed) {
    let catId = null;
    if (targetCategoryId) {
      catId = targetCategoryId;
    } else if (entry.groupTitle) {
      const slug = entry.groupTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const existing = getCategory.get(slug);
      if (existing) {
        catId = existing.id;
        stats.categoriesSkipped++;
      } else {
        insertCategory.run(entry.groupTitle, slug, '', 0);
        const created = getCategory.get(slug);
        if (created) {
          catId = created.id;
          stats.categoriesCreated++;
        }
      }
    } else {
      const firstCat = db.prepare('SELECT id FROM categories ORDER BY sort_order LIMIT 1').get();
      if (firstCat) catId = firstCat.id;
    }

    if (!catId) continue;

    const existingCh = getChannel.get(entry.name, catId);
    let chId = existingCh ? existingCh.id : null;

    if (existingCh) {
      stats.channelsSkipped++;
    } else {
      const result = insertChannel.run(catId, entry.name, entry.logo);
      if (result.changes > 0) {
        chId = result.lastInsertRowid;
        stats.channelsCreated++;
      } else {
        const retry = getChannel.get(entry.name, catId);
        if (retry) chId = retry.id;
      }
    }

    if (!chId) continue;

    const existingLink = db.prepare('SELECT id FROM stream_links WHERE url = ?').get(entry.url);
    if (!existingLink) {
      insertLink.run(chId, 'M3U Import', entry.url);
      stats.linksAdded++;
    }
  }

  return stats;
}

function buildImportResponse(parsed, stats) {
  return {
    ok: true,
    totalParsed: parsed.length,
    stats,
    sampleChannels: parsed.slice(0, 5).map(e => ({ name: e.name, group: e.groupTitle, url: e.url.substring(0, 60) }))
  };
}

// ===== ADMIN: M3U Import from URL =====

app.post('/api/v1/admin/import-m3u', async (req, res) => {
  const { url, targetCategoryId } = req.body;
  if (!url) return res.status(400).json({ error: 'url required' });

  try {
    const response = await axios.get(url, {
      timeout: 30000,
      responseType: 'text',
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });

    const parsed = parseM3U(response.data);
    if (!parsed) return res.status(400).json({ error: 'Not a valid M3U playlist — missing #EXTM3U header or no channels found' });

    const stats = importParsedEntries(parsed, targetCategoryId);
    res.json(buildImportResponse(parsed, stats));

  } catch (err) {
    res.status(500).json({ error: 'Import failed: ' + err.message });
  }
});

// ===== ADMIN: M3U Import from Raw Text =====

app.post('/api/v1/admin/import-m3u-text', (req, res) => {
  const { content, targetCategoryId } = req.body;
  if (!content) return res.status(400).json({ error: 'content required — paste your M3U playlist text' });
  if (typeof content !== 'string' || content.length < 20) {
    return res.status(400).json({ error: 'Content too short — paste a valid M3U playlist' });
  }

  const parsed = parseM3U(content);
  if (!parsed) return res.status(400).json({ error: 'Not a valid M3U playlist — missing #EXTM3U header or no channels found' });

  const stats = importParsedEntries(parsed, targetCategoryId);
  res.json(buildImportResponse(parsed, stats));
});

// ===== ADMIN: M3U Schedules =====

app.get('/api/v1/admin/schedules', (req, res) => {
  const schedules = db.prepare('SELECT * FROM m3u_schedules ORDER BY created_at DESC').all();
  res.json(schedules);
});

app.post('/api/v1/admin/schedules', (req, res) => {
  const { name, url, target_category_id, interval_hours } = req.body;
  if (!name || !url) return res.status(400).json({ error: 'name and url required' });
  const result = db.prepare('INSERT INTO m3u_schedules (name, url, target_category_id, interval_hours) VALUES (?, ?, ?, ?)')
    .run(name, url, target_category_id || null, interval_hours || 24);
  const schedule = db.prepare('SELECT * FROM m3u_schedules WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(schedule);
});

app.put('/api/v1/admin/schedules/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, url, target_category_id, interval_hours, is_active } = req.body;
  const existing = db.prepare('SELECT * FROM m3u_schedules WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Schedule not found' });
  db.prepare('UPDATE m3u_schedules SET name = ?, url = ?, target_category_id = ?, interval_hours = ?, is_active = ? WHERE id = ?')
    .run(
      name || existing.name,
      url || existing.url,
      target_category_id !== undefined ? target_category_id : existing.target_category_id,
      interval_hours || existing.interval_hours,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      id
    );
  const updated = db.prepare('SELECT * FROM m3u_schedules WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/v1/admin/schedules/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.prepare('DELETE FROM m3u_schedules WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/v1/admin/schedules/:id/run', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const schedule = db.prepare('SELECT * FROM m3u_schedules WHERE id = ?').get(id);
  if (!schedule) return res.status(404).json({ error: 'Schedule not found' });

  const result = await executeSchedule(schedule);
  if (result.error) return res.status(500).json({ error: result.error });
  res.json({ ok: true, stats: result.stats });
});

async function executeSchedule(schedule) {
  try {
    const response = await axios.get(schedule.url, {
      timeout: 30000,
      responseType: 'text',
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const parsed = parseM3U(response.data);
    if (!parsed) throw new Error('Invalid M3U playlist');

    const stats = importParsedEntries(parsed, schedule.target_category_id);
    const resultData = { channelsCreated: stats.channelsCreated, channelsSkipped: stats.channelsSkipped, linksAdded: stats.linksAdded, totalParsed: parsed.length };
    db.prepare("UPDATE m3u_schedules SET last_run_at = datetime('now'), last_result = ? WHERE id = ?")
      .run(JSON.stringify(resultData), schedule.id);
    return { stats, parsed };
  } catch (err) {
    db.prepare("UPDATE m3u_schedules SET last_run_at = datetime('now'), last_result = ? WHERE id = ?")
      .run(JSON.stringify({ error: err.message }), schedule.id);
    return { error: err.message };
  }
}

async function runDueSchedules() {
  const dueSchedules = db.prepare(`
    SELECT * FROM m3u_schedules
    WHERE is_active = 1
    AND (last_run_at IS NULL OR datetime(last_run_at, '+' || interval_hours || ' hours') <= datetime('now'))
  `).all();

  for (const schedule of dueSchedules) {
    console.log(`⏰ Running schedule "${schedule.name}"...`);
    const result = await executeSchedule(schedule);
    if (result.error) {
      console.log(`  ❌ Failed: ${result.error}`);
    } else {
      console.log(`  ✅ ${result.stats.channelsCreated} new, ${result.stats.channelsSkipped} existing, ${result.stats.linksAdded} links added`);
    }
  }
}

// ===== ADMIN: Live Events =====

app.post('/api/v1/admin/live-events', (req, res) => {
  const { title, channel_id, starts_at, is_live } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const result = db.prepare('INSERT INTO live_events (title, channel_id, starts_at, is_live) VALUES (?, ?, ?, ?)')
    .run(title, channel_id || null, starts_at || new Date().toISOString(), is_live ? 1 : 0);
  const event = db.prepare('SELECT * FROM live_events WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(event);
});

app.put('/api/v1/admin/live-events/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM live_events WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Event not found' });
  const { title, channel_id, starts_at, is_live } = req.body;
  const updated = db.prepare('UPDATE live_events SET title = ?, channel_id = ?, starts_at = ?, is_live = ? WHERE id = ?')
    .run(
      title || existing.title,
      channel_id !== undefined ? channel_id : existing.channel_id,
      starts_at || existing.starts_at,
      is_live !== undefined ? (is_live ? 1 : 0) : existing.is_live,
      id
    );
  const event = db.prepare('SELECT le.*, ch.name as channel_name FROM live_events le LEFT JOIN channels ch ON ch.id = le.channel_id WHERE le.id = ?').get(id);
  res.json(event);
});

app.delete('/api/v1/admin/live-events/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  db.prepare('DELETE FROM live_events WHERE id = ?').run(id);
  res.json({ ok: true });
});

async function validateStream(url) {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      responseType: 'text',
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    if (response.data.includes('#EXTM3U')) return true;
    if (url.endsWith('.ts')) return response.status === 200;
    if (url.includes('.m3u8')) return response.data.length > 50;
    return response.status === 200;
  } catch {
    return false;
  }
}

async function checkAllStreams() {
  const links = db.prepare('SELECT id, url FROM stream_links WHERE is_active = 1').all();
  let ok = 0, dead = 0;
  for (const link of links) {
    const healthy = await validateStream(link.url);
    db.prepare(`UPDATE stream_links SET is_healthy = ?, last_checked = datetime('now') WHERE id = ?`)
      .run(healthy ? 1 : 0, link.id);
    if (healthy) ok++; else dead++;
  }
  console.log(`Health check: ${ok} ok, ${dead} dead`);
}

if (!fs.existsSync(dbPath)) {
  console.log('Database not found. Running seed...');
  require('./seed.js').seed();
} else {
  require('./seed.js').initSchema(db);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 StreamApp API running on http://localhost:${PORT}`);
  console.log(`📊 Admin dashboard: http://localhost:${PORT}/admin`);
  console.log(`📡 API base: http://localhost:${PORT}/api/v1`);

  checkAllStreams();
  setInterval(checkAllStreams, 300_000);

  // Start M3U schedule checker (runs every 60 seconds)
  runDueSchedules();
  setInterval(runDueSchedules, 60_000);
});

module.exports = { app, db };
