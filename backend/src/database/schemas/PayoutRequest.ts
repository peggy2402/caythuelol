import mongoose, { Schema, Model, models, Document } from 'mongoose';

export enum PayoutRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  REJECTED = 'REJECTED',
}

export interface IPayoutRequest extends Document {
  boosterId: mongoose.Types.ObjectId;
  earningIds: mongoose.Types.ObjectId[];
  grossAmount: number;
  pitTaxRate: number;
  pitTaxAmount: number;
  transferFee: number;
  netPayoutAmount: number;
  bankInfoSnapshot: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  status: PayoutRequestStatus;
  bankTransferRef?: string;
  approvedBy?: mongoose.Types.ObjectId;
  paidAt?: Date;
  note?: string;
  rejectReasonCode?: string;
  rejectedAt?: Date;
  isTest?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PayoutRequestSchema = new Schema<IPayoutRequest>(
  {
    boosterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    earningIds: [{ type: Schema.Types.ObjectId, ref: 'ContractorEarning', required: true }],
    grossAmount: { type: Number, required: true, min: 0 },
    pitTaxRate: { type: Number, default: 0, min: 0, max: 1 },
    pitTaxAmount: { type: Number, default: 0, min: 0 },
    transferFee: { type: Number, default: 0, min: 0 },
    netPayoutAmount: { type: Number, required: true, min: 0 },
    bankInfoSnapshot: {
      bankName: { type: String, required: true },
      accountNumber: { type: String, required: true },
      accountHolder: { type: String, required: true },
    },
    status: {
      type: String,
      enum: Object.values(PayoutRequestStatus),
      default: PayoutRequestStatus.PENDING,
      index: true,
    },
    bankTransferRef: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    paidAt: { type: Date },
    note: { type: String, default: '' },
    rejectReasonCode: { type: String },
    rejectedAt: { type: Date },
    isTest: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

const PayoutRequest: Model<IPayoutRequest> =
  models.PayoutRequest ||
  mongoose.model<IPayoutRequest>('PayoutRequest', PayoutRequestSchema);

export default PayoutRequest;
