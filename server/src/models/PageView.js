import mongoose from 'mongoose';

const pageViewSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, trim: true, maxlength: 300, index: true },
    title: { type: String, trim: true, maxlength: 200, default: '' },
    referrer: { type: String, trim: true, maxlength: 500, default: '' },
    sessionId: { type: String, required: true, trim: true, maxlength: 64, index: true },
    device: {
      type: String,
      enum: ['desktop', 'mobile', 'tablet', 'unknown'],
      default: 'unknown',
      index: true,
    },
    userAgent: { type: String, trim: true, maxlength: 400, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

pageViewSchema.index({ createdAt: -1 });
pageViewSchema.index({ createdAt: 1, path: 1 });

export default mongoose.model('PageView', pageViewSchema);
