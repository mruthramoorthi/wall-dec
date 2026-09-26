const pool = require('../config/db.cjs');
const orderModel = require('../models/orderModel.cjs');
const companyModel = require('../models/companyModel.cjs');
const settingsModel = require('../models/settingsModel.cjs');
const whatsappService = require('./whatsappService.cjs');
const emailService = require('./emailService.cjs');

const DEFAULT_WHATSAPP_TEMPLATE = `🎉 *New Order Confirmed!*

Dear *{customer_name}*,
Thank you for ordering with *{company_name}*! We have received your order and our warehouse team is preparing your wall decor panels.

📦 *Order Details:*
• *Order ID:* #{order_number}
• *Date:* {order_date}
• *Items:*
{items_summary}
• *Total Paid:* ₹{total_amount}
• *Payment Mode:* {payment_method}

📍 *Delivery Address:*
{shipping_address}

You can track your order status live anytime at:
{tracking_url}

Need help? Contact us at {company_phone} or {company_email}.
Thank you for choosing *{company_name}*! ✨`;

const DEFAULT_EMAIL_SUBJECT = `📦 Order Confirmation: #{order_number} - {company_name}`;

const DEFAULT_EMAIL_TEMPLATE = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
  <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: #ffffff; padding: 26px 24px; text-align: center;">
    <h1 style="margin: 0; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; color: #f8fafc;">✨ {company_name}</h1>
    <p style="margin: 6px 0 0; color: #94a3b8; font-size: 14px;">Order Confirmation & Dispatch Notice</p>
  </div>
  
  <div style="padding: 24px;">
    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px;">
      <p style="margin: 0; color: #166534; font-size: 14px; font-weight: 700;">
        ✓ Thank you, {customer_name}! Your order has been placed successfully.
      </p>
      <p style="margin: 4px 0 0; color: #15803d; font-size: 13px;">
        Order #{order_number} placed on {order_date}
      </p>
    </div>

    <h3 style="margin: 0 0 12px; color: #0f172a; font-size: 16px;">📦 Ordered Panels</h3>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
      {items_table}
      <div style="text-align: right; margin-top: 14px; padding-top: 12px; border-top: 2px dashed #cbd5e1; font-size: 15px; font-weight: 800; color: #0f172a;">
        Total Amount: <span style="color: #2563eb;">₹{total_amount}</span>
      </div>
    </div>

    <h3 style="margin: 0 0 12px; color: #0f172a; font-size: 16px;">📍 Delivery Information</h3>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #334155; line-height: 1.6; margin-bottom: 20px;">
      <strong>Recipient:</strong> {customer_name} ({customer_phone})<br />
      <strong>Address:</strong> {shipping_address}<br />
      <strong>Payment Mode:</strong> {payment_method}
    </div>

    <div style="text-align: center; margin: 24px 0;">
      <a href="{tracking_url}" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block;">
        Track Order Progress Online
      </a>
    </div>

    <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 20px 0 0; border-top: 1px solid #f1f5f9; padding-top: 15px;">
      If you have questions, please reach out to us at {company_phone} or {company_email}.<br />
      {company_name} • Automated Order Management System
    </p>
  </div>
