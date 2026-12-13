import mongoose, { Schema, Document } from 'mongoose';

export type RefreshClientType = 'DESKTOP' | 'MOBILE';

export interface IRefreshSession extends Document {
  userId: mongoose.Types.ObjectId;
  /** Một "gia đình" token = 1 chuỗi xoay vòng của 1 thiết bị. Phát hiện tái sử dụng => thu hồi cả gia đình. */
  familyId: string;
  /** SHA-256 của refresh token (không bao giờ lưu token gốc). */
  tokenHash: string;
  clientType: RefreshClientType;
  deviceUuid?: string;
  rememberMe: boolean;
  userAgent?: string;
  ip?: string;
  /** Hạn trượt (sliding) của token này. */
  expiresAt: Date;
  /** Hạn tuyệt đối của cả gia đình (không thể gia hạn quá mốc này). */
  absoluteExpiresAt: Date;
  /** Đã được đổi sang token mới (xoay vòng). */
  usedAt?: Date | null;
  /** Bị thu hồi (đăng xuất, thu hồi thiết bị, phát hiện tái sử dụng...). */
  revokedAt?: Date | null;
  revokeReason?: string;
  lastUsedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const RefreshSessionSchema = new Schema<IRefreshSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    clientType: { type: String, enum: ['DESKTOP', 'MOBILE'], required: true },
    deviceUuid: { type: String, default: '', index: true },
    rememberMe: { type: Boolean, default: true },
    userAgent: { type: String, default: '', maxlength: 300 },
    ip: { type: String, default: '', maxlength: 80 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 86400 * 7 } },
    absoluteExpiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: '' },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.models.RefreshSession ||
  mongoose.model<IRefreshSession>('RefreshSession', RefreshSessionSchema);
