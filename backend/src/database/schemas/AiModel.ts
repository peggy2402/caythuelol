import mongoose, { Schema, Document } from 'mongoose';

export type AiProvider = 'GEMINI' | 'GROQ' | 'OPENROUTER' | 'OPENAI' | 'OPENAI_COMPATIBLE';
export const AI_PROVIDERS: AiProvider[] = [
  'GEMINI',
  'GROQ',
  'OPENROUTER',
  'OPENAI',
  'OPENAI_COMPATIBLE',
];

export interface IAiModel extends Document {
  label: string;
  provider: AiProvider;
  modelId: string;
  /** Chỉ dùng cho OPENAI_COMPATIBLE (OpenRouter, DeepSeek, Together...) */
  baseUrl?: string;
  /** API Key riêng (AES-256). Bỏ trống => dùng biến môi trường theo provider */
  apiKeyEnc?: string;
  temperature: number;
  maxOutputTokens: number;
  priority: number;
  isActive: boolean;
  isDefault: boolean;
  notes?: string;
  lastPingAt?: Date | null;
  lastPingOk?: boolean | null;
  lastLatencyMs?: number | null;
  lastPingMessage?: string;
  lastUsedAt?: Date | null;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const AiModelSchema = new Schema<IAiModel>(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    provider: { type: String, enum: AI_PROVIDERS, required: true, index: true },
    modelId: { type: String, required: true, trim: true, maxlength: 120 },
    baseUrl: { type: String, trim: true, maxlength: 300, default: '' },
    apiKeyEnc: { type: String, default: '' },
    temperature: { type: Number, default: 0.9, min: 0, max: 2 },
    maxOutputTokens: { type: Number, default: 2048, min: 128, max: 32768 },
    priority: { type: Number, default: 10, index: true },
    isActive: { type: Boolean, default: true, index: true },
    isDefault: { type: Boolean, default: false, index: true },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
    lastPingAt: { type: Date, default: null },
    lastPingOk: { type: Boolean, default: null },
    lastLatencyMs: { type: Number, default: null },
    lastPingMessage: { type: String, default: '' },
    lastUsedAt: { type: Date, default: null },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

AiModelSchema.index({ provider: 1, modelId: 1 });

export default mongoose.models.AiModel || mongoose.model<IAiModel>('AiModel', AiModelSchema);
