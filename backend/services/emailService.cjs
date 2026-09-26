const nodemailer = require('nodemailer');
const companyModel = require('../models/companyModel.cjs');

// Email regex validator
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
}

async function createTransporterFromConfig(config = null) {
  let host = config?.smtp_host;
  let port = config?.smtp_port ? Number(config.smtp_port) : undefined;
  let user = config?.smtp_user;
  let pass = config?.smtp_pass ? config.smtp_pass.replace(/\s+/g, '') : '';
  let fromName = config?.smtp_from_name || 'Inventory ERP';

  // If no explicit config passed, check database company settings
  if (!user || !pass) {
    try {
      const company = await companyModel.get();
      if (company?.smtp_user && company?.smtp_pass) {
        host = company.smtp_host || 'smtp.gmail.com';
        port = Number(company.smtp_port || 587);
        user = company.smtp_user;
        pass = company.smtp_pass.replace(/\s+/g, '');
        fromName = company.smtp_from_name || company.company_name || 'Inventory ERP';
      }
    } catch (e) {
      console.warn('[EmailService] Could not read company SMTP from DB, using env:', e.message);
    }
  }

  // Fallback to .env if still empty
  if (!user || !pass) {
    host = process.env.SMTP_HOST || 'smtp.gmail.com';
    port = Number(process.env.SMTP_PORT || 465);
    user = process.env.SMTP_USER;
    pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
    fromName = process.env.SMTP_FROM_NAME || 'Inventory ERP';
  }

  if (user && pass) {
    const isGmail = (user && user.toLowerCase().endsWith('@gmail.com')) || host?.includes('gmail');
    if (isGmail) {
      return {
        transporter: nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: user.trim(),
            pass: pass.trim()
          }
        }),
        fromAddress: `"${fromName}" <${user.trim()}>`,
        user: user.trim()
      };
    } else {
      const isSecure = port === 465;
      return {
        transporter: nodemailer.createTransport({
          host: host || 'smtp.gmail.com',
          port: port || 587,
          secure: isSecure,
          auth: {
            user: user.trim(),
            pass: pass.trim()
          },
          tls: { rejectUnauthorized: false }
        }),
        fromAddress: `"${fromName}" <${user.trim()}>`,
        user: user.trim()
      };
    }
  }

  // Fallback dev transporter
  return {
    transporter: nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: 'system.inventory.erp@gmail.com',
        pass: 'temp_secret_pass_123'
      },
      tls: { rejectUnauthorized: false }
    }),
    fromAddress: `"${fromName}" <no-reply@inventory-erp.local>`,
    user: 'no-reply@inventory-erp.local'
  };
}

async function testSmtpConnection(customConfig = null) {
  const { transporter, user } = await createTransporterFromConfig(customConfig);
  try {
    await transporter.verify();
    return {
      success: true,
      message: `SMTP connection established & verified successfully for "${user}"!`
    };
  } catch (err) {
    throw Object.assign(new Error(`SMTP connection verification failed: ${err.message}`), { status: 400 });
  }
}

async function sendOtpEmail(toEmail, otpCode) {
  if (!isValidEmail(toEmail)) {
    throw Object.assign(new Error('Invalid email address format.'), { status: 400 });
  }

  const { transporter, fromAddress } = await createTransporterFromConfig();

  const mailOptions = {
    from: fromAddress,
    to: toEmail.trim(),
    subject: `Your Inventory ERP Registration OTP: ${otpCode}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 15px;">
          <h2 style="color: #0f172a; margin: 0; font-size: 24px;">📦 Inventory ERP</h2>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">User Account Registration Verification</p>
        </div>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 15px; color: #334155; line-height: 1.6;">
          Hello,
        </p>
        <p style="font-size: 15px; color: #334155; line-height: 1.6;">
          Thank you for registering on <strong>Inventory ERP</strong>. Please use the One-Time Password (OTP) below to verify your email address and activate your account:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="display: inline-block; font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #2563eb; background: #eff6ff; padding: 14px 28px; border-radius: 10px; border: 2px dashed #93c5fd;">
            ${otpCode}
          </span>
        </div>
        <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 25px;">
          ⏱ This OTP is valid for <strong>10 minutes</strong>. Please do not share this verification code with anyone.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
          If you did not request this registration code, you can safely ignore this email.
        </p>
      </div>
    `,
    text: `Your Inventory ERP registration OTP is: ${otpCode}. It is valid for 10 minutes.`
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    // console.log(`[EmailService] ✅ Email OTP successfully delivered to ${toEmail}. MessageId: ${info?.messageId || 'sent'}`);
    return { success: true, messageId: info?.messageId };
  } catch (err) {
    // console.error(`[EmailService] ❌ SMTP send error for ${toEmail}:`, err.message);
    throw Object.assign(new Error(`Unable to deliver OTP email to "${toEmail}": ${err.message}. Please verify your email address.`), { status: 400 });
  }
}

