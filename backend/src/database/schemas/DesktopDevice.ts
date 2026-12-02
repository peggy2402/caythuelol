import mongoose, { Schema, Document } from 'mongoose';

export interface IDesktopDevice extends Document {
  userId: mongoose.Types.ObjectId;
  deviceUuid: string;
  displayName: string;
  os: string;
  osVersion?: string;
  arch: string;
  appVersion: string;
  lastSeenAt: Date;
  revokedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const DesktopDeviceSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    deviceUuid: { type: String, required: true, trim: true },
    displayName: { type: String, required: true, trim: true, maxlength: 120 },
    os: { type: String, required: true, trim: true, maxlength: 40 },
    osVersion: { type: String, default: '', trim: true, maxlength: 120 },
    arch: { type: String, required: true, trim: true, maxlength: 40 },
    appVersion: { type: String, required: true, trim: true, maxlength: 40 },
    lastSeenAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

DesktopDeviceSchema.index({ userId: 1, deviceUuid: 1 }, { unique: true });

export default mongoose.models.DesktopDevice ||
  mongoose.model<IDesktopDevice>('DesktopDevice', DesktopDeviceSchema);
