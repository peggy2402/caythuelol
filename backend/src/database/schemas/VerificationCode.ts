import mongoose, { Schema, Document } from 'mongoose';

export type VerificationCodeType =
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_RESET'
  | 'CHANGE_EMAIL'
  | 'NEW_DEVICE_LOGIN';

export interface IVerificationCode extends Document {
  email: string;
  code: string;
  type: VerificationCodeType;
  userId?: mongoose.Types.ObjectId | null;
  challengeToken?: string | null;
  deviceId?: string | null;
  deviceLabel?: string | null;
  ip?: string | null;
  deliveryChannel?: 'DEVICE' | 'EMAIL';
  otpEncrypted?: string | null;
  expiresAt: Date;
  attempts: number;
}

const VerificationCodeSchema: Schema = new Schema(
  {
    email: { type: String, required: true },
    code: { type: String, required: true },
    type: {
      type: String,
      enum: ['EMAIL_VERIFICATION', 'PASSWORD_RESET', 'CHANGE_EMAIL', 'NEW_DEVICE_LOGIN'],
      default: 'EMAIL_VERIFICATION',
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    challengeToken: { type: String, default: null, index: true },
    deviceId: { type: String, default: null },
    deviceLabel: { type: String, default: null },
    ip: { type: String, default: null },
    deliveryChannel: { type: String, enum: ['DEVICE', 'EMAIL'], default: 'EMAIL' },
    otpEncrypted: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// TTL Index: Tự động xóa document sau khi field expiresAt trôi qua
// expireAfterSeconds: 0 nghĩa là xóa đúng lúc expiresAt
VerificationCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.VerificationCode ||
  mongoose.model<IVerificationCode>('VerificationCode', VerificationCodeSchema);