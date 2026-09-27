const companyModel = require('../models/companyModel.cjs');
const whatsappService = require('../services/whatsappService.cjs');

exports.get = async (req, res, next) => {
  try {
    const company = await companyModel.get();
    res.json({ data: company });
  } catch (err) { next(err); }
};

exports.upsert = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (req.files?.powered_by_logo?.[0]) {
      data.powered_by_logo = req.files.powered_by_logo[0].filename;
    }
    if (req.files?.logo?.[0]) {
      data.logo_filename = req.files.logo[0].filename;
    }

    const { company_name, mobile_number, address, pincode, state, city, area, whatsapp_dest_mobile } = data;
    const missing = [];
    if (!company_name?.trim()) missing.push('company_name');
    if (!mobile_number?.trim()) missing.push('mobile_number');
    if (!address?.trim()) missing.push('address');
    if (!pincode?.trim()) missing.push('pincode');
    if (!state?.trim()) missing.push('state');
    if (!city?.trim()) missing.push('city');
    if (!area?.trim()) missing.push('area');
    if (missing.length) {
      return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    }
    if (!/^\d{10}$/.test(mobile_number?.trim())) {
      return res.status(400).json({ error: 'Mobile number must be exactly 10 digits' });
    }
    // Validate GST fields if registered
    if (data.is_gst_registered == 1 || data.is_gst_registered === 'true' || data.is_gst_registered === true) {
      if (!data.gstin?.trim()) {
        return res.status(400).json({ error: 'GSTIN is required for GST-registered company' });
      }
      for (const field of ['cgst_percent', 'sgst_percent', 'igst_percent']) {
        const val = Number(data[field] || 0);
        if (val < 0 || val > 100) {
          return res.status(400).json({ error: `${field} must be between 0 and 100` });
        }
      }
    }

    const company = await companyModel.upsert(data);

    let whatsappResult = null;
    const targetDest = (whatsapp_dest_mobile || '').trim();

    if (targetDest) {
      const sampleMsg =
        `🎉 *Company Profile Saved Successfully!*\n\n` +
        `🏢 *Company:* ${company.company_name}\n` +
        `📞 *Contact:* ${company.mobile_number}\n` +
        `📍 *Address:* ${company.address}, ${company.city}, ${company.state} - ${company.pincode}\n\n` +
        `✅ *Sample WhatsApp Verification Message:*\n` +
        `Your WhatsApp notification bridge is actively configured and operational!`;

      try {
        whatsappResult = await whatsappService.sendMessage(targetDest, sampleMsg);
      } catch (waErr) {
        whatsappResult = { success: false, error: waErr.message };
      }
    }

    res.json({
      data: company,
      whatsapp: whatsappResult
    });
  } catch (err) { next(err); }
};

exports.testSmtp = async (req, res, next) => {
  try {
    const { testSmtpConnection } = require('../services/emailService.cjs');
    const result = await testSmtpConnection(req.body);
    res.json(result);
  } catch (err) { next(err); }
};

exports.getWhatsappStatus = async (req, res, next) => {
  try {
    const status = whatsappService.getStatus();
    res.json(status);
  } catch (err) { next(err); }
};

exports.reconnectWhatsapp = async (req, res, next) => {
  try {
    const result = await whatsappService.reconnect();
    res.json(result);
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

exports.resetWhatsapp = async (req, res, next) => {
  try {
    const result = await whatsappService.resetSession();
    res.json(result);
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

exports.testWhatsapp = async (req, res, next) => {
  try {
    let { to, text } = req.body;
    if (!to) {
      const company = await companyModel.get();
      to = company?.whatsapp_dest_mobile;
    }

    if (!to) {
      return res.status(400).json({ success: false, error: 'Destination phone number is required.' });
    }

    const message = text ||
      `⚡ *WhatsApp Test Alert*\n\n` +
      `This is a test message from your Inventory ERP system.\n` +
      `Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`;

    const result = await whatsappService.sendMessage(to, message);
    res.json(result);
  } catch (err) { next(err); }
};

exports.sendWhatsapp = async (req, res, next) => {
  try {
    const { to, text, image, caption } = req.body;
    if (!to) {
      return res.status(400).json({ success: false, error: 'Destination number "to" is required.' });
    }

    let result;
    if (image) {
      result = await whatsappService.sendImage(to, image, caption || text);
    } else {
      if (!text) {
        return res.status(400).json({ success: false, error: 'Either "text" or "image" is required.' });
      }
      result = await whatsappService.sendMessage(to, text);
    }

    res.json(result);
  } catch (err) { next(err); }
};

exports.toggleWhatsappService = async (req, res, next) => {
  try {
    const { enabled } = req.body;
    const company = await companyModel.updateWhatsappToggle(Boolean(enabled));

    // Trigger immediate background check when toggle state changes
    const whatsappAlertMonitor = require('../services/whatsappAlertMonitor.cjs');
    whatsappAlertMonitor.check().catch(() => {});

    res.json({
      success: true,
      is_whatsapp_enabled: Boolean(company?.is_whatsapp_enabled),
      message: `WhatsApp automated service turned ${company?.is_whatsapp_enabled ? 'ON' : 'OFF'}.`
    });
  } catch (err) { next(err); }
};
