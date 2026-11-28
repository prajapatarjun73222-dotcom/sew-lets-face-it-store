import Setting from '../models/Setting.js';
import Order from '../models/Order.js';
import ClassBooking from '../models/ClassBooking.js';
import ClassSession from '../models/ClassSession.js';
import Product from '../models/Product.js';
import { getEffectiveStripeConfig, testStripeConnection } from '../config/stripe.js';
import { ensureUpcomingSessions } from '../services/classService.js';
import { getEffectiveEmailConfig, sendTestEmail } from '../services/emailService.js';
import { ApiError } from '../utils/ApiError.js';
import { normalizeImageList, normalizeImageUrl } from '../utils/imageUrl.js';

const FIELDS = ['brandName', 'brandDescription', 'contactEmail', 'announcement', 'contactPhone'];
const SOCIAL_FIELDS = ['instagram', 'facebook', 'etsy', 'website'];
const IMAGE_FIELDS = ['story', 'custom', 'banner'];
const IMAGE_LIST_FIELDS = ['hero', 'instagram'];
const ORDER_FIELDS = ['enabled', 'shippingFlatRate', 'freeShippingOver'];
const STRIPE_FIELDS = ['secretKey', 'webhookSecret'];
const EMAIL_FIELDS = ['brevoApiKey', 'senderEmail', 'senderName', 'adminEmail'];
const NOTIFICATION_FIELDS = [
  'orderConfirmationCustomer',
  'orderAlertAdmin',
  'orderDispatchedCustomer',
  'classBookingCustomer',
  'classBookingAdmin',
  'contactAlertAdmin',
];
const CLASS_FIELDS = [
  'enabled',
  'regularPrice',
  'offerPrice',
  'offerActive',
  'capacity',
  'weeksAhead',
  'durationMinutes',
  'venue',
  'image',
];

function present(settings, isAdmin = false) {
  const json = settings.toJSON();
  const emailEffective = getEffectiveEmailConfig(settings);
  const stripeEffective = getEffectiveStripeConfig(settings);

  const emailData = {
    provider: json.email?.provider || 'brevo',
    senderEmail: json.email?.senderEmail || emailEffective.senderEmail || '',
    senderName: json.email?.senderName || emailEffective.senderName || '',
    adminEmail: json.email?.adminEmail || emailEffective.adminEmail || '',
    notifications: emailEffective.notifications,
    isConfigured: emailEffective.isConfigured,
  };

  if (isAdmin) {
    emailData.brevoApiKey = json.email?.brevoApiKey || '';
    emailData.hasEnvKey = emailEffective.hasEnvKey;
  }

  const stripeData = {
    isConfigured: stripeEffective.isConfigured,
    webhookConfigured: stripeEffective.webhookConfigured,
    mode: stripeEffective.mode,
  };

  if (isAdmin) {
    stripeData.secretKey = json.stripe?.secretKey || '';
    stripeData.webhookSecret = json.stripe?.webhookSecret || '';
    stripeData.hasEnvSecretKey = stripeEffective.hasEnvSecretKey;
    stripeData.hasEnvWebhookSecret = stripeEffective.hasEnvWebhookSecret;
    stripeData.source = stripeEffective.source;
  }

  return {
    ...json,
    stripeConfigured: stripeEffective.isConfigured,
    checkoutAvailable: Boolean(json.orders?.enabled) && stripeEffective.isConfigured,
    classBookingAvailable: Boolean(json.classes?.enabled) && stripeEffective.isConfigured,
    email: emailData,
    stripe: stripeData,
  };
}

export async function getSettings(req, res) {
  const settings = await Setting.getSingleton();
  res.json({ settings: present(settings, req.user?.role === 'admin') });
}

