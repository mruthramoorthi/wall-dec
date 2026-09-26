const whatsappService = require('../services/whatsappService.cjs');
const whatsappLogModel = require('../models/whatsappLogModel.cjs');

exports.getStatus = async (req, res, next) => {
  try {
    const status = whatsappService.getStatus();
    const stats = await whatsappLogModel.getStats();
    res.json({ ...status, stats });
  } catch (err) {
    next(err);
  }
};

exports.triggerOnline = async (req, res, next) => {
  try {
    const result = await whatsappService.triggerOnline();
    const status = whatsappService.getStatus();
    res.json({ ...result, ...status });
  } catch (err) {
    res.json({ success: false, error: err.message, ...whatsappService.getStatus() });
  }
};

exports.reconnect = async (req, res, next) => {
  try {
    const result = await whatsappService.reconnect();
    res.json(result);
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

exports.reset = async (req, res, next) => {
  try {
    const result = await whatsappService.resetSession();
    res.json(result);
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

exports.getLogs = async (req, res, next) => {
  try {
    const { page, limit, search, status, message_type } = req.query;
    const logData = await whatsappLogModel.getLogs({
      page,
      limit,
      search,
      status,
      message_type,
    });
    const stats = await whatsappLogModel.getStats();
    res.json({ ...logData, stats });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { to, text, message_type } = req.body;
    if (!to || !to.trim()) {
      return res.status(400).json({ success: false, error: 'Destination phone number is required.' });
    }
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Message text is required.' });
    }

    const result = await whatsappService.sendMessage(to.trim(), text.trim(), message_type || 'custom_text');
    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.sendImage = async (req, res, next) => {
  try {
    const { to, image, caption, message_type } = req.body;
    if (!to || !to.trim()) {
      return res.status(400).json({ success: false, error: 'Destination phone number is required.' });
    }
    if (!image) {
      return res.status(400).json({ success: false, error: 'Image URL or file path is required.' });
    }

    const result = await whatsappService.sendImage(to.trim(), image, caption, message_type || 'image');
    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.retryLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    const logEntry = await whatsappLogModel.getById(id);
    if (!logEntry) {
      return res.status(404).json({ success: false, error: 'Log entry not found.' });
    }

    let result;
    if (logEntry.media_url) {
      result = await whatsappService.sendRawImage(
        logEntry.dest_mobile,
        logEntry.media_url,
        logEntry.message_text
      );
    } else {
      result = await whatsappService.sendRawText(
        logEntry.dest_mobile,
        logEntry.message_text
      );
    }

    if (result.success) {
      // 1. Mark the old failed record as retried (is_retried = 1, keeping full history without deleting)
      await whatsappLogModel.markAsRetried(id);

      // 2. Insert a brand new record for this successfully sent retry transaction
      const newLog = await whatsappLogModel.logMessage({
        source_mobile: logEntry.source_mobile || whatsappService.connectedNumber || '919751574228',
        dest_mobile: logEntry.dest_mobile,
        message_type: logEntry.message_type || 'text',
        message_text: logEntry.message_text,
        media_url: logEntry.media_url,
        status: 'SENT',
        whatsapp_message_id: result.messageId,
      });

      res.json({
        success: true,
        messageId: result.messageId,
        newLogId: newLog?.id,
        message: 'Message resent successfully! New sent record created, old record marked as retried.'
      });
    } else {
      // Update the failure reason on this log
      await whatsappLogModel.updateLogFailure(id, result.error);
      res.json(result);
    }
  } catch (err) {
    next(err);
  }
};

exports.deleteLog = async (req, res, next) => {
  try {
    const { id } = req.params;
    await whatsappLogModel.deleteLog(id);
    res.json({ success: true, message: 'Log deleted.' });
  } catch (err) {
    next(err);
  }
};

exports.clearLogs = async (req, res, next) => {
  try {
    await whatsappLogModel.clearAllLogs();
    res.json({ success: true, message: 'All logs cleared.' });
  } catch (err) {
    next(err);
  }
};

exports.getContacts = async (req, res, next) => {
  try {
    const { search, page, limit, filter } = req.query;
    const result = await whatsappService.getContacts({ search, page, limit, filter });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

exports.syncContacts = async (req, res, next) => {
  try {
    const result = await whatsappService.syncContacts();
    res.json({ success: true, message: 'Contacts synced successfully!', ...result });
  } catch (err) {
    next(err);
  }
};

exports.importContacts = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No contact file provided. Upload a .vcf, .csv, or .xlsx file.' });
    }

    const filename = (req.file.originalname || '').toLowerCase();
    const rawBuffer = req.file.buffer;
    const importedList = [];

    if (filename.endsWith('.vcf') || filename.endsWith('.vcard')) {
      const vcfText = rawBuffer.toString('utf8');
      const cards = vcfText.split(/END:VCARD/i);
      for (const card of cards) {
        if (!card.includes('BEGIN:VCARD')) continue;
        let name = '';
        const fnMatch = card.match(/FN(?:;[^:]*)?:(.*)/i);
        if (fnMatch && fnMatch[1]?.trim()) {
          name = fnMatch[1].trim();
        } else {
          const nMatch = card.match(/N(?:;[^:]*)?:(.*)/i);
          if (nMatch && nMatch[1]?.trim()) {
            const parts = nMatch[1].trim().split(';').filter(Boolean);
            name = parts.reverse().join(' ').trim();
          }
        }

        const telMatches = card.matchAll(/TEL(?:;[^:]*)?:(.*)/gi);
        for (const match of telMatches) {
          const rawTel = (match[1] || '').trim();
          const cleanPhone = rawTel.replace(/\D/g, '');
          if (cleanPhone.length >= 10) {
            importedList.push({
              name: name || undefined,
              phone: cleanPhone
            });
          }
        }
      }
    } else {
      const xlsx = require('xlsx');
      const workbook = xlsx.read(rawBuffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

      for (const row of rows) {
        let name = '';
        let phone = '';
        for (const [k, v] of Object.entries(row)) {
          const norm = normalizeKey(k);
          if (!name && (norm === 'name' || norm === 'customername' || norm === 'contactname' || norm === 'fullname' || norm === 'displayname')) {
            name = String(v || '').trim();
          }
          if (!phone && (norm.includes('phone') || norm.includes('mobile') || norm.includes('contact') || norm === 'number' || norm === 'mobilenumber')) {
            phone = String(v || '').trim();
          }
        }
        const clean = phone.replace(/\D/g, '');
        if (clean.length >= 10) {
          importedList.push({
            name: name || undefined,
            phone: clean
          });
        }
      }
    }

    if (importedList.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid phone numbers found in the uploaded file. Please ensure the file contains valid 10+ digit mobile numbers.'
      });
    }

    let addedCount = 0;
    for (const c of importedList) {
      const ok = whatsappService.addContact({
        name: c.name,
        phone: c.phone,
        source: 'phone_import',
        isSaved: true
      });
      if (ok) addedCount++;
    }

    whatsappService.saveContactsToDisk();

    res.json({
      success: true,
      message: `Successfully imported ${addedCount} contact(s) from ${req.file.originalname}!`,
      importedCount: addedCount,
      totalContacts: whatsappService.contacts.size
    });
  } catch (err) {
    next(err);
  }
};

function normalizeKey(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function extractRowFields(row) {
  let customerName = null;
  let mobileNumber = null;
  let address = null;

  for (const [key, val] of Object.entries(row)) {
    const norm = normalizeKey(key);
    // Customer Name matching
    if (!customerName && (norm === 'customername' || norm === 'name' || norm === 'customer')) {
      customerName = String(val || '').trim();
    }
    // Mobile Number matching (handles "mobile number *", "mobile number", "mobile", "phone", etc.)
    if (!mobileNumber && (norm.includes('mobile') || norm.includes('phone') || norm.includes('contact') || norm === 'mobilenumber')) {
      mobileNumber = String(val || '').trim();
    }
    // Address matching
    if (!address && (norm.includes('address') || norm.includes('location') || norm.includes('city') || norm === 'addr')) {
      address = String(val || '').trim();
    }
  }

  return { customerName, mobileNumber, address };
}

exports.parseContactsFile = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, error: 'Please upload a CSV or Excel (.xlsx / .xls) file.' });
    }

    const xlsx = require('xlsx');
    let workbook;
    try {
      workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    } catch (parseErr) {
      return res.status(400).json({ success: false, error: 'Failed to read file. Please ensure it is a valid CSV or Excel file.' });
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return res.status(400).json({ success: false, error: 'Uploaded file has no sheets or data.' });
    }

    const rawRows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
    if (!rawRows || rawRows.length === 0) {
      return res.status(400).json({ success: false, error: 'Uploaded file contains no data rows.' });
    }

    const validRows = [];
    const invalidRows = [];

    rawRows.forEach((row, index) => {
      const rowNum = index + 2; // 1-indexed accounting for header
      const { customerName, mobileNumber, address } = extractRowFields(row);

      const errors = [];
      if (!customerName || !customerName.trim()) {
        errors.push('Missing "customer name"');
      }

      const cleanMobile = String(mobileNumber || '').replace(/\D/g, '');
      if (!cleanMobile) {
        errors.push('Missing "mobile number *"');
      } else if (cleanMobile.length < 10) {
        errors.push('Invalid mobile number (must be at least 10 digits)');
      }

      if (!address || !address.trim()) {
        errors.push('Missing "address"');
      }

      if (errors.length === 0) {
        validRows.push({
          rowNumber: rowNum,
          customerName: customerName.trim(),
          mobileNumber: cleanMobile,
          displayPhone: cleanMobile.length === 12 && cleanMobile.startsWith('91') ? cleanMobile.slice(2) : cleanMobile,
          address: address.trim(),
          status: 'READY'
        });
      } else {
        invalidRows.push({
          rowNumber: rowNum,
          customerName: customerName || '(empty)',
          mobileNumber: mobileNumber || '(empty)',
          address: address || '(empty)',
          errors
        });
      }
    });

    res.json({
      success: true,
      fileName: req.file.originalname,
      totalRows: rawRows.length,
      validCount: validRows.length,
      invalidCount: invalidRows.length,
      validRows,
      invalidRows
    });
  } catch (err) {
    next(err);
  }
};

