import mongoose, { Document, Schema } from 'mongoose';

export type DesktopAuthSessionStatus = 'PENDING' | 'COMPLETED' | 'CONSUMED' | 'FAILED';

export interface IDesktopAuthSession extends Document {
  state: string;
  codeChallenge: string;
  status: DesktopAuthSessionStatus;
  exchangeCodeHash?: string | null;
  userId?: mongoose.Types.ObjectId | null;
  rememberMe: boolean;
  clientType?: 'DESKTOP' | 'MOBILE';
  deviceUuid?: string;
  errorReason?: string | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DesktopAuthSessionSchema = new Schema<IDesktopAuthSession>(
  {
    state: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    codeChallenge: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'CONSUMED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    exchangeCodeHash: {
      type: String,
      default: null,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rememberMe: {
      type: Boolean,
      default: true,
    },
    clientType: {
      type: String,
      enum: ['DESKTOP', 'MOBILE'],
      default: 'DESKTOP',
    },
    deviceUuid: {
      type: String,
      default: '',
    },
    errorReason: {
      type: String,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  },
);

const DesktopAuthSession =
  mongoose.models.DesktopAuthSession ||
  mongoose.model<IDesktopAuthSession>('DesktopAuthSession', DesktopAuthSessionSchema);

export default DesktopAuthSession;
