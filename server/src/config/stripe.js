import Stripe from 'stripe';
import { config } from './env.js';
import { ApiError } from '../utils/ApiError.js';

let cachedClient = null;
let cachedSecretKey = '';

function detectStripeMode(secretKey) {
  if (!secretKey) return null;
  if (secretKey.startsWith('sk_live_') || secretKey.startsWith('rk_live_')) return 'live';
  if (secretKey.startsWith('sk_test_') || secretKey.startsWith('rk_test_')) return 'test';
  return 'unknown';
}

/**
 * Resolves the effective Stripe configuration from the Setting document
 * with environment variable fallbacks.
 */
export function getEffectiveStripeConfig(settings) {
  const dbStripe = settings?.stripe || {};
  const dbSecretKey = (dbStripe.secretKey || '').trim();
  const dbWebhookSecret = (dbStripe.webhookSecret || '').trim();
  const envSecretKey = (config.stripeSecretKey || '').trim();
  const envWebhookSecret = (config.stripeWebhookSecret || '').trim();

  const secretKey = dbSecretKey || envSecretKey;
  const webhookSecret = dbWebhookSecret || envWebhookSecret;

  return {
    secretKey,
    webhookSecret,
    isConfigured: Boolean(secretKey),
    webhookConfigured: Boolean(webhookSecret),
    mode: detectStripeMode(secretKey),
    source: dbSecretKey ? 'admin' : envSecretKey ? 'env' : null,
    hasEnvSecretKey: Boolean(envSecretKey),
    hasEnvWebhookSecret: Boolean(envWebhookSecret),
  };
}

export function isStripeConfigured(settings) {
  return getEffectiveStripeConfig(settings).isConfigured;
}

export function getStripeWebhookSecret(settings) {
  return getEffectiveStripeConfig(settings).webhookSecret;
}

export function getStripe(settings) {
  const { secretKey } = getEffectiveStripeConfig(settings);
  if (!secretKey) return null;
  if (!cachedClient || cachedSecretKey !== secretKey) {
    cachedClient = new Stripe(secretKey);
    cachedSecretKey = secretKey;
  }
  return cachedClient;
}

/**
 * Verifies a Stripe secret key (and optional webhook secret format) against Stripe's API.
 */
export async function testStripeConnection({ settings, secretKey, webhookSecret } = {}) {
  const effective = getEffectiveStripeConfig(settings);
  const activeSecretKey = (secretKey || effective.secretKey || '').trim();
  const activeWebhookSecret = (webhookSecret || effective.webhookSecret || '').trim();

  if (!activeSecretKey) {
    throw ApiError.badRequest('Stripe secret key is missing. Enter a secret key before testing.');
  }
  if (!/^[sr]k_(test|live)_\S+$/.test(activeSecretKey)) {
    throw ApiError.badRequest(
      'Invalid Stripe secret key format. Use a secret key starting with sk_test_, sk_live_, rk_test_, or rk_live_.'
    );
  }
  if (activeWebhookSecret && !/^whsec_\S+$/.test(activeWebhookSecret)) {
    throw ApiError.badRequest('Invalid Stripe webhook secret format. It should start with whsec_.');
  }

  const client = new Stripe(activeSecretKey);
  try {
    await client.checkout.sessions.list({ limit: 1 });
  } catch (err) {
    throw ApiError.badRequest(`Stripe connection failed: ${err.message || 'Unable to authenticate with Stripe.'}`);
  }

  const mode = detectStripeMode(activeSecretKey);
  const modeLabel = mode === 'live' ? 'Live mode' : mode === 'test' ? 'Test mode' : 'Connected';

  return {
    success: true,
    mode,
    webhookConfigured: Boolean(activeWebhookSecret),
    message: activeWebhookSecret
      ? `Stripe connected successfully (${modeLabel}) with webhook secret present.`
      : `Stripe secret key verified (${modeLabel}). Add a webhook signing secret (whsec_...) to enable webhook updates.`,
  };
}
