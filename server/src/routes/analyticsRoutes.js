import { Router } from 'express';
import { body } from 'express-validator';
import { trackPageView } from '../controllers/analyticsController.js';
import { withValidation } from '../middleware/validate.js';
import { analyticsLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.post(
  '/pageview',
  analyticsLimiter,
  withValidation([
    body('path').isString().trim().isLength({ min: 1, max: 300 }),
    body('sessionId').isString().trim().isLength({ min: 8, max: 64 }),
    body('title').optional().isString().trim().isLength({ max: 200 }),
    body('referrer').optional().isString().trim().isLength({ max: 500 }),
  ]),
  trackPageView
);

export default router;
