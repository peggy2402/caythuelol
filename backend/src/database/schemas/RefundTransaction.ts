import mongoose, { Schema, Model, models, Document } from 'mongoose';

export enum RefundTransactionStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REJECTED = 'REJECTED',
}

export interface IRefundTransaction extends Document {
  orderId: mongoose.Types.ObjectId;
  orderPaymentId?: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  refundAmount: number;
  reason: string;
  customerBankInfo: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  status: RefundTransactionStatus;
  bankTransferRef?: string;
  processedBy?: mongoose.Types.ObjectId;
  completedAt?: Date;
  isTest?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RefundTransactionSchema = new Schema<IRefundTransaction>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderPaymentId: { type: Schema.Types.ObjectId, ref: 'OrderPayment' },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refundAmount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true },
    customerBankInfo: {
      bankName: { type: String, required: true },
      accountNumber: { type: String, required: true },
      accountHolder: { type: String, required: true },
    },
    status: {
      type: String,
      enum: Object.values(RefundTransactionStatus),
      default: RefundTransactionStatus.PENDING,
      index: true,
    },
    bankTransferRef: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    completedAt: { type: Date },
    isTest: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

const RefundTransaction: Model<IRefundTransaction> =
  models.RefundTransaction ||
  mongoose.model<IRefundTransaction>('RefundTransaction', RefundTransactionSchema);

export default RefundTransaction;
