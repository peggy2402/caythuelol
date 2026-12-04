import mongoose, { Schema, Model, models, Document } from 'mongoose';

export type ExpenseCategory =
  | 'SERVER_HOSTING'
  | 'DOMAIN_DNS'
  | 'MEDIA_STORAGE'
  | 'APP_STORE_FEES'
  | 'API_SERVICES'
  | 'MARKETING_ADS'
  | 'STAFF_SALARY'
  | 'OTHER';

export type ExpenseCycle = 'ONE_TIME' | 'MONTHLY' | 'YEARLY';

export interface IOperatingExpense extends Document {
  title: string;
  category: ExpenseCategory;
  amount: number;
  cycle: ExpenseCycle;
  expenseDate: Date;
  note?: string;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export const OperatingExpenseSchema = new Schema<IOperatingExpense>(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'SERVER_HOSTING',
        'DOMAIN_DNS',
        'MEDIA_STORAGE',
        'APP_STORE_FEES',
        'API_SERVICES',
        'MARKETING_ADS',
        'STAFF_SALARY',
        'OTHER',
      ],
      default: 'OTHER',
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    cycle: {
      type: String,
      enum: ['ONE_TIME', 'MONTHLY', 'YEARLY'],
      default: 'ONE_TIME',
    },
    expenseDate: { type: Date, required: true, default: Date.now, index: true },
    note: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

OperatingExpenseSchema.index({ expenseDate: -1, category: 1 });

const OperatingExpense: Model<IOperatingExpense> =
  models.OperatingExpense ||
  mongoose.model<IOperatingExpense>('OperatingExpense', OperatingExpenseSchema);

export default OperatingExpense;