async function sendPasswordResetOtpEmail(toEmail, otpCode) {
  if (!isValidEmail(toEmail)) {
    throw Object.assign(new Error('Invalid email address format.'), { status: 400 });
  }

  const { transporter, fromAddress } = await createTransporterFromConfig();

  const mailOptions = {
    from: fromAddress,
    to: toEmail.trim(),
    subject: `Reset Your Inventory ERP Password - OTP: ${otpCode}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 15px;">
          <h2 style="color: #0f172a; margin: 0; font-size: 24px;">🔒 Inventory ERP</h2>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">Password Reset Verification Code</p>
        </div>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 15px; color: #334155; line-height: 1.6;">
          Hello,
        </p>
        <p style="font-size: 15px; color: #334155; line-height: 1.6;">
          We received a request to reset the password for your <strong>Inventory ERP</strong> account. Please use the One-Time Password (OTP) below to authorize the password reset:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="display: inline-block; font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #dc2626; background: #fef2f2; padding: 14px 28px; border-radius: 10px; border: 2px dashed #fca5a5;">
            ${otpCode}
          </span>
        </div>
        <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 25px;">
          ⏱ This password reset code is valid for <strong>10 minutes</strong>. If you did not request a password reset, please ignore this email or contact your administrator immediately.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
          Inventory ERP Security System • Automated Message
        </p>
      </div>
    `,
    text: `Your Inventory ERP password reset OTP is: ${otpCode}. It is valid for 10 minutes.`
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    // console.log(`[EmailService] ✅ Password reset OTP successfully delivered to ${toEmail}. MessageId: ${info?.messageId || 'sent'}`);
    return { success: true, messageId: info?.messageId };
  } catch (err) {
    // console.error(`[EmailService] ❌ SMTP send error for ${toEmail}:`, err.message);
    throw Object.assign(new Error(`Unable to deliver password reset email to "${toEmail}": ${err.message}. Please verify your email address.`), { status: 400 });
  }
}

/**
 * Send WhatsApp Connection / Disconnection Alert Email
 */