</div>`;

/**
 * Build placeholders map from an order and company object
 */
function buildPlaceholders(order, company = null) {
  const comp = company || {};
  const items = order.items || [];

  // Plain-text summary for WhatsApp
  const itemsSummary = items.length > 0
    ? items.map(it => `  • Design #${it.design_number} (Qty: ${it.quantity}) - ₹${Number(it.total_price).toFixed(2)}`).join('\n')
    : '  • Custom Wall Decor Panels';

  // HTML table for Email
  const itemsRows = items.length > 0
    ? items.map(it => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px 8px; font-weight: 600; color: #0f172a;">Design #${it.design_number}</td>
        <td style="padding: 10px 8px; text-align: center; color: #475569;">${it.quantity}</td>
        <td style="padding: 10px 8px; text-align: right; color: #475569;">₹${Number(it.unit_price).toFixed(2)}</td>
        <td style="padding: 10px 8px; text-align: right; font-weight: 700; color: #0f172a;">₹${Number(it.total_price).toFixed(2)}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="4" style="padding: 10px; text-align: center; color: #64748b;">Wall Decor Panels</td></tr>`;

  const itemsTable = `
    <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
      <thead>
        <tr style="border-bottom: 2px solid #cbd5e1; color: #475569; font-size: 12px; text-transform: uppercase;">
          <th style="padding: 8px;">Panel Design</th>
          <th style="padding: 8px; text-align: center;">Qty</th>
          <th style="padding: 8px; text-align: right;">Rate</th>
          <th style="padding: 8px; text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>
  `;

  const orderDate = order.entry_datetime
    ? new Date(order.entry_datetime).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : new Date().toLocaleString('en-IN');

  const fullAddress = [
    order.shipping_address,
    order.shipping_city,
    order.shipping_state ? `${order.shipping_state}${order.shipping_pincode ? ` - ${order.shipping_pincode}` : ''}` : order.shipping_pincode
  ].filter(Boolean).join(', ');

  return {
    '{order_number}': order.order_number || 'N/A',
    '{order_date}': orderDate,
    '{customer_name}': order.shipping_name || 'Valued Customer',
    '{customer_phone}': order.shipping_phone || '',
    '{customer_email}': order.shipping_email || '',
    '{shipping_address}': fullAddress || 'Address on file',
    '{items_summary}': itemsSummary,
    '{items_table}': itemsTable,
    '{total_amount}': Number(order.net_amount || order.total_amount || 0).toFixed(2),
    '{shipping_cost}': Number(order.shipping_cost || 0).toFixed(2),
    '{discount_amount}': Number(order.discount_amount || 0).toFixed(2),
    '{payment_method}': order.payment_method || 'Standard',
    '{tracking_url}': 'http://localhost:5173/track-orders',
    '{company_name}': comp.company_name || 'WALLDEC Luxury Decor',
    '{company_phone}': comp.mobile_number || comp.phone_number || '',
    '{company_email}': comp.email_id || '',
    '{company_address}': comp.address_line1 ? `${comp.address_line1}, ${comp.city || ''} ${comp.state || ''}`.trim() : ''
  };
}

/**
 * Replace placeholders in template text
 */
function renderTemplate(template, placeholders) {
  if (!template) return '';
  let result = template;
  for (const [key, val] of Object.entries(placeholders)) {
    result = result.split(key).join(val !== undefined && val !== null ? String(val) : '');
  }
  return result;
}

/**
 * Main function: Automatically invoked when an order is placed
 */
async function sendOrderNotification(orderUid) {
  try {
    const settings = await settingsModel.getSettings();

    const isWhatsappEnabled = settings.order_notify_whatsapp_enabled === 'true';
    const isEmailEnabled = settings.order_notify_email_enabled === 'true';

    // If neither is enabled, do nothing
    if (!isWhatsappEnabled && !isEmailEnabled) {
      return { success: true, skipped: true, reason: 'Notifications disabled in settings' };
    }

    const order = await orderModel.getOrderDetails(orderUid);
    if (!order) {
      console.warn(`[OrderNotification] Order not found for UID: ${orderUid}`);
      return { success: false, error: 'Order not found' };
    }

    let company = null;
    try {
      company = await companyModel.get();
    } catch (e) {
      console.warn('[OrderNotification] Could not load company details:', e.message);
    }

    const placeholders = buildPlaceholders(order, company);
    const results = { whatsapp: [], email: [] };

    // ── 1. WhatsApp Dispatch ──
    if (isWhatsappEnabled) {
      const waTemplate = settings.order_notify_whatsapp_template || DEFAULT_WHATSAPP_TEMPLATE;
      const waMessage = renderTemplate(waTemplate, placeholders);

      const targets = new Set();
      // Customer phone
      const notifyCustomerWA = settings.order_notify_customer_whatsapp !== 'false'; // default true
      if (notifyCustomerWA && order.shipping_phone) {
        targets.add(order.shipping_phone.replace(/\D/g, ''));
      }
      // Admin phones
      if (settings.order_notify_admin_phones) {
        settings.order_notify_admin_phones.split(',').forEach(p => {
          const clean = p.replace(/\D/g, '');
          if (clean) targets.add(clean);
        });
      }

      for (const phone of targets) {
        try {
          const res = await whatsappService.sendMessage(phone, waMessage);
          results.whatsapp.push({ to: phone, ...res });
        } catch (err) {
          console.error(`[OrderNotification] WhatsApp send failed to ${phone}:`, err.message);
          results.whatsapp.push({ to: phone, success: false, error: err.message });
        }
      }
    }

    // ── 2. Email Dispatch ──
    if (isEmailEnabled) {
      const emailSubjTemplate = settings.order_notify_email_subject || DEFAULT_EMAIL_SUBJECT;
      const emailBodyTemplate = settings.order_notify_email_template || DEFAULT_EMAIL_TEMPLATE;

      const subject = renderTemplate(emailSubjTemplate, placeholders);
      const html = renderTemplate(emailBodyTemplate, placeholders);

      const emailTargets = new Set();
      const notifyCustomerEmail = settings.order_notify_customer_email !== 'false'; // default true
      if (notifyCustomerEmail && order.shipping_email && emailService.isValidEmail(order.shipping_email)) {
        emailTargets.add(order.shipping_email.trim());
      }
      if (settings.order_notify_admin_emails) {
        settings.order_notify_admin_emails.split(',').forEach(em => {
          const clean = em.trim();
          if (clean && emailService.isValidEmail(clean)) emailTargets.add(clean);
        });
      }

      if (emailTargets.size > 0) {
        try {
          const toList = Array.from(emailTargets);
          const emailRes = await emailService.sendCustomEmail({
            to: toList,
            subject,
            html,
            text: placeholders['{items_summary}']
          });
          results.email.push({ to: toList, ...emailRes });
        } catch (err) {
          console.error('[OrderNotification] Email send failed:', err.message);
          results.email.push({ success: false, error: err.message });
        }
      }
    }

    return { success: true, results };
  } catch (err) {
    console.error('[OrderNotification] Error processing order notification:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Test Send for Control Panel UI
 */
async function sendTestNotification({
  channel = 'whatsapp',
  target,
  customWhatsappTemplate,
  customEmailSubject,
  customEmailTemplate
}) {
  let company = null;
  try {
    company = await companyModel.get();
  } catch (e) {
    // ignore
  }

  // Find latest order or use mock order
  let order = null;
  try {
    const [latestRows] = await pool.query(
      `SELECT uid FROM orders_master WHERE delete_datetime IS NULL ORDER BY id DESC LIMIT 1`
    );
    if (latestRows.length > 0) {
      order = await orderModel.getOrderDetails(latestRows[0].uid);
    }
  } catch (e) {
    // fallback
  }

  if (!order) {
    order = {
      order_number: 'ORD-TEST-9999',
      entry_datetime: new Date(),
      shipping_name: 'Test Customer',
      shipping_phone: target || '919751574228',
      shipping_email: target || 'test@walldec.com',
      shipping_address: '100 Test Avenue, Industrial Zone',
      shipping_city: 'Coimbatore',
      shipping_state: 'Tamil Nadu',
      shipping_pincode: '641001',
      total_amount: 1440.00,
      net_amount: 1440.00,
      payment_method: 'Test Preview',
      items: [
        { uid: 'it-1', design_number: '11258', quantity: 2, unit_price: 720.00, total_price: 1440.00 }
      ]
    };
  }

  const placeholders = buildPlaceholders(order, company);

  if (channel === 'whatsapp') {
    if (!target) throw new Error('Recipient WhatsApp phone number is required for test send.');
    const tmpl = customWhatsappTemplate || DEFAULT_WHATSAPP_TEMPLATE;
    const msg = renderTemplate(tmpl, placeholders);
    const cleanPhone = target.replace(/\D/g, '');
    const res = await whatsappService.sendMessage(cleanPhone, msg);
    if (!res.success) {
      throw new Error(res.error || 'Failed to send test WhatsApp message.');
    }
    return { success: true, message: `Test WhatsApp message sent to ${cleanPhone} successfully!` };
  } else if (channel === 'email') {
    if (!target || !emailService.isValidEmail(target)) {
      throw new Error('Valid recipient email address is required for test send.');
    }
    const subjTmpl = customEmailSubject || DEFAULT_EMAIL_SUBJECT;
    const bodyTmpl = customEmailTemplate || DEFAULT_EMAIL_TEMPLATE;
    const subject = `[TEST] ${renderTemplate(subjTmpl, placeholders)}`;
    const html = renderTemplate(bodyTmpl, placeholders);
    await emailService.sendCustomEmail({
      to: target.trim(),
      subject,
      html,
      text: placeholders['{items_summary}']
    });
    return { success: true, message: `Test email sent to ${target.trim()} successfully!` };
  } else {
    throw new Error('Invalid channel: must be "whatsapp" or "email".');
  }
}

module.exports = {
  DEFAULT_WHATSAPP_TEMPLATE,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_TEMPLATE,
  buildPlaceholders,
  renderTemplate,
  sendOrderNotification,
  sendTestNotification
};
