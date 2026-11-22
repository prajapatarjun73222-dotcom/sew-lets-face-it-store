import { config } from '../config/env.js';
import Setting from '../models/Setting.js';
import { ApiError } from '../utils/ApiError.js';
import { UK_TIME_ZONE } from '../utils/ukTime.js';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const formatUkDateTime = (date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: UK_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(date));

/**
 * Resolves the effective email configuration by checking both
 * the database Setting singleton and environment variable fallbacks.
 */
export function getEffectiveEmailConfig(settings) {
  const dbEmail = settings?.email || {};
  const apiKey = (dbEmail.brevoApiKey || config.brevoApiKey || '').trim();
  const senderEmail = (dbEmail.senderEmail || config.brevoSenderEmail || settings?.contactEmail || '').trim();
  const senderName = (dbEmail.senderName || config.brevoSenderName || settings?.brandName || 'Sew Lets Face It').trim();
  const adminEmail = (dbEmail.adminEmail || settings?.contactEmail || process.env.ADMIN_EMAIL || '').trim();

  const notifications = {
    orderConfirmationCustomer: dbEmail.notifications?.orderConfirmationCustomer ?? true,
    orderAlertAdmin: dbEmail.notifications?.orderAlertAdmin ?? true,
    orderDispatchedCustomer: dbEmail.notifications?.orderDispatchedCustomer ?? true,
    classBookingCustomer: dbEmail.notifications?.classBookingCustomer ?? true,
    classBookingAdmin: dbEmail.notifications?.classBookingAdmin ?? true,
    contactAlertAdmin: dbEmail.notifications?.contactAlertAdmin ?? true,
  };

  return {
    provider: dbEmail.provider || 'brevo',
    apiKey,
    senderEmail,
    senderName,
    adminEmail,
    notifications,
    isConfigured: Boolean(apiKey && senderEmail),
    hasEnvKey: Boolean(config.brevoApiKey),
  };
}

/**
 * Base email HTML wrapper with branding
 */