async function sendWhatsappAlertEmail({
  toEmail,
  companyName = 'Inventory ERP',
  reason = 'Device waiting for QR code connection',
  sourceMobile = '',
  status = 'qr_ready',
  isPeriodicReminder = false,
}) {
  if (!isValidEmail(toEmail)) {
    throw Object.assign(new Error(`Invalid alert recipient email address: "${toEmail}".`), { status: 400 });
  }

  const { transporter, fromAddress } = await createTransporterFromConfig();

  const isQrReady = status === 'qr_ready';
  const statusLabel = isQrReady
    ? 'Ready for Connection (QR Code active)'
    : status === 'phone_offline'
    ? 'Phone Offline / Network Issue'
    : status === 'logged_out'
    ? 'Session Logged Out'
    : 'Disconnected';

  const subject = isPeriodicReminder
    ? `⚠️ Action Required: Connect your WhatsApp to receive seamless notifications for your business`
    : `🔔 WhatsApp Service Disconnected Notice - ${companyName}`;

  const messageHeadline = isPeriodicReminder
    ? `Connect your WhatsApp to receive seamless notifications for your business`
    : `WhatsApp Automated Service Disconnected`;

  const bannerColor = isPeriodicReminder ? '#f59e0b' : '#ef4444';
  const bannerBg = isPeriodicReminder ? '#fffbeb' : '#fef2f2';

  const mailOptions = {
    from: fromAddress,
    to: toEmail.trim(),
    subject,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #0f172a; margin: 0; font-size: 22px;">
            📦 ${companyName}
          </h2>
          <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">Automated Messaging & Business Notification System</p>
        </div>

        <div style="background-color: ${bannerBg}; border-left: 4px solid ${bannerColor}; padding: 14px 18px; border-radius: 6px; margin-bottom: 22px;">
          <h3 style="margin: 0 0 6px 0; color: ${bannerColor}; font-size: 16px;">
            ${isPeriodicReminder ? '⚠️ Connection Alert' : '🔔 Disconnection Notice'}
          </h3>
          <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.5; font-weight: 700;">
            ${messageHeadline}
          </p>
        </div>

        <p style="font-size: 14px; line-height: 1.6; color: #334155;">
          Hello Administrator,
        </p>

        <p style="font-size: 14px; line-height: 1.6; color: #334155;">
          ${
            isPeriodicReminder
              ? `Your business automated WhatsApp service is currently <strong>waiting for connection</strong>. To ensure uninterrupted dispatches, instant customer order confirmations, billing receipts, and stock alerts, please scan the QR code to link your WhatsApp account.`
              : `Your business WhatsApp automated service is currently <strong>disconnected</strong>. Automated messages are temporarily paused until you reconnect.`
          }
        </p>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px; margin: 20px 0;">
          <div style="font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 8px; letter-spacing: 0.05em;">Current Bridge Status</div>
          <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0; color: #64748b; width: 140px;">Status:</td>
              <td style="padding: 4px 0; font-weight: 700; color: #0f172a;">${statusLabel}</td>
            </tr>
            ${
              sourceMobile
                ? `<tr>
              <td style="padding: 4px 0; color: #64748b;">Source Mobile:</td>
              <td style="padding: 4px 0; font-family: monospace; font-weight: 700; color: #0f172a;">+${sourceMobile}</td>
            </tr>`
                : ''
            }
            <tr>
              <td style="padding: 4px 0; color: #64748b;">Timestamp:</td>
              <td style="padding: 4px 0; color: #475569;">${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
            </tr>
          </table>
        </div>

        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px 18px; margin-bottom: 22px;">
          <h4 style="margin: 0 0 8px 0; color: #1e40af; font-size: 13px;">📲 Quick Instructions to Link WhatsApp:</h4>
          <ol style="margin: 0; padding-left: 20px; font-size: 13px; color: #1e3a8a; line-height: 1.7;">
            <li>Open WhatsApp on your phone ${sourceMobile ? `(<strong>${sourceMobile}</strong>)` : ''}.</li>
            <li>Tap <strong>Settings / Three Dots (⋮)</strong> → <strong>Linked Devices</strong>.</li>
            <li>Tap <strong>Link a Device</strong> and point your camera at the live QR code in <strong>Company Registration</strong>.</li>
          </ol>
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="http://localhost:5173/company" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; font-size: 14px; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.3);">
            Open Company Registration & Scan QR
          </a>
        </div>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 25px 0 15px 0;" />
        <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0; line-height: 1.4;">
          ${
            isPeriodicReminder
              ? `You are receiving this hourly alert because WhatsApp Service is enabled (ON) for ${companyName}.`
              : `This is a one-time alert sent because the WhatsApp Service toggle is OFF.`
          }
          <br />Automated system dispatch • Inventory ERP
        </p>
      </div>
    `,
    text: `${messageHeadline}\n\nStatus: ${statusLabel}\nSource Phone: ${sourceMobile}\n\nPlease open Company Registration in Inventory ERP and scan the QR code to connect your WhatsApp.`
  };

  const info = await transporter.sendMail(mailOptions);
  return { success: true, messageId: info?.messageId };
}

async function sendCustomEmail({ to, subject, html, text }) {
  if (!to) throw new Error('Recipient email is required.');
  const { transporter, fromAddress } = await createTransporterFromConfig();
  const mailOptions = {
    from: fromAddress,
    to: Array.isArray(to) ? to.join(', ') : to,
    subject: subject || 'Notification',
    html: html || undefined,
    text: text || undefined
  };
  const info = await transporter.sendMail(mailOptions);
  return { success: true, messageId: info?.messageId };
}

module.exports = {
  isValidEmail,
  sendOtpEmail,
  sendPasswordResetOtpEmail,
  testSmtpConnection,
  sendWhatsappAlertEmail,
  sendCustomEmail
};

