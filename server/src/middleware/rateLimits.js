import rateLimit from 'express-rate-limit';

const base = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
};

export const loginLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: 'Too many sign-in attempts. Please try again in 15 minutes.' },
});

export const formLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many submissions. Please try again later.' },
});

export const checkoutLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: { message: 'Too many checkout attempts. Please try again later.' },
});

export const classBookingLimiter = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many booking attempts. Please try again later.' },
});

export const confirmationLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 60,
  message: { message: 'Too many requests. Please try again shortly.' },
});

export const lookupLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many order lookups. Please try again in 15 minutes.' },
});

export const promoLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 40,
  message: { message: 'Too many promo code attempts. Please try again shortly.' },
});

export const analyticsLimiter = rateLimit({
  ...base,
  windowMs: 60 * 1000,
  limit: 60,
  message: { message: 'Too many analytics requests.' },
});