function emailLayout({ title, brandName, content, footerText }) {
  const brand = brandName || 'Sew Lets Face It';
  const footer = footerText || `© ${new Date().getFullYear()} ${brand}. Handcrafted in the UK.`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf8f5; margin: 0; padding: 24px 12px; color: #2d2a26; -webkit-font-smoothing: antialiased; }
    .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e7e2db; overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,0.03); }
    .brand-header { background-color: #8b3a42; color: #ffffff; padding: 24px 28px; text-align: left; }
    .brand-title { font-size: 24px; font-weight: 700; margin: 0; letter-spacing: -0.01em; }
    .brand-subtitle { font-size: 13px; color: #f2d4d7; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 0.1em; }
    .body-content { padding: 32px 28px; }
    h1 { color: #8b3a42; font-size: 22px; margin: 0 0 16px 0; font-weight: 600; }
    h2 { color: #2d2a26; font-size: 16px; margin: 24px 0 12px 0; border-bottom: 1px solid #f0ece6; padding-bottom: 8px; }
    p { font-size: 15px; line-height: 1.6; color: #433e38; margin: 0 0 16px 0; }
    .pill { display: inline-block; padding: 4px 12px; border-radius: 100px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
    .pill-success { background: #e8f5e9; color: #2e7d32; }
    .pill-alert { background: #fff3e0; color: #e65100; }
    .table-list { width: 100%; border-collapse: collapse; margin: 16px 0 24px 0; font-size: 14px; }
    .table-list th { text-align: left; padding: 10px 8px; border-bottom: 2px solid #e7e2db; color: #716b64; font-size: 12px; text-transform: uppercase; }
    .table-list td { padding: 12px 8px; border-bottom: 1px solid #f0ece6; vertical-align: top; }
    .summary-box { background-color: #f7f4ef; border-radius: 6px; padding: 18px 20px; margin: 20px 0; font-size: 14px; }
    .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .summary-row:last-child { margin-bottom: 0; }
    .summary-label { color: #716b64; }
    .summary-val { font-weight: 600; color: #2d2a26; text-align: right; }
    .total-row { border-top: 1px solid #e2ddd5; padding-top: 10px; margin-top: 10px; font-size: 16px; color: #8b3a42; font-weight: 700; }
    .footer { background-color: #f7f4ef; padding: 20px 28px; text-align: center; font-size: 12px; color: #8e8780; border-top: 1px solid #e7e2db; }
    .button { display: inline-block; background-color: #8b3a42; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 4px; font-weight: 600; font-size: 14px; margin-top: 12px; }
    .address-card { background: #faf8f5; border: 1px solid #eee8df; border-radius: 6px; padding: 14px 16px; font-size: 14px; line-height: 1.5; color: #433e38; margin: 12px 0 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="brand-header">
      <div class="brand-title">${brand}</div>
      <div class="brand-subtitle">Handmade in the UK</div>
    </div>
    <div class="body-content">
      ${content}
    </div>
    <div class="footer">
      ${footer}
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Sends a transactional email using Brevo's v3 REST API.
 */
export async function sendBrevoEmail({
  to,
  subject,
  htmlContent,
  textContent,
  sender,
  apiKey,
  settings,
}) {
  const effective = getEffectiveEmailConfig(settings);
  const activeKey = apiKey || effective.apiKey;
  const activeSender = sender || {
    name: effective.senderName,
    email: effective.senderEmail,
  };

  if (!activeKey) {
    throw ApiError.badRequest('Brevo API key is not configured. Please add your Brevo API key in Email Settings.');
  }
  if (!activeSender.email) {
    throw ApiError.badRequest('Sender email is not configured. Please enter a verified sender email in Email Settings.');
  }

  const recipients = Array.isArray(to)
    ? to.map((recipient) => (typeof recipient === 'string' ? { email: recipient } : recipient))
    : [{ email: to }];

  const payload = {
    sender: {
      name: activeSender.name || 'Sew Lets Face It',
      email: activeSender.email,
    },
    to: recipients,
    subject,
    htmlContent: htmlContent || `<p>${textContent || ''}</p>`,
    ...(textContent ? { textContent } : {}),
  };

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': activeKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || data.code || `Brevo API returned status ${response.status}`;
    console.error('Brevo API error response:', data);
    throw ApiError.badRequest(`Brevo error: ${errorMsg}`);
  }

  return {
    success: true,
    messageId: data.messageId,
  };
}

/**
 * Sends a test email to verify Brevo configuration.
 */
export async function sendTestEmail({ toEmail, settings, apiKey, senderEmail, senderName }) {
  const currentSettings = settings || (await Setting.getSingleton());
  const effective = getEffectiveEmailConfig(currentSettings);

  const activeKey = (apiKey || effective.apiKey || '').trim();
  const activeSenderEmail = (senderEmail || effective.senderEmail || '').trim();
  const activeSenderName = (senderName || effective.senderName || 'Sew Lets Face It').trim();

  if (!activeKey) {
    throw ApiError.badRequest('Brevo API key is missing. Please enter your API key before sending a test.');
  }
  if (!activeSenderEmail) {
    throw ApiError.badRequest('Sender email is missing. Please enter a verified sender email before sending a test.');
  }
  if (!toEmail) {
    throw ApiError.badRequest('Please provide a recipient email address for the test.');
  }

  const subject = `Test Email from ${activeSenderName} (Brevo Integration)`;
  const content = `
    <span class="pill pill-success">✓ Brevo Connection Successful</span>
    <h1>Test Email Received</h1>
    <p>Great news! Your <strong>Brevo transactional email integration</strong> is functioning smoothly.</p>
    
    <div class="summary-box">
      <div class="summary-row"><span class="summary-label">Sender Name:</span><span class="summary-val">${activeSenderName}</span></div>
      <div class="summary-row"><span class="summary-label">Sender Email:</span><span class="summary-val">${activeSenderEmail}</span></div>
      <div class="summary-row"><span class="summary-label">Test Recipient:</span><span class="summary-val">${toEmail}</span></div>
      <div class="summary-row"><span class="summary-label">Timestamp:</span><span class="summary-val">${new Date().toUTCString()}</span></div>
    </div>

    <p>Automated order receipts and class booking confirmations will now dispatch properly through Brevo.</p>
  `;

  const htmlContent = emailLayout({
    title: subject,
    brandName: activeSenderName,
    content,
    footerText: `Sent from the ${activeSenderName} Admin Panel via Brevo SMTP API.`,
  });

  const textContent = `Brevo Connection Successful!\n\nSender: ${activeSenderName} <${activeSenderEmail}>\nRecipient: ${toEmail}\nSent: ${new Date().toUTCString()}`;

  const result = await sendBrevoEmail({
    to: toEmail,
    subject,
    htmlContent,
    textContent,
    sender: {
      name: activeSenderName,
      email: activeSenderEmail,
    },
    apiKey: activeKey,
    settings: currentSettings,
  });

  return {
    ...result,
    to: toEmail,
    senderEmail: activeSenderEmail,
  };
}

/**
 * Dispatches Order Confirmation to Customer & Alert to Admin when an order is paid.
 */
export async function sendOrderPaidEmails(order) {
  if (!order) return;
  const settings = await Setting.getSingleton();
  const effective = getEffectiveEmailConfig(settings);

  if (!effective.isConfigured) {
    console.log('[EmailService] Brevo is not configured. Skipping order paid emails for order:', order.orderNumber);
    return;
  }

  const brandName = effective.senderName || 'Sew Lets Face It';
  const siteUrl = config.clientUrls[0] || 'https://www.sewletsfaceit.co.uk';

  // 1. Send confirmation to Customer
  if (effective.notifications.orderConfirmationCustomer && order.email) {
    try {
      const itemsHtml = order.items
        .map((item) => {
          const details = [item.variant && `Option: ${item.variant}`, item.personalisation && `Custom: "${item.personalisation}"`]
            .filter(Boolean)
            .join('<br>');
          return `
            <tr>
              <td>
                <strong>${item.name}</strong>
                ${details ? `<div style="font-size: 12px; color: #716b64; margin-top: 3px;">${details}</div>` : ''}
              </td>
              <td style="text-align: center;">${item.quantity}</td>
              <td style="text-align: right;">£${item.unitPrice.toFixed(2)}</td>
              <td style="text-align: right; font-weight: 600;">£${item.lineTotal.toFixed(2)}</td>
            </tr>
          `;
        })
        .join('');

      const address = order.shippingAddress || {};
      const addressLines = [
        address.line1,
        address.line2,
        address.city,
        address.county,
        address.postcode,
        address.country || 'UK',
      ]
        .filter(Boolean)
        .join(', ');

      const content = `
        <span class="pill pill-success">Payment Received</span>
        <h1>Thank you for your order, ${order.customer?.name || 'there'}!</h1>
        <p>We've received your payment and are getting your handmade items ready. Here are the details of your purchase:</p>

        <div class="summary-box">
          <div class="summary-row"><span class="summary-label">Order Reference:</span><span class="summary-val">#${order.orderNumber}</span></div>
          <div class="summary-row"><span class="summary-label">Order Date:</span><span class="summary-val">${formatUkDateTime(order.createdAt || new Date())}</span></div>
          <div class="summary-row"><span class="summary-label">Payment Method:</span><span class="summary-val">Card via Stripe</span></div>
        </div>

        <h2>Items Ordered</h2>
        <table class="table-list">
          <thead>
            <tr>
              <th>Item</th>
              <th style="text-align: center;">Qty</th>
              <th style="text-align: right;">Price</th>
              <th style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div class="summary-box">
          <div class="summary-row"><span class="summary-label">Subtotal:</span><span class="summary-val">£${order.subtotal.toFixed(2)}</span></div>
          <div class="summary-row"><span class="summary-label">UK Delivery:</span><span class="summary-val">${order.shippingCost === 0 ? 'FREE' : `£${order.shippingCost.toFixed(2)}`}</span></div>
          ${order.discountAmount > 0 ? `<div class="summary-row"><span class="summary-label">Promo Discount (${order.promoCode}):</span><span class="summary-val">-£${order.discountAmount.toFixed(2)}</span></div>` : ''}
          <div class="summary-row total-row"><span class="summary-label" style="color: #8b3a42;">Total Paid:</span><span class="summary-val" style="color: #8b3a42;">£${order.total.toFixed(2)}</span></div>
        </div>

        <h2>Delivery Address</h2>
        <div class="address-card">
          <strong>${order.customer?.name || ''}</strong><br>
          ${addressLines}
          ${order.customer?.phone ? `<br>Tel: ${order.customer.phone}` : ''}
        </div>

        <p>If you have any questions or bespoke requests regarding your order, feel free to reply directly to this email or reach us at <a href="mailto:${effective.senderEmail}" style="color: #8b3a42;">${effective.senderEmail}</a>.</p>
      `;

      const subject = `Order Confirmation #${order.orderNumber} - ${brandName}`;
      const htmlContent = emailLayout({ title: subject, brandName, content });

      await sendBrevoEmail({
        to: order.email,
        subject,
        htmlContent,
        sender: { name: brandName, email: effective.senderEmail },
        settings,
      });
      console.log(`[EmailService] Customer order confirmation sent for #${order.orderNumber} to ${order.email}`);
    } catch (err) {
      console.error(`[EmailService] Failed to send customer order email for #${order.orderNumber}:`, err.message);
    }
  }

  // 2. Send Alert to Admin / Owner
  if (effective.notifications.orderAlertAdmin && effective.adminEmail) {
    try {
      const itemsListText = order.items.map((i) => `• ${i.quantity}x ${i.name} (£${i.lineTotal.toFixed(2)})`).join('<br>');
      const adminUrl = `${siteUrl}/admin/orders`;

      const adminContent = `
        <span class="pill pill-alert">New Customer Order</span>
        <h1>New Order Received: #${order.orderNumber}</h1>
        <p>A new order has been paid and requires fulfillment.</p>

        <div class="summary-box">
          <div class="summary-row"><span class="summary-label">Order Total:</span><span class="summary-val" style="color: #8b3a42; font-size: 16px;">£${order.total.toFixed(2)}</span></div>
          <div class="summary-row"><span class="summary-label">Customer Name:</span><span class="summary-val">${order.customer?.name}</span></div>
          <div class="summary-row"><span class="summary-label">Customer Email:</span><span class="summary-val">${order.email}</span></div>
          <div class="summary-row"><span class="summary-label">Customer Phone:</span><span class="summary-val">${order.customer?.phone || 'Not provided'}</span></div>
          <div class="summary-row"><span class="summary-label">Shipping Postcode:</span><span class="summary-val">${order.shippingAddress?.postcode}</span></div>
        </div>

        <h2>Items:</h2>
        <p style="background: #faf8f5; border: 1px solid #eee8df; padding: 12px 14px; border-radius: 6px; line-height: 1.8;">
          ${itemsListText}
        </p>

        <a href="${adminUrl}" class="button">View Order in Admin Panel</a>
      `;

      const adminSubject = `[New Order] #${order.orderNumber} (£${order.total.toFixed(2)}) from ${order.customer?.name || order.email}`;
      const adminHtml = emailLayout({ title: adminSubject, brandName, content: adminContent });

      await sendBrevoEmail({
        to: effective.adminEmail,
        subject: adminSubject,
        htmlContent: adminHtml,
        sender: { name: brandName, email: effective.senderEmail },
        settings,
      });
      console.log(`[EmailService] Admin order alert sent for #${order.orderNumber} to ${effective.adminEmail}`);
    } catch (err) {
      console.error(`[EmailService] Failed to send admin order alert for #${order.orderNumber}:`, err.message);
    }
  }
}

/**
 * Dispatches Class Booking Confirmation to Customer & Alert to Admin when a class booking is paid.
 */
export async function sendClassBookingPaidEmails(booking) {
  if (!booking) return;
  const settings = await Setting.getSingleton();
  const effective = getEffectiveEmailConfig(settings);

  if (!effective.isConfigured) {
    console.log('[EmailService] Brevo is not configured. Skipping class booking paid emails for booking:', booking.bookingNumber);
    return;
  }

  const brandName = effective.senderName || 'Sew Lets Face It';
  const siteUrl = config.clientUrls[0] || 'https://www.sewletsfaceit.co.uk';
  const dateFormatted = formatUkDateTime(booking.sessionStartsAt);
  const venue = booking.venue || settings.classes?.venue || 'LOTT Bazaar, 29 Clemens Street, Leamington Spa';

  // 1. Send confirmation to Customer
  if (effective.notifications.classBookingCustomer && booking.email) {
    try {
      const content = `
        <span class="pill pill-success">Booking Confirmed</span>
        <h1>We can't wait to see you, ${booking.name}!</h1>
        <p>Your place in our Sewing Class has been reserved and confirmed. Here are all the details for your session:</p>

        <div class="summary-box">
          <div class="summary-row"><span class="summary-label">Booking Reference:</span><span class="summary-val">#${booking.bookingNumber}</span></div>
          <div class="summary-row"><span class="summary-label">Class Session:</span><span class="summary-val">${dateFormatted}</span></div>
          <div class="summary-row"><span class="summary-label">Duration:</span><span class="summary-val">${Math.round(booking.durationMinutes / 60)} hours</span></div>
          <div class="summary-row"><span class="summary-label">Places Booked:</span><span class="summary-val">${booking.places} place${booking.places > 1 ? 's' : ''}</span></div>
          <div class="summary-row total-row"><span class="summary-label" style="color: #8b3a42;">Total Paid:</span><span class="summary-val" style="color: #8b3a42;">£${booking.total.toFixed(2)}</span></div>
        </div>

        <h2>Venue &amp; Location</h2>
        <div class="address-card">
          <strong>${venue}</strong><br>
          Please arrive 5-10 minutes before the class begins so we can get everyone comfortable with their sewing stations.
        </div>

        <h2>What to Bring</h2>
        <p>All basic sewing equipment, machines, and thread are provided. If you have a specific fabric or garment project in mind, feel free to bring it along with you!</p>

        <p>If you need to get in touch before your class, simply reply to this email or contact us at <a href="mailto:${effective.senderEmail}" style="color: #8b3a42;">${effective.senderEmail}</a>.</p>
      `;

      const subject = `Sewing Class Booking Confirmed #${booking.bookingNumber} - ${brandName}`;
      const htmlContent = emailLayout({ title: subject, brandName, content });

      await sendBrevoEmail({
        to: booking.email,
        subject,
        htmlContent,
        sender: { name: brandName, email: effective.senderEmail },
        settings,
      });
      console.log(`[EmailService] Customer booking confirmation sent for #${booking.bookingNumber} to ${booking.email}`);
    } catch (err) {
      console.error(`[EmailService] Failed to send customer booking email for #${booking.bookingNumber}:`, err.message);
    }
  }

  // 2. Send Alert to Admin / Owner
  if (effective.notifications.classBookingAdmin && effective.adminEmail) {
    try {
      const adminUrl = `${siteUrl}/admin/classes`;
      const adminContent = `
        <span class="pill pill-alert">New Class Booking</span>
        <h1>New Sewing Class Booking: #${booking.bookingNumber}</h1>
        <p>Someone has just booked places for an upcoming sewing session.</p>

        <div class="summary-box">
          <div class="summary-row"><span class="summary-label">Attendee Name:</span><span class="summary-val">${booking.name}</span></div>
          <div class="summary-row"><span class="summary-label">Attendee Email:</span><span class="summary-val">${booking.email}</span></div>
          <div class="summary-row"><span class="summary-label">Attendee Phone:</span><span class="summary-val">${booking.phone || 'Not provided'}</span></div>
          <div class="summary-row"><span class="summary-label">Session Date & Time:</span><span class="summary-val">${dateFormatted}</span></div>
          <div class="summary-row"><span class="summary-label">Places Booked:</span><span class="summary-val">${booking.places}</span></div>
          <div class="summary-row"><span class="summary-label">Amount Paid:</span><span class="summary-val" style="color: #8b3a42; font-weight: 700;">£${booking.total.toFixed(2)}</span></div>
        </div>

        <a href="${adminUrl}" class="button">View Classes in Admin Panel</a>
      `;

      const adminSubject = `[New Class Booking] #${booking.bookingNumber} (${booking.places} place${booking.places > 1 ? 's' : ''}) - ${booking.name}`;
      const adminHtml = emailLayout({ title: adminSubject, brandName, content: adminContent });

      await sendBrevoEmail({
        to: effective.adminEmail,
        subject: adminSubject,
        htmlContent: adminHtml,
        sender: { name: brandName, email: effective.senderEmail },
        settings,
      });
      console.log(`[EmailService] Admin booking alert sent for #${booking.bookingNumber} to ${effective.adminEmail}`);
    } catch (err) {
      console.error(`[EmailService] Failed to send admin booking alert for #${booking.bookingNumber}:`, err.message);
    }
  }
}

/**
 * Dispatches an email when an order's status changes to shipped/dispatched.
 */
export async function sendOrderDispatchedEmail(order) {
  if (!order || !order.email) return;
  const settings = await Setting.getSingleton();
  const effective = getEffectiveEmailConfig(settings);

  if (!effective.isConfigured || !effective.notifications.orderDispatchedCustomer) return;

  const brandName = effective.senderName || 'Sew Lets Face It';
  const tracking = order.trackingNumber ? `<p><strong>Tracking Number:</strong> ${order.trackingNumber}</p>` : '';

  const content = `
    <span class="pill pill-success">Dispatched</span>
    <h1>Your order #${order.orderNumber} is on its way!</h1>
    <p>Good news! Your handmade items have been carefully packaged and posted.</p>
    
    <div class="summary-box">
      <div class="summary-row"><span class="summary-label">Order Reference:</span><span class="summary-val">#${order.orderNumber}</span></div>
      <div class="summary-row"><span class="summary-label">Delivery To:</span><span class="summary-val">${order.shippingAddress?.postcode || 'UK Address'}</span></div>
      ${order.trackingNumber ? `<div class="summary-row"><span class="summary-label">Tracking:</span><span class="summary-val">${order.trackingNumber}</span></div>` : ''}
    </div>

    ${tracking}
    <p>Thank you once again for supporting handmade UK crafts. We hope you love your order!</p>
  `;

  const subject = `Your Order #${order.orderNumber} Has Been Dispatched! - ${brandName}`;
  const htmlContent = emailLayout({ title: subject, brandName, content });

  try {
    await sendBrevoEmail({
      to: order.email,
      subject,
      htmlContent,
      sender: { name: brandName, email: effective.senderEmail },
      settings,
    });
    console.log(`[EmailService] Dispatched email sent for #${order.orderNumber} to ${order.email}`);
  } catch (err) {
    console.error(`[EmailService] Failed to send dispatch email for #${order.orderNumber}:`, err.message);
  }
}

/**
 * Dispatches an admin alert when a contact enquiry is submitted.
 */
export async function sendContactAlertEmail(enquiry) {
  if (!enquiry) return;
  const settings = await Setting.getSingleton();
  const effective = getEffectiveEmailConfig(settings);

  if (!effective.isConfigured || !effective.notifications.contactAlertAdmin || !effective.adminEmail) return;

  const brandName = effective.senderName || 'Sew Lets Face It';
  const siteUrl = config.clientUrls[0] || 'https://www.sewletsfaceit.co.uk';

  const content = `
    <span class="pill pill-alert">New Website Enquiry</span>
    <h1>New Message from ${enquiry.name}</h1>

    <div class="summary-box">
      <div class="summary-row"><span class="summary-label">From:</span><span class="summary-val">${enquiry.name} &lt;${enquiry.email}&gt;</span></div>
      <div class="summary-row"><span class="summary-label">Type:</span><span class="summary-val">${enquiry.enquiryType || 'General'}</span></div>
      ${enquiry.interest ? `<div class="summary-row"><span class="summary-label">Interest:</span><span class="summary-val">${enquiry.interest}</span></div>` : ''}
    </div>

    <h2>Message:</h2>
    <div class="address-card" style="white-space: pre-wrap;">${enquiry.message}</div>

    <a href="${siteUrl}/admin/enquiries" class="button">View Enquiries in Admin</a>
  `;

  const subject = `[New Enquiry] From ${enquiry.name} (${enquiry.enquiryType || 'Message'})`;
  const htmlContent = emailLayout({ title: subject, brandName, content });

  try {
    await sendBrevoEmail({
      to: effective.adminEmail,
      subject,
      htmlContent,
      sender: { name: brandName, email: effective.senderEmail },
      settings,
    });
    console.log(`[EmailService] Admin contact enquiry alert sent to ${effective.adminEmail}`);
  } catch (err) {
    console.error(`[EmailService] Failed to send admin contact enquiry alert:`, err.message);
  }
}
