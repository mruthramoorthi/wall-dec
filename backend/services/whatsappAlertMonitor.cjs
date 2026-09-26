const companyModel = require('../models/companyModel.cjs');
const whatsappService = require('./whatsappService.cjs');
const emailService = require('./emailService.cjs');

/**
 * WhatsAppAlertMonitor
 * Periodically monitors WhatsApp bridge connectivity against the company toggle state.
 * 
 * Rules:
 * 1. If Toggle is ON and WhatsApp is NOT connected (e.g. qr_ready, disconnected, offline):
 *    -> Sends an alert email EVERY 1 HOUR:
 *       "Connect your WhatsApp to receive seamless notifications for your business..."
 * 
 * 2. If Toggle is OFF and WhatsApp is disconnected:
 *    -> Sends an alert email ONLY ONE TIME after a disconnection.
 *       (Does not repeat every hour).
 */
class WhatsAppAlertMonitor {
  constructor() {
    this.interval = null;
    this.isChecking = false;
  }

  start(intervalMs = 60000) {
    if (this.interval) clearInterval(this.interval);
    this.interval = setInterval(() => this.check(), intervalMs);

    // Initial check 5 seconds after server startup
    setTimeout(() => this.check(), 5000);
    console.log('[WhatsAppAlertMonitor] Started (checks every 60s for hourly / one-time disconnection email alerts).');
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  async check() {
    if (this.isChecking) return;
    this.isChecking = true;

    try {
      const company = await companyModel.get();
      if (!company) return;

      const waStatus = whatsappService.getStatus();
      const isConnected = Boolean(waStatus.connected);
      const isServiceEnabled = company.is_whatsapp_enabled !== 0; // 1 = ON, 0 = OFF

      // 1. If actively connected:
      if (isConnected) {
        // If a previous disconnection email was logged, reset the flag so future disconnects will be alerted
        if (company.whatsapp_disconnect_email_sent) {
          await companyModel.updateWhatsappAlertTimestamps({ disconnectSent: false });
        }
        return;
      }

      // 2. If disconnected / waiting for QR scan:
      const toEmail = (company.email || company.smtp_user || '').trim();
      if (!toEmail) {
        // No email address configured on company profile to send alerts to
        return;
      }

      const now = Date.now();
      const lastSentTime = company.whatsapp_alert_last_sent ? new Date(company.whatsapp_alert_last_sent).getTime() : 0;
      const oneHourMs = 60 * 60 * 1000; // 3,600,000 ms

      if (isServiceEnabled) {
        // ── TOGGLE IS ON: Send alert email every 1 hour ──
        const timeSinceLast = now - lastSentTime;
        if (!lastSentTime || timeSinceLast >= oneHourMs) {
          console.log(`[WhatsAppAlertMonitor] Sending 1-hour connection reminder to ${toEmail}...`);
          try {
            await emailService.sendWhatsappAlertEmail({
              toEmail,
              companyName: company.company_name || 'Inventory ERP',
              reason: waStatus.last_error || 'WhatsApp device waiting for connection',
              sourceMobile: company.whatsapp_source_mobile || waStatus.source_number || '',
              status: waStatus.status,
              isPeriodicReminder: true,
            });

            await companyModel.updateWhatsappAlertTimestamps({
              lastSent: new Date(),
              disconnectSent: false
            });
            console.log(`[WhatsAppAlertMonitor] ✅ 1-hour connection reminder successfully sent to ${toEmail}.`);
          } catch (err) {
            console.error(`[WhatsAppAlertMonitor] ❌ Failed to send 1-hour alert email:`, err.message);
          }
        }
      } else {
        // ── TOGGLE IS OFF: Send alert email ONLY ONE TIME after disconnection ──
        if (!company.whatsapp_disconnect_email_sent) {
          console.log(`[WhatsAppAlertMonitor] Sending single disconnection alert to ${toEmail}...`);
          try {
            await emailService.sendWhatsappAlertEmail({
              toEmail,
              companyName: company.company_name || 'Inventory ERP',
              reason: waStatus.last_error || 'WhatsApp service toggle is OFF and device is disconnected',
              sourceMobile: company.whatsapp_source_mobile || waStatus.source_number || '',
              status: waStatus.status,
              isPeriodicReminder: false,
            });

            await companyModel.updateWhatsappAlertTimestamps({
              lastSent: new Date(),
              disconnectSent: true
            });
            console.log(`[WhatsAppAlertMonitor] ✅ Single disconnection alert email successfully sent to ${toEmail}.`);
          } catch (err) {
            console.error(`[WhatsAppAlertMonitor] ❌ Failed to send single disconnection alert email:`, err.message);
          }
        }
      }
    } catch (err) {
      console.error('[WhatsAppAlertMonitor] Check cycle error:', err.message);
    } finally {
      this.isChecking = false;
    }
  }
}

const alertMonitor = new WhatsAppAlertMonitor();
module.exports = alertMonitor;
