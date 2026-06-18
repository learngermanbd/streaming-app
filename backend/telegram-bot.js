const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

class StreamBot {
  constructor(token, dbPath = path.join(__dirname, 'sportzfy.db')) {
    this.bot = new TelegramBot(token, { polling: true });
    this.db = new DatabaseSync(dbPath);
    this.pendingSubmissions = new Map();
    this.setupCommands();
  }

  setupCommands() {
    this.bot.onText(/\/start/, (msg) => {
      const welcome = `🎬 *Stream Link Submitter Bot*

Send me working stream links and I'll add them to the app!

*Commands:*
/submit <url> <channel> — Submit a stream link
/channels — Available channels
/status <id> — Check link health
/mystats — Your stats

*Example:*
/submit https://example.com/stream.m3u8 Star Sports 1`;
      this.bot.sendMessage(msg.chat.id, welcome, { parse_mode: 'Markdown' });
      this.registerUser(msg);
    });

    this.bot.onText(/\/submit (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const input = match[1].trim();
      const parts = input.match(/(https?:\/\/[^\s]+)\s+(.+)/);

      if (!parts) {
        return this.bot.sendMessage(chatId,
          '❌ *Invalid format!*\nUse: /submit <url> <channel name>',
          { parse_mode: 'Markdown' });
      }

      const [, url, channelName] = parts;
      const statusMsg = await this.bot.sendMessage(chatId,
        `🔍 *Validating...*\nURL: \`${url}\`\nChannel: ${channelName}`,
        { parse_mode: 'Markdown' });

      const validation = await this.validateStream(url);

      if (!validation.valid) {
        return this.bot.editMessageText(
          `❌ *Validation Failed*\n${validation.reason}`,
          { chat_id: chatId, message_id: statusMsg.message_id, parse_mode: 'Markdown' });
      }

      let channel = this.db.prepare('SELECT id FROM channels WHERE name = ?').get(channelName);
      if (!channel) {
        this.pendingSubmissions.set(chatId, { url, channelName, statusMsgId: statusMsg.message_id });
        return this.bot.sendMessage(chatId,
          `Channel "${channelName}" not found. Create it?`,
          { reply_markup: { inline_keyboard: [[
            { text: '✅ Yes, create', callback_data: `create_${encodeURIComponent(channelName)}` },
            { text: '❌ Cancel', callback_data: 'cancel' }
          ]] } });
      }

      this.addStreamLink(chatId, msg, channel.id, channelName, url, validation, statusMsg.message_id);
    });

    this.bot.on('callback_query', async (query) => {
      const chatId = query.message.chat.id;
      const data = query.data;

      if (data === 'cancel') {
        this.pendingSubmissions.delete(chatId);
        return this.bot.answerCallbackQuery(query.id, { text: 'Cancelled' });
      }

      if (data.startsWith('create_')) {
        const channelName = decodeURIComponent(data.replace('create_', ''));
        const pending = this.pendingSubmissions.get(chatId);
        if (!pending) return this.bot.answerCallbackQuery(query.id, { text: 'Session expired' });

        const cat = this.db.prepare('SELECT id FROM categories ORDER BY sort_order LIMIT 1').get();
        const result = this.db.prepare('INSERT INTO channels (category_id, name, logo, is_live, featured) VALUES (?, ?, ?, 0, 0)')
          .run(cat.id, channelName, '', 0, 0);

        const validation = await this.validateStream(pending.url);
        this.addStreamLink(chatId, query, result.lastInsertRowid, channelName, pending.url, validation, pending.statusMsgId);
        this.pendingSubmissions.delete(chatId);
        this.bot.answerCallbackQuery(query.id, { text: 'Channel created!' });
      }
    });

    this.bot.onText(/\/channels/, (msg) => {
      const channels = this.db.prepare(`
        SELECT c.name, cat.name as category, COUNT(sl.id) as links
        FROM channels c
        JOIN categories cat ON cat.id = c.category_id
        LEFT JOIN stream_links sl ON sl.channel_id = c.id
        GROUP BY c.id ORDER BY c.name
      `).all();

      const text = channels.map(c => `📺 *${c.name}* (${c.category}) — ${c.links} links`).join('\n');
      this.bot.sendMessage(msg.chat.id,
        `*Available Channels:*\n\n${text}\n\n_Total: ${channels.length} channels_`,
        { parse_mode: 'Markdown' });
    });

    this.bot.onText(/\/status (\d+)/, async (msg, match) => {
      const linkId = parseInt(match[1], 10);
      const link = this.db.prepare('SELECT * FROM stream_links WHERE id = ?').get(linkId);
      if (!link) return this.bot.sendMessage(msg.chat.id, '❌ Link not found');

      const validation = await this.validateStream(link.url);
      this.db.prepare(`UPDATE stream_links SET is_healthy = ?, last_checked = datetime('now') WHERE id = ?`)
        .run(validation.valid ? 1 : 0, linkId);

      this.bot.sendMessage(msg.chat.id,
        validation.valid ? `✅ Link #${linkId} is healthy` : `❌ Link #${linkId} is dead`,
        { parse_mode: 'Markdown' });
    });

    this.bot.onText(/\/mystats/, (msg) => {
      const user = this.db.prepare('SELECT * FROM telegram_users WHERE chat_id = ?').get(msg.chat.id);
      if (!user) return this.bot.sendMessage(msg.chat.id, 'No stats yet. Submit a link first!');
      this.bot.sendMessage(msg.chat.id,
        `📊 Submitted: ${user.links_submitted} | Accepted: ${user.links_accepted}`,
        { parse_mode: 'Markdown' });
    });
  }

