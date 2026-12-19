import mongoose, { Schema, Document } from 'mongoose';

export type SocialPlatform = 'FACEBOOK' | 'INSTAGRAM' | 'X' | 'TIKTOK' | 'THREADS' | 'YOUTUBE';
export type YouTubePrivacyStatus = 'public' | 'unlisted' | 'private';

export interface IYouTubePostOptions {
  title?: string;
  privacyStatus?: YouTubePrivacyStatus;
  tags?: string[];
  thumbnailUrl?: string;
  madeForKids?: boolean;
}
export type SocialMediaType = 'VIDEO' | 'IMAGE' | 'TEXT';
export type SocialPostFormat =
  | 'TEXT'
  | 'IMAGE'
  | 'CAROUSEL'
  | 'VIDEO'
  | 'REEL'
  | 'STORY'
  | 'LINK';
export type SocialPostStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'PARTIAL'
  | 'FAILED';

export interface ISocialPublishResult {
  platform: SocialPlatform;
  accountId?: string;
  accountLabel?: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  postId?: string;
  postUrl?: string;
  error?: string;
  publishedAt?: Date;
}

export interface ISocialPost extends Document {
  title: string;
  caption: string;
  mediaUrl?: string;
  mediaUrls?: string[];
  mediaType: SocialMediaType;
  postFormat?: SocialPostFormat;
  linkUrl?: string;
  platforms: SocialPlatform[];
  targetAccountIds?: string[];
  staggerMinutes?: number;
  status: SocialPostStatus;
  scheduledAt?: Date | null;
  publishedAt?: Date | null;
  results: ISocialPublishResult[];
  youtubeOptions?: IYouTubePostOptions;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SocialPublishResultSchema = new Schema<ISocialPublishResult>(
  {
    platform: {
      type: String,
      enum: ['FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'THREADS', 'YOUTUBE'],
      required: true,
    },
    accountId: { type: String },
    accountLabel: { type: String },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED', 'SKIPPED'],
      required: true,
    },
    postId: { type: String },
    postUrl: { type: String },
    error: { type: String },
    publishedAt: { type: Date },
  },
  { _id: false },
);

const SocialPostSchema = new Schema<ISocialPost>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    caption: { type: String, required: true, trim: true, maxlength: 5000 },
    mediaUrl: { type: String, trim: true },
    mediaUrls: { type: [String], default: [] },
    mediaType: {
      type: String,
      enum: ['VIDEO', 'IMAGE', 'TEXT'],
      default: 'VIDEO',
    },
    postFormat: {
      type: String,
      enum: ['TEXT', 'IMAGE', 'CAROUSEL', 'VIDEO', 'REEL', 'STORY', 'LINK'],
      default: 'VIDEO',
    },
    linkUrl: { type: String, trim: true },
    platforms: {
      type: [String],
      enum: ['FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'THREADS', 'YOUTUBE'],
      default: ['FACEBOOK'],
    },
    targetAccountIds: {
      type: [String],
      default: [],
    },
    staggerMinutes: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'PARTIAL', 'FAILED'],
      default: 'DRAFT',
      index: true,
    },
    scheduledAt: { type: Date, default: null, index: true },
    publishedAt: { type: Date, default: null },
    results: { type: [SocialPublishResultSchema], default: [] },
    youtubeOptions: {
      type: new Schema<IYouTubePostOptions>(
        {
          title: { type: String, trim: true, maxlength: 100 },
          privacyStatus: {
            type: String,
            enum: ['public', 'unlisted', 'private'],
            default: 'public',
          },
          tags: { type: [String], default: [] },
          thumbnailUrl: { type: String, trim: true },
          madeForKids: { type: Boolean, default: false },
        },
        { _id: false },
      ),
      default: undefined,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

SocialPostSchema.index({ status: 1, scheduledAt: 1 });

export default mongoose.models.SocialPost ||
  mongoose.model<ISocialPost>('SocialPost', SocialPostSchema);
