import mongoose, { Schema, Model, models, Document } from 'mongoose';

export enum ContractorEarningStatus {
  PENDING = 'PENDING',
  HELD = 'HELD',
  AVAILABLE = 'AVAILABLE',
  PAYOUT_REQUESTED = 'PAYOUT_REQUESTED',
  PAYOUT_PROCESSING = 'PAYOUT_PROCESSING',
  PAID = 'PAID',
  REFUND_PENDING = 'REFUND_PENDING',
  REVERSED = 'REVERSED',
  DISPUTED = 'DISPUTED',
}

export interface IContractorEarning extends Document {
  orderId: mongoose.Types.ObjectId;
  boosterId: mongoose.Types.ObjectId;
  grossOrderAmount: number;
  contractorShareAmount: number;
  status: ContractorEarningStatus;
  holdUntil?: Date;
  availableAt?: Date;
  payoutRequestId?: mongoose.Types.ObjectId;
  paidAt?: Date;
  note?: string;
  isTest?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ContractorEarningSchema = new Schema<IContractorEarning>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    boosterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    grossOrderAmount: { type: Number, required: true, min: 0 },
    contractorShareAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: Object.values(ContractorEarningStatus),
      default: ContractorEarningStatus.PENDING,
      index: true,
    },
    holdUntil: { type: Date },
    availableAt: { type: Date },
    payoutRequestId: { type: Schema.Types.ObjectId, ref: 'PayoutRequest', index: true },
    paidAt: { type: Date },
    note: { type: String, default: '' },
    isTest: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

ContractorEarningSchema.index({ orderId: 1, boosterId: 1 }, { unique: true });
ContractorEarningSchema.index({ boosterId: 1, status: 1 });

const ContractorEarning: Model<IContractorEarning> =
  models.ContractorEarning ||
  mongoose.model<IContractorEarning>('ContractorEarning', ContractorEarningSchema);

export default ContractorEarning;