export async function updateSettings(req, res) {
  const settings = await Setting.getSingleton();
  for (const field of FIELDS) {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  }
  if (req.body.social && typeof req.body.social === 'object') {
    for (const field of SOCIAL_FIELDS) {
      if (req.body.social[field] !== undefined) settings.social[field] = req.body.social[field];
    }
  }
  if (req.body.images && typeof req.body.images === 'object') {
    for (const field of IMAGE_FIELDS) {
      if (req.body.images[field] !== undefined) settings.images[field] = normalizeImageUrl(req.body.images[field]);
    }
    for (const field of IMAGE_LIST_FIELDS) {
      if (Array.isArray(req.body.images[field])) {
        settings.images[field] = normalizeImageList(req.body.images[field]).filter(Boolean);
      }
    }
  }
  if (req.body.orders && typeof req.body.orders === 'object') {
    for (const field of ORDER_FIELDS) {
      if (req.body.orders[field] !== undefined) settings.orders[field] = req.body.orders[field];
    }
  }
  if (req.body.stripe && typeof req.body.stripe === 'object') {
    if (!settings.stripe) settings.stripe = {};
    for (const field of STRIPE_FIELDS) {
      if (req.body.stripe[field] !== undefined) settings.stripe[field] = req.body.stripe[field];
    }
  }
  if (req.body.email && typeof req.body.email === 'object') {
    if (!settings.email) settings.email = {};
    for (const field of EMAIL_FIELDS) {
      if (req.body.email[field] !== undefined) settings.email[field] = req.body.email[field];
    }
    if (req.body.email.notifications && typeof req.body.email.notifications === 'object') {
      if (!settings.email.notifications) settings.email.notifications = {};
      for (const field of NOTIFICATION_FIELDS) {
        if (req.body.email.notifications[field] !== undefined) {
          settings.email.notifications[field] = Boolean(req.body.email.notifications[field]);
        }
      }
    }
  }
  const classesChanged = req.body.classes && typeof req.body.classes === 'object';
  if (classesChanged) {
    for (const field of CLASS_FIELDS) {
      if (req.body.classes[field] !== undefined) {
        settings.classes[field] = field === 'image' ? normalizeImageUrl(req.body.classes[field]) : req.body.classes[field];
      }
    }
    if (Array.isArray(req.body.classes.schedule)) {
      const seen = new Set();
      settings.classes.schedule = req.body.classes.schedule
        .map(({ weekday, time }) => ({ weekday, time }))
        .filter((slot) => {
          const key = `${slot.weekday}-${slot.time}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time));
    }
  }
  await settings.save();
  if (classesChanged) await ensureUpcomingSessions(settings.classes, { force: true });
  res.json({ settings: present(settings, true) });
}

export async function sendTestEmailController(req, res) {
  const settings = await Setting.getSingleton();
  const recipient = req.body.toEmail?.trim() || req.user?.email || settings.contactEmail;

  if (!recipient) {
    throw ApiError.badRequest('Please provide a recipient email address to send the test email.');
  }

  const result = await sendTestEmail({
    toEmail: recipient,
    settings,
    apiKey: req.body.apiKey,
    senderEmail: req.body.senderEmail,
    senderName: req.body.senderName,
  });
  res.json({
    success: true,
    message: `Test email sent successfully to ${recipient}!`,
    details: result,
  });
}

export async function testStripeController(req, res) {
  const settings = await Setting.getSingleton();
  const result = await testStripeConnection({
    settings,
    secretKey: req.body.secretKey,
    webhookSecret: req.body.webhookSecret,
  });
  res.json(result);
}

export async function clearTestRecordsController(_req, res) {
  // 1. Restock products for any orders where stock was deducted
  const orders = await Order.find({ stockAdjusted: true });
  for (const order of orders) {
    for (const item of order.items) {
      if (item.stockDeducted && item.product) {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
      }
    }
  }

  // 2. Reset placesTaken on all class sessions to 0
  await ClassSession.updateMany({}, { $set: { placesTaken: 0 } });

  // 3. Delete all orders and all class bookings (truncate)
  const [deletedOrders, deletedBookings] = await Promise.all([
    Order.deleteMany({}),
    ClassBooking.deleteMany({}),
  ]);

  res.json({
    success: true,
    message: `Successfully cleared ${deletedOrders.deletedCount} test order(s) and ${deletedBookings.deletedCount} class booking(s). Inventory and class seats have been restored.`,
    deletedOrders: deletedOrders.deletedCount,
    deletedBookings: deletedBookings.deletedCount,
  });
}
