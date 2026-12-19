import mongoose, { Schema, Document } from 'mongoose';
import type { SocialPlatform } from './SocialPost';

export interface ISocialAccount extends Document {
  platform: SocialPlatform;
  label: string;
  handle?: string;
  externalId?: string;
  groupTag?: string;
  credentialsEnc: string;
  isActive: boolean;
  lastTestedAt?: Date | null;
  lastTestOk?: boolean | null;
  lastTestMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SocialAccountSchema = new Schema<ISocialAccount>(
  {
    platform: {
      type: String,
      enum: ['FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'THREADS', 'YOUTUBE'],
      required: true,
      index: true,
    },
    label: { type: String, required: true, trim: true, maxlength: 120 },
    handle: { type: String, trim: true, maxlength: 100 },
    externalId: { type: String, trim: true, maxlength: 120, index: true },
    groupTag: { type: String, trim: true, default: 'Chung', maxlength: 40 },
    credentialsEnc: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    lastTestedAt: { type: Date, default: null },
    lastTestOk: { type: Boolean, default: null },
    lastTestMessage: { type: String, default: '' },
  },
  { timestamps: true },
);

SocialAccountSchema.index({ platform: 1, externalId: 1 });

export default mongoose.models.SocialAccount ||
  mongoose.model<ISocialAccount>('SocialAccount', SocialAccountSchema);
