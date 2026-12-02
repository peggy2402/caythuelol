import mongoose, { Schema, Document } from 'mongoose';

export interface ISpectatorLiveMatch {
  gameMode?: string;
  gameType?: string;
  mapId?: number;
  gameLengthSeconds?: number;
  participantCount?: number;
}

export interface ISpectatorSession extends Document {
  sessionId: string;
  orderId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  gameCode: string;
  platformId: string;
  gameId: string;
  spectatorHost: string;
  encryptionKeyEncrypted: string;
  liveMatch?: ISpectatorLiveMatch;
  expiresAt: Date;
  consumedAt?: Date | null;
  consumedByDeviceUuid?: string | null;
  launchStatus: string;
  statusDetail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const SpectatorSessionSchema: Schema = new Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    gameCode: { type: String, required: true, default: 'LOL' },
    platformId: { type: String, required: true },
    gameId: { type: String, required: true },
    spectatorHost: { type: String, required: true },
    encryptionKeyEncrypted: { type: String, required: true },
    liveMatch: {
      gameMode: { type: String },
      gameType: { type: String },
      mapId: { type: Number },
      gameLengthSeconds: { type: Number },
      participantCount: { type: Number },
    },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    consumedByDeviceUuid: { type: String, default: null },
    launchStatus: { type: String, default: 'PENDING' },
    statusDetail: { type: String, default: null },
  },
  { timestamps: true },
);

// Tự động dọn dẹp phiên cũ sau 10 phút kể từ lúc hết hạn
SpectatorSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 600 });

export default mongoose.models.SpectatorSession ||
  mongoose.model<ISpectatorSession>('SpectatorSession', SpectatorSessionSchema);