exports.downloadTemplate = async (req, res, next) => {
  try {
    const xlsx = require('xlsx');
    const format = (req.query.format || 'xlsx').toLowerCase();

    const sampleData = [
      {
        'customer name': 'Ramesh Kumar',
        'mobile number *': '9876543210',
        'address': '12 Anna Nagar, Coimbatore'
      },
      {
        'customer name': 'Priya Sharma',
        'mobile number *': '9489890471',
        'address': '45 MG Road, Bengaluru'
      },
      {
        'customer name': 'Kavitha R',
        'mobile number *': '9840123456',
        'address': '8 Cross Street, Chennai'
      }
    ];

    const ws = xlsx.utils.json_to_sheet(sampleData);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Contacts');

    if (format === 'csv') {
      const csv = xlsx.utils.sheet_to_csv(ws);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="whatsapp_bulk_contacts_template.csv"');
      return res.send(csv);
    } else {
      const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="whatsapp_bulk_contacts_template.xlsx"');
      return res.send(buffer);
    }
  } catch (err) {
    next(err);
  }
};

exports.sendBulk = async (req, res, next) => {
  try {
    const { contacts, messageTemplate, delayMs = 1200 } = req.body;
    if (!Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ success: false, error: 'No contacts provided for bulk sending.' });
    }
    if (!messageTemplate || !messageTemplate.trim()) {
      return res.status(400).json({ success: false, error: 'Message template text is required.' });
    }

    const companyModel = require('../models/companyModel.cjs');
    const company = await companyModel.get();
    const companyName = company?.company_name || 'Inventory ERP';

    const results = [];
    let sentCount = 0;
    let failedCount = 0;

    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      const targetPhone = (c.mobileNumber || c.phone || '').replace(/\D/g, '');
      const custName = c.customerName || c.name || 'Customer';
      const custAddr = c.address || '';

      if (!targetPhone || targetPhone.length < 10) {
        results.push({
          phone: targetPhone,
          name: custName,
          success: false,
          error: 'Invalid phone number'
        });
        failedCount++;
        continue;
      }

      // Format personalized message text
      let text = messageTemplate
        .replace(/\{name\}|\{customer_name\}|\{customer name\}/gi, custName)
        .replace(/\{mobile\}|\{phone\}|\{mobile number\}/gi, targetPhone)
        .replace(/\{address\}/gi, custAddr)
        .replace(/\{company\}|\{company_name\}/gi, companyName);

      try {
        const sendResult = await whatsappService.sendMessage(targetPhone, text, 'bulk_campaign');
        if (sendResult.success) {
          sentCount++;
          results.push({
            phone: targetPhone,
            name: custName,
            success: true,
            messageId: sendResult.messageId
          });
        } else {
          failedCount++;
          results.push({
            phone: targetPhone,
            name: custName,
            success: false,
            error: sendResult.error || 'Failed to dispatch'
          });
        }
      } catch (err) {
        failedCount++;
        results.push({
          phone: targetPhone,
          name: custName,
          success: false,
          error: err.message
        });
      }

      // Throttle delay between sends to avoid rate limits
      if (i < contacts.length - 1 && delayMs > 0) {
        await new Promise(r => setTimeout(r, Math.max(300, delayMs)));
      }
    }

    res.json({
      success: true,
      total: contacts.length,
      sent: sentCount,
      failed: failedCount,
      results
    });
  } catch (err) {
    next(err);
  }
};

