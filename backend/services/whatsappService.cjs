const { default: makeWASocket, DisconnectReason, useMultiFileAuthState, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const whatsappLogModel = require('../models/whatsappLogModel.cjs');

const AUTH_DIR = path.join(__dirname, '..', 'auth_info_baileys');
const CONTACTS_FILE = path.join(AUTH_DIR, 'contacts_store.json');

class WhatsAppService {
  constructor() {
    this.sock = null;
    this.isConnected = false;
    this.status = 'disconnected'; // 'disconnected' | 'qr_ready' | 'connected' | 'phone_offline' | 'logged_out'
    this.qrDataUrl = null;
    this.connectedNumber = null;
    this.lastError = null;
    this.reconnectTimer = null;
    this.isInitializing = false;
    this.heartbeatTimer = null;
    this.lastDisconnectTime = null;
    this.reconnectAttempts = 0;
    this.isClosing = false;

    // Source phone contacts directory
    this.contacts = new Map();

    // Ensure auth directory exists
    if (!fs.existsSync(AUTH_DIR)) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
    }

    // Load persisted contacts on startup
    this.loadContactsFromDisk();
    this.enrichContactsWithDatabase().catch(() => {});

    // Initialize socket connection
    this.init();

    // Start background heartbeat
    this.startHeartbeat();
  }

  startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(async () => {
      try {
        if (this.isConnected && this.sock) {
          // Send active presence update to maintain online session
          await this.sock.sendPresenceUpdate('available').catch(() => {});
        } else if (this.status === 'phone_offline' && !this.isInitializing && !this.reconnectTimer) {
          // Only attempt a gentle background check if 45s passed since last disconnect
          const timeSinceDisconnect = Date.now() - (this.lastDisconnectTime || 0);
          if (timeSinceDisconnect > 45000) {
            console.log('[WhatsApp Heartbeat] Phone was offline. Checking if back online...');
            this.reconnect();
          }
        }
      } catch (_) {}
    }, 30000);
  }

  async closeCurrentSocket() {
    if (this.sock) {
      try {
        this.isClosing = true;
        if (this.sock.ev) {
          this.sock.ev.removeAllListeners();
        }
        if (this.sock.ws) {
          this.sock.ws.removeAllListeners();
          // Keep a no-op error handler so closing a still-connecting WebSocket never crashes Node
          this.sock.ws.on('error', () => {});
        }
        this.sock.end(undefined);
      } catch (_) {}
      this.sock = null;
    }
  }

  async init() {
    if (this.isInitializing) return;
    this.isInitializing = true;
    this.isClosing = false;

    try {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }

      // Crucial: Cleanly destroy any existing socket before opening a new one to prevent 440 conflict storms
      await this.closeCurrentSocket();
      this.isClosing = false;

      const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

      const logger = pino({ level: 'silent' });

      this.sock = makeWASocket({
        auth: state,
        logger,
        printQRInTerminal: false,
        browser: ['Inventory ERP', 'Chrome', '1.0.0'],
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 25000,
        defaultQueryTimeoutMs: 20000,
      });

      this.sock.ev.on('creds.update', saveCreds);

      // Contact and Chat Sync Listeners
      this.sock.ev.on('contacts.upsert', (newContacts) => {
        if (Array.isArray(newContacts)) {
          for (const c of newContacts) this.upsertContact(c);
          this.saveContactsToDisk();
        }
      });

      this.sock.ev.on('contacts.update', (updates) => {
        if (Array.isArray(updates)) {
          for (const u of updates) this.updateContact(u);
          this.saveContactsToDisk();
        }
      });

      this.sock.ev.on('messaging-history.set', ({ contacts, chats }) => {
        if (contacts && Array.isArray(contacts)) {
          for (const c of contacts) this.upsertContact(c);
        }
        if (chats && Array.isArray(chats)) {
          for (const ch of chats) this.upsertChat(ch);
        }
        this.saveContactsToDisk();
        this.enrichContactsWithDatabase().catch(() => {});
      });

      this.sock.ev.on('chats.upsert', (chats) => {
        if (Array.isArray(chats)) {
          for (const ch of chats) this.upsertChat(ch);
          this.saveContactsToDisk();
        }
      });

      // Capture pushNames from real-time messages and history
      this.sock.ev.on('messages.upsert', ({ messages }) => {
        if (Array.isArray(messages)) {
          let hasUpdates = false;
          for (const m of messages) {
            const pushName = m.pushName;
            if (pushName && !m.key?.fromMe) {
              const remote = m.key.participant || m.key.remoteJid;
              if (remote && remote.endsWith('@s.whatsapp.net')) {
                const phone = remote.split('@')[0].replace(/\D/g, '');
                if (phone && phone.length >= 10) {
                  const with91 = phone.length === 10 ? '91' + phone : phone;
                  const existing = this.contacts.get(with91) || this.contacts.get(phone);
                  if (existing) {
                    if (!existing.name || existing.source === 'whatsapp_session') {
                      existing.name = pushName;
                      existing.notify = pushName;
                      existing.is_saved = true;
                      hasUpdates = true;
                    }
                  } else {
                    const dispPhone = with91.length === 12 && with91.startsWith('91') ? with91.slice(2) : with91;
                    this.contacts.set(with91, {
                      jid: `${with91}@s.whatsapp.net`,
                      phone: with91,
                      display_phone: dispPhone,
                      name: pushName,
                      notify: pushName,
                      is_saved: true,
                      is_group: false,
                      source: 'whatsapp_pushname',
                      updated_at: new Date().toISOString()
                    });
                    hasUpdates = true;
                  }
                }
              }
            }
          }
          if (hasUpdates) {
            this.saveContactsToDisk();
          }
        }
      });

      this.sock.ev.on('connection.update', async (update) => {
        if (this.isClosing) {
          return;
        }

        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          try {
            this.qrDataUrl = await QRCode.toDataURL(qr, {
              margin: 2,
              scale: 6,
              color: { dark: '#0f172a', light: '#ffffff' }
            });
            this.status = 'qr_ready';
            this.isConnected = false;
          } catch (err) {
            console.error('Failed to generate WhatsApp QR data URL:', err);
          }
        }

        if (connection === 'close') {
          this.isConnected = false;
          this.lastDisconnectTime = Date.now();
          const statusCode = lastDisconnect?.error?.output?.statusCode;
          const errorMessage = lastDisconnect?.error?.message || '';

          // 440: Connection replaced by another session/socket
          const isReplaced = statusCode === DisconnectReason.connectionReplaced || errorMessage.includes('conflict');
          // 401: Logged out
          const isLoggedOut = statusCode === DisconnectReason.loggedOut;
          // Normal reconnect allowed for other codes
          const shouldReconnect = !isReplaced && !isLoggedOut;

          console.log(`WhatsApp connection closed (statusCode: ${statusCode}, isReplaced: ${isReplaced}). Reconnect: ${shouldReconnect}`);

          if (isLoggedOut) {
            this.status = 'logged_out';
            this.lastError = 'Logged out from WhatsApp. Please scan a new QR code.';
            this.connectedNumber = null;
            this.qrDataUrl = null;
            this.clearAuthDir();
            this.isInitializing = false;
            setTimeout(() => this.init(), 2000);
            return;
          } else if (isReplaced) {
            // DO NOT immediately loop reconnect on 440 (prevents ping-pong loop and segfault)
            this.status = 'phone_offline';
            this.lastError = 'Session conflict: Another session took over. Click "Trigger Online" to re-verify.';
            await this.closeCurrentSocket();
          } else {
            this.status = 'phone_offline';
            this.lastError = errorMessage || 'Connection lost. Waiting for phone/network to resume.';
            if (shouldReconnect) {
              this.reconnectAttempts = (this.reconnectAttempts || 0) + 1;
              const delay = Math.min(30000, 3000 * Math.pow(1.5, Math.min(this.reconnectAttempts, 5)));
              console.log(`[WhatsApp] Scheduling reconnect attempt #${this.reconnectAttempts} in ${Math.round(delay / 1000)}s...`);
              this.scheduleReconnect(delay);
            }
          }
        } else if (connection === 'open') {
          this.reconnectAttempts = 0;
          this.isConnected = true;
          this.status = 'connected';
          this.qrDataUrl = null;
          this.lastError = null;

          if (this.sock?.user?.id) {
            const raw = this.sock.user.id.split(':')[0].replace(/\D/g, '');
            this.connectedNumber = raw;
          }
          console.log(`WhatsApp connected successfully. Source Mobile: ${this.connectedNumber || 'Unknown'}`);

          // Broadcast active presence online immediately
          try {
            await this.sock.sendPresenceUpdate('available');
          } catch (_) {}
        }
      });
    } catch (err) {
      console.error('Error initializing WhatsApp service:', err);
      this.status = 'disconnected';
      this.lastError = err.message;
      this.scheduleReconnect(10000);
    } finally {
      this.isInitializing = false;
    }
  }

  scheduleReconnect(delayMs = 5000) {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.init();
    }, delayMs);
  }

  clearAuthDir() {
    try {
      if (fs.existsSync(AUTH_DIR)) {
        fs.rmSync(AUTH_DIR, { recursive: true, force: true });
        fs.mkdirSync(AUTH_DIR, { recursive: true });
      }
    } catch (err) {
      console.error('Error clearing WhatsApp auth directory:', err);
    }
  }

  async resetSession() {
    try {
      await this.closeCurrentSocket();
      this.isConnected = false;
      this.status = 'disconnected';
      this.connectedNumber = null;
      this.qrDataUrl = null;
      this.lastError = null;
      this.clearAuthDir();
      await this.init();
      return { success: true, message: 'WhatsApp session reset. Generating fresh QR code...' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async reconnect() {
    try {
      this.reconnectAttempts = 0;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.isInitializing = false;
      await this.closeCurrentSocket();
      this.init().catch((err) => {
        console.warn('[WhatsApp] Reconnect background error:', err.message);
      });
      return { success: true, message: 'Reconnection initiated.' };
    } catch (err) {
      console.warn('[WhatsApp] Reconnect error:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Actively trigger online presence and refresh connection
   */
  async triggerOnline() {
    try {
      this.reconnectAttempts = 0;
      if (this.sock && this.isConnected && this.sock.ws && this.sock.ws.readyState === 1) {
        try {
          await this.sock.sendPresenceUpdate('available');
        } catch (_) {}
        return { success: true, status: 'connected', message: 'Triggered online status successfully!' };
      }

      // If socket wasn't open or disconnected, re-init cleanly
      this.isInitializing = false;
      await this.reconnect();
      return { success: true, status: this.status, message: 'Connection re-initialized to restore online state.' };
    } catch (err) {
      console.warn('[WhatsApp] triggerOnline error:', err.message);
      return { success: false, error: err.message, status: this.status };
    }
  }

  getStatus() {
    return {
      connected: this.isConnected,
      status: this.status, // 'connected' | 'qr_ready' | 'phone_offline' | 'disconnected' | 'logged_out'
      source_number: this.connectedNumber,
      qr_data_url: this.qrDataUrl,
      last_error: this.lastError,
      timestamp: new Date().toISOString()
    };
  }

  formatJid(phone) {
    if (!phone) return null;
    let cleaned = String(phone).replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    if (cleaned.length === 10) {
      cleaned = '91' + cleaned;
    }
    return `${cleaned}@s.whatsapp.net`;
  }

  async checkNumber(phone) {
    if (!this.isConnected || !this.sock) {
      return { exists: false, error: 'WhatsApp source phone is not connected. Please scan QR or click Trigger Online.' };
    }
    const jid = this.formatJid(phone);
    if (!jid) {
      return { exists: false, error: `Invalid recipient phone number format: ${phone}` };
    }

    try {
      // 5 second verification timeout
      const checkPromise = this.sock.onWhatsApp(jid);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Recipient verification query timed out')), 5000)
      );

      const results = await Promise.race([checkPromise, timeoutPromise]);
      if (results && results.length > 0 && results[0].exists) {
        return { exists: true, jid: results[0].jid };
      }
      return {
        exists: false,
        error: `Recipient number ${phone} is not registered on WhatsApp.`
      };
    } catch (err) {
      console.warn(`onWhatsApp check skipped (${err.message}). Proceeding with direct send to ${jid}`);
      return { exists: true, jid };
    }
  }

  async sendRawText(toPhone, messageText) {
    if (!this.isConnected || !this.sock) {
      return {
        success: false,
        error: `WhatsApp source phone is not connected (Current status: ${this.status}). Please scan QR code or click Trigger Online.`
      };
    }

    const check = await this.checkNumber(toPhone);
    if (!check.exists) {
      return {
        success: false,
        error: check.error || `Recipient number ${toPhone} is not registered on WhatsApp.`
      };
    }

    try {
      // 15-second timeout on sendMessage so it never hangs indefinitely
      const sendPromise = this.sock.sendMessage(check.jid, { text: messageText });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('WhatsApp message delivery timed out after 15 seconds. Please ensure your phone is online.')), 15000)
      );

      const sent = await Promise.race([sendPromise, timeoutPromise]);
      return {
        success: true,
        messageId: sent?.key?.id,
        to: toPhone,
        destinationJid: check.jid
      };
    } catch (err) {
      return {
        success: false,
        error: `Failed to send WhatsApp message to recipient ${toPhone}: ${err.message}`
      };
    }
  }

  async sendRawImage(toPhone, imageSource, caption = '') {
    if (!this.isConnected || !this.sock) {
      return {
        success: false,
        error: `WhatsApp source phone is not connected (Current status: ${this.status}). Please scan QR code or click Trigger Online.`
      };
    }

    const check = await this.checkNumber(toPhone);
    if (!check.exists) {
      return {
        success: false,
        error: check.error || `Recipient number ${toPhone} is not registered on WhatsApp.`
      };
    }

    try {
      let imagePayload;
      if (typeof imageSource === 'string' && (imageSource.startsWith('http://') || imageSource.startsWith('https://'))) {
        imagePayload = { url: imageSource };
      } else if (typeof imageSource === 'string' && fs.existsSync(imageSource)) {
        imagePayload = fs.readFileSync(imageSource);
      } else if (Buffer.isBuffer(imageSource)) {
        imagePayload = imageSource;
      } else {
        return { success: false, error: 'Invalid image source. Must be a valid file path, URL, or Buffer.' };
      }

      const sendPromise = this.sock.sendMessage(check.jid, {
        image: imagePayload,
        caption: caption || undefined
      });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('WhatsApp image delivery timed out after 25 seconds. Please ensure your phone is online.')), 25000)
      );

      const sent = await Promise.race([sendPromise, timeoutPromise]);

      return {
        success: true,
        messageId: sent?.key?.id,
        to: toPhone,
        destinationJid: check.jid
      };
    } catch (err) {
      return {
        success: false,
        error: `Failed to send WhatsApp image to recipient ${toPhone}: ${err.message}`
      };
    }
  }

  async sendMessage(toPhone, messageText, messageType = 'text') {
    const sourceMobile = this.connectedNumber || '919751574228';
    let result;

    try {
      result = await this.sendRawText(toPhone, messageText);
    } catch (err) {
      result = {
        success: false,
        error: err.message || 'Unexpected error while sending WhatsApp message'
      };
    }

    // GUARANTEED LOGGING: ALWAYS save to DB regardless of success or failure
    try {
      if (result && result.success) {
        await whatsappLogModel.logMessage({
          source_mobile: sourceMobile,
          dest_mobile: toPhone,
          message_type: messageType,
          message_text: messageText,
          status: 'SENT',
          whatsapp_message_id: result.messageId,
        });
      } else {
        await whatsappLogModel.logMessage({
          source_mobile: sourceMobile,
          dest_mobile: toPhone,
          message_type: messageType,
          message_text: messageText,
          status: 'FAILED',
          error_message: result?.error || 'Message dispatch failed',
        });
      }
    } catch (dbErr) {
      console.error('CRITICAL: Failed to write WhatsApp message log to database:', dbErr);
    }

    return result;
  }

  async sendImage(toPhone, imageSource, caption = '', messageType = 'image') {
    const sourceMobile = this.connectedNumber || '919751574228';
    const mediaPath = typeof imageSource === 'string' ? imageSource : 'binary_buffer';
    let result;

    try {
      result = await this.sendRawImage(toPhone, imageSource, caption);
    } catch (err) {
      result = {
        success: false,
        error: err.message || 'Unexpected error while sending WhatsApp image'
      };
    }

    // GUARANTEED LOGGING
    try {
      if (result && result.success) {
        await whatsappLogModel.logMessage({
          source_mobile: sourceMobile,
          dest_mobile: toPhone,
          message_type: messageType,
          message_text: caption,
          media_url: mediaPath,
          status: 'SENT',
          whatsapp_message_id: result.messageId,
        });
      } else {
        await whatsappLogModel.logMessage({
          source_mobile: sourceMobile,
          dest_mobile: toPhone,
          message_type: messageType,
          message_text: caption,
          media_url: mediaPath,
          status: 'FAILED',
          error_message: result?.error || 'Image dispatch failed',
        });
      }
    } catch (dbErr) {
      console.error('CRITICAL: Failed to write WhatsApp image log to database:', dbErr);
    }

    return result;
  }

  loadContactsFromDisk() {
    try {
      if (fs.existsSync(CONTACTS_FILE)) {
        const raw = fs.readFileSync(CONTACTS_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const c of parsed) {
            // Only keep real contacts or saved/named entries (skip orphaned nameless session LIDs)
            if (c.phone && (c.name || c.notify || c.is_customer || c.is_dealer || c.source !== 'whatsapp_session')) {
              this.contacts.set(c.phone, c);
            }
          }
        }
      }
    } catch (err) {
      console.warn('[WhatsAppService] Could not load contacts from disk:', err.message);
    }
  }

  saveContactsToDisk() {
    try {
      const arr = Array.from(this.contacts.values());
      fs.writeFileSync(CONTACTS_FILE, JSON.stringify(arr, null, 2), 'utf8');
    } catch (err) {
      console.warn('[WhatsAppService] Could not save contacts to disk:', err.message);
    }
  }

  addContact({ phone, name, displayPhone, source = 'phone_import', isSaved = true, isCustomer = false, isDealer = false }) {
    const rawPhone = (phone || '').replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 10) return false;
    const with91 = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
    const dispPhone = displayPhone || (with91.length === 12 && with91.startsWith('91') ? with91.slice(2) : with91);

    const existing = this.contacts.get(with91) || this.contacts.get(rawPhone);
    if (existing) {
      if (name && (!existing.name || existing.source === 'whatsapp_session')) {
        existing.name = name;
        existing.notify = name;
      }
      if (isCustomer) existing.is_customer = true;
      if (isDealer) existing.is_dealer = true;
      if (isSaved) existing.is_saved = true;
      existing.updated_at = new Date().toISOString();
      this.contacts.set(with91, existing);
    } else {
      this.contacts.set(with91, {
        jid: `${with91}@s.whatsapp.net`,
        phone: with91,
        display_phone: dispPhone,
        name: name || null,
        notify: name || null,
        is_saved: isSaved,
        is_customer: isCustomer,
        is_dealer: isDealer,
        is_group: false,
        source,
        updated_at: new Date().toISOString()
      });
    }
    return true;
  }

  upsertContact(contact) {
    if (!contact || !contact.id) return;
    if (contact.id.endsWith('@broadcast') || contact.id === 'status@broadcast') return;

    const rawPhone = contact.id.split('@')[0].replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 10) return;

    const with91 = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
    const displayPhone = with91.length === 12 && with91.startsWith('91') ? with91.slice(2) : with91;

    const existing = this.contacts.get(with91) || this.contacts.get(rawPhone) || {
      jid: contact.id,
      phone: with91,
      display_phone: displayPhone,
      name: null,
      notify: null,
      is_saved: false,
      is_group: contact.id.endsWith('@g.us'),
      source: 'whatsapp_sync',
      updated_at: new Date().toISOString()
    };

    if (contact.name) {
      existing.name = contact.name;
      existing.is_saved = true;
    }
    if (contact.notify) {
      existing.notify = contact.notify;
      if (!existing.name) existing.name = contact.notify;
    }
    if (contact.verifiedName) {
      existing.verified_name = contact.verifiedName;
      if (!existing.name) existing.name = contact.verifiedName;
    }

    existing.updated_at = new Date().toISOString();
    this.contacts.set(with91, existing);
  }

  updateContact(update) {
    if (!update || !update.id) return;
    const rawPhone = update.id.split('@')[0].replace(/\D/g, '');
    if (!rawPhone) return;

    const with91 = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
    const existing = this.contacts.get(with91) || this.contacts.get(rawPhone);
    if (!existing) return;

    if (update.name) {
      existing.name = update.name;
      existing.is_saved = true;
    }
    if (update.notify) {
      existing.notify = update.notify;
      if (!existing.name) existing.name = update.notify;
    }
    if (update.verifiedName) {
      existing.verified_name = update.verifiedName;
      if (!existing.name) existing.name = update.verifiedName;
    }
    existing.updated_at = new Date().toISOString();
    this.contacts.set(with91, existing);
  }

  upsertChat(chat) {
    if (!chat || !chat.id) return;
    if (chat.id.endsWith('@broadcast') || chat.id === 'status@broadcast') return;

    const rawPhone = chat.id.split('@')[0].replace(/\D/g, '');
    if (!rawPhone || rawPhone.length < 10) return;

    const with91 = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
    const displayPhone = with91.length === 12 && with91.startsWith('91') ? with91.slice(2) : with91;

    const existing = this.contacts.get(with91) || this.contacts.get(rawPhone) || {
      jid: chat.id,
      phone: with91,
      display_phone: displayPhone,
      name: null,
      notify: null,
      is_saved: false,
      is_group: chat.id.endsWith('@g.us'),
      source: 'whatsapp_chat',
      updated_at: new Date().toISOString()
    };

    if (chat.name && !existing.name) {
      existing.name = chat.name;
    }

    existing.updated_at = new Date().toISOString();
    this.contacts.set(with91, existing);
  }

  async enrichContactsWithDatabase() {
    try {
      const pool = require('../config/db.cjs');

      // 1. Enrich with Customers (always include in directory)
      const [customers] = await pool.query(
        'SELECT customer_name, mobile_number FROM customer_master WHERE delete_datetime IS NULL'
      );
      for (const c of customers) {
        if (!c.mobile_number) continue;
        this.addContact({
          name: c.customer_name,
          phone: c.mobile_number,
          isCustomer: true,
          isSaved: true,
          source: 'customer_master'
        });
      }

      // 2. Enrich with Dealers (always include in directory)
      const [dealers] = await pool.query(
        'SELECT dealer_name, mobile_number FROM dealer_master WHERE delete_datetime IS NULL'
      );
      for (const d of dealers) {
        if (!d.mobile_number) continue;
        this.addContact({
          name: d.dealer_name,
          phone: d.mobile_number,
          isDealer: true,
          isSaved: true,
          source: 'dealer_master'
        });
      }

      // 3. Enrich with message logs (total messages sent to this contact)
      const [msgCounts] = await pool.query(
        `SELECT dest_mobile, COUNT(*) as cnt, MAX(entry_datetime) as last_sent 
         FROM whatsapp_message_logs 
         GROUP BY dest_mobile`
      );
      for (const m of msgCounts) {
        const clean = (m.dest_mobile || '').replace(/\D/g, '');
        if (!clean || clean.length < 10) continue;
        const with91 = clean.length === 10 ? '91' + clean : clean;
        const contact = this.contacts.get(with91) || this.contacts.get(clean);
        if (contact) {
          contact.messages_sent = m.cnt;
          contact.last_sent_at = m.last_sent;
        }
      }
    } catch (err) {
      console.warn('[WhatsAppService] Error enriching contacts with database:', err.message);
    }
  }

  async getContacts({ search = '', page = 1, limit = 50, filter = 'all' } = {}) {
    await this.enrichContactsWithDatabase();

    let list = Array.from(this.contacts.values()).filter(c => !c.is_group);

    // Filter out orphaned nameless contacts unless specifically searched for
    if (!search || !search.trim()) {
      list = list.filter(c => Boolean(c.name) || c.is_customer || c.is_dealer || c.is_saved || (c.messages_sent && c.messages_sent > 0));
    }

    if (filter === 'saved') {
      list = list.filter(c => c.is_saved);
    } else if (filter === 'customers') {
      list = list.filter(c => c.is_customer || c.is_dealer);
    } else if (filter === 'named') {
      list = list.filter(c => Boolean(c.name));
    } else if (filter === 'imported') {
      list = list.filter(c => c.source === 'phone_import');
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(c =>
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.notify && c.notify.toLowerCase().includes(q)) ||
        (c.display_phone && c.display_phone.includes(q)) ||
        (c.phone && c.phone.includes(q))
      );
    }

    // Sort: Customers/Dealers first, Named contacts next, then alphabetically
    list.sort((a, b) => {
      const isCustA = Boolean(a.is_customer || a.is_dealer);
      const isCustB = Boolean(b.is_customer || b.is_dealer);
      if (isCustA && !isCustB) return -1;
      if (!isCustA && isCustB) return 1;

      if (a.name && !b.name) return -1;
      if (!a.name && b.name) return 1;

      const nameA = (a.name || a.display_phone || '').toLowerCase();
      const nameB = (b.name || b.display_phone || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });

    const total = list.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const offset = (pageNum - 1) * limitNum;
    const paginated = list.slice(offset, offset + limitNum);

    const allContacts = Array.from(this.contacts.values()).filter(c => !c.is_group && (Boolean(c.name) || c.is_customer || c.is_dealer || c.is_saved));
    const withNameCount = allContacts.filter(c => Boolean(c.name)).length;
    const savedCount = allContacts.filter(c => Boolean(c.is_saved)).length;
    const customerCount = allContacts.filter(c => Boolean(c.is_customer || c.is_dealer)).length;
    const importedCount = allContacts.filter(c => c.source === 'phone_import').length;

    return {
      contacts: paginated,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      stats: {
        total: allContacts.length,
        with_name: withNameCount,
        saved_contacts: savedCount,
        customers: customerCount,
        imported_contacts: importedCount,
        source_number: this.connectedNumber
      }
    };
  }

  async syncContacts() {
    // 1. Resync AppState from WhatsApp if socket is connected
    if (this.sock && this.isConnected) {
      try {
        const ALL_WA_PATCH_NAMES = ['critical_block', 'critical_unblock_low', 'regular_high', 'regular_low', 'regular'];
        if (typeof this.sock.resyncAppState === 'function') {
          await this.sock.resyncAppState(ALL_WA_PATCH_NAMES, true);
        }
      } catch (err) {
        console.warn('[WhatsAppService] AppState resync notice:', err.message);
      }
    }

    // 2. Always enrich with ERP Customers & Dealers
    await this.enrichContactsWithDatabase();

    // 3. Save to disk
    this.saveContactsToDisk();

    return this.getContacts({ page: 1, limit: 50 });
  }

  destroy() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.closeCurrentSocket();
  }
}

// Singleton instance across application
const whatsappService = new WhatsAppService();
module.exports = whatsappService;