  addStreamLink(chatId, msg, channelId, channelName, url, validation, statusMsgId) {
    this.db.prepare(`
      INSERT INTO stream_links (channel_id, label, url, quality, is_active, is_healthy, last_checked)
      VALUES (?, ?, ?, ?, 1, 1, datetime('now'))
    `).run(channelId, 'Community', url, validation.quality || 'Auto');

    const username = msg.from?.username || msg.message?.from?.username || 'unknown';
    this.db.prepare(`
      INSERT INTO telegram_users (chat_id, username, links_submitted, links_accepted)
      VALUES (?, ?, 1, 1)
      ON CONFLICT(chat_id) DO UPDATE SET
        links_submitted = links_submitted + 1,
        links_accepted = links_accepted + 1
    `).run(chatId, username);

    this.bot.editMessageText(
      `✅ *Approved!* ${channelName}\nQuality: ${validation.quality || 'Auto'}`,
      { chat_id: chatId, message_id: statusMsgId, parse_mode: 'Markdown' });
  }

  async validateStream(url) {
    try {
      const start = Date.now();
      const response = await axios.get(url, {
        timeout: 15000,
        responseType: 'text',
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: '*/*' }
      });
      const body = response.data;
      if (!body.trim().startsWith('#EXTM3U')) {
        return { valid: false, reason: 'Not a valid HLS playlist' };
      }
      let quality = 'Auto';
      const resMatch = body.match(/RESOLUTION=\d+x(\d+)/);
      if (resMatch) {
        const h = parseInt(resMatch[1], 10);
        quality = h >= 1080 ? '1080p' : h >= 720 ? '720p' : h >= 480 ? '480p' : '360p';
      }
      return { valid: true, quality, responseTime: Date.now() - start };
    } catch (err) {
      return { valid: false, reason: err.message };
    }
  }

  registerUser(msg) {
    const { id: chatId, username } = msg.from;
    this.db.prepare('INSERT OR IGNORE INTO telegram_users (chat_id, username) VALUES (?, ?)')
      .run(chatId, username || 'unknown');
  }
}

module.exports = StreamBot;

if (require.main === module) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || token === 'your_bot_token_here') {
    console.error('❌ Set TELEGRAM_BOT_TOKEN environment variable');
    process.exit(1);
  }
  new StreamBot(token);
  console.log('🤖 Telegram bot running...');
}
