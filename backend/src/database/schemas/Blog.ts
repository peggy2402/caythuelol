// src/models/Blog.ts
import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBlog extends Document {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  thumbnail: string;
  author: mongoose.Types.ObjectId;
  tags: string[];
  isPublished: boolean;
  views: number;
  sourceUrl?: string;
  sourceName?: string;
  isAiGenerated?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    content: { type: String, required: true },
    excerpt: { type: String },
    thumbnail: { type: String },
    author: { type: Schema.Types.ObjectId, ref: 'User' },
    tags: [{ type: String }],
    isPublished: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    sourceUrl: { type: String },
    sourceName: { type: String },
    isAiGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Blog: Model<IBlog> = mongoose.models.Blog || mongoose.model<IBlog>('Blog', BlogSchema);
export default Blog;
