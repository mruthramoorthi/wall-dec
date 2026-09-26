const settingsModel = require('../models/settingsModel.cjs');
const orderNotificationService = require('../services/orderNotificationService.cjs');

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await settingsModel.getSettings();

    // Default bill_prefix to 'BILL-' if not set
    if (settings.bill_prefix === undefined) {
      settings.bill_prefix = 'BILL-';
    }
    // Default font_family to 'Lexend' if not set
    if (settings.font_family === undefined) {
      settings.font_family = 'Lexend';
    }
    // Default theme_mode to 'light' if not set
    if (settings.theme_mode === undefined) {
      settings.theme_mode = 'light';
    }
    // Default launcher_mode to 'default' if not set
    if (settings.launcher_mode === undefined) {
      settings.launcher_mode = 'default';
    }

    // Order notification defaults
    if (settings.order_notify_whatsapp_enabled === undefined) {
      settings.order_notify_whatsapp_enabled = 'false';
    }
    if (settings.order_notify_email_enabled === undefined) {
      settings.order_notify_email_enabled = 'false';
    }
    if (settings.order_notify_admin_phones === undefined) {
      settings.order_notify_admin_phones = '';
    }
    if (settings.order_notify_admin_emails === undefined) {
      settings.order_notify_admin_emails = '';
    }
    if (settings.order_notify_customer_whatsapp === undefined) {
      settings.order_notify_customer_whatsapp = 'true';
    }
    if (settings.order_notify_customer_email === undefined) {
      settings.order_notify_customer_email = 'true';
    }
    if (!settings.order_notify_whatsapp_template) {
      settings.order_notify_whatsapp_template = orderNotificationService.DEFAULT_WHATSAPP_TEMPLATE;
    }
    if (!settings.order_notify_email_subject) {
      settings.order_notify_email_subject = orderNotificationService.DEFAULT_EMAIL_SUBJECT;
    }
    if (!settings.order_notify_email_template) {
      settings.order_notify_email_template = orderNotificationService.DEFAULT_EMAIL_TEMPLATE;
    }

    res.json({
      success: true,
      data: settings,
      defaultTemplates: {
        whatsapp: orderNotificationService.DEFAULT_WHATSAPP_TEMPLATE,
        emailSubject: orderNotificationService.DEFAULT_EMAIL_SUBJECT,
        emailBody: orderNotificationService.DEFAULT_EMAIL_TEMPLATE
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const allowedKeys = [
      'bill_prefix',
      'font_family',
      'theme_mode',
      'launcher_mode',
      'order_notify_whatsapp_enabled',
      'order_notify_email_enabled',
      'order_notify_admin_phones',
      'order_notify_admin_emails',
      'order_notify_customer_whatsapp',
      'order_notify_customer_email',
      'order_notify_whatsapp_template',
      'order_notify_email_subject',
      'order_notify_email_template'
    ];
    const updateMap = {};

    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        // Do not trim templates aggressively to preserve indentation and whitespace
        if (key.includes('template') || key.includes('subject')) {
          updateMap[key] = String(body[key]);
        } else {
          updateMap[key] = String(body[key]).trim();
        }
      }
    }

    const updated = await settingsModel.updateSettings(updateMap);
    res.json({
      success: true,
      message: 'Control panel settings updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

exports.testOrderNotification = async (req, res, next) => {
  try {
    const { channel, target, customWhatsappTemplate, customEmailSubject, customEmailTemplate } = req.body;
    const result = await orderNotificationService.sendTestNotification({
      channel,
      target,
      customWhatsappTemplate,
      customEmailSubject,
      customEmailTemplate
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message || 'Failed to dispatch test notification.' });
  }
};
