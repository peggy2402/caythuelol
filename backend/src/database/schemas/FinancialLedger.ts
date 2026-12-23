import mongoose, { Schema, Model, models, Document } from 'mongoose';

export enum LedgerEntryType {
  ORDER_REVENUE = 'ORDER_REVENUE',
  CONTRACTOR_ACCRUAL = 'CONTRACTOR_ACCRUAL',
  PAYOUT_DISBURSEMENT = 'PAYOUT_DISBURSEMENT',
  PIT_WITHHELD = 'PIT_WITHHELD',
  REFUND_OUT = 'REFUND_OUT',
  LEDGER_ADJUSTMENT = 'LEDGER_ADJUSTMENT',
}

export enum LedgerDirection {
  CREDIT = 'CREDIT',
  DEBIT = 'DEBIT',
}

export interface IFinancialLedger extends Document {
  entryCode: string;
  entryType: LedgerEntryType;
  direction: LedgerDirection;
  amount: number;
  orderId?: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  referenceId?: string;
  description: string;
  createdBy: string;
  metadata: Record<string, any>;
  isTest?: boolean;
  createdAt: Date;
}

const FinancialLedgerSchema = new Schema<IFinancialLedger>(
  {
    entryCode: { type: String, required: true, unique: true, trim: true },
    entryType: {
      type: String,
      enum: Object.values(LedgerEntryType),
      required: true,
      index: true,
    },
    direction: {
      type: String,
      enum: Object.values(LedgerDirection),
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    referenceId: { type: String, index: true },
    description: { type: String, required: true },
    createdBy: { type: String, required: true },
    metadata: { type: Object, default: {} },
    isTest: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

FinancialLedgerSchema.index({ entryType: 1, createdAt: -1 });

const FinancialLedger: Model<IFinancialLedger> =
  models.FinancialLedger ||
  mongoose.model<IFinancialLedger>('FinancialLedger', FinancialLedgerSchema);

export default FinancialLedger;
