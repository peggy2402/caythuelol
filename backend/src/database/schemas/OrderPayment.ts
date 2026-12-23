import mongoose, { Schema, Model, models, Document } from 'mongoose';

export enum OrderPaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  EXPIRED = 'EXPIRED',
  OVERPAID = 'OVERPAID',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentGatewayType {
  SEPAY_CORPORATE = 'SEPAY_CORPORATE',
  VNPAY = 'VNPAY',
  MANUAL_BANK = 'MANUAL_BANK',
}

export interface IOrderPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  paymentReference: string;
  expectedAmount: number;
  paidAmount: number;
  gateway: PaymentGatewayType;
  gatewayTransactionId?: string;
  status: OrderPaymentStatus;
  expiresAt: Date;
  paidAt?: Date;
  metadata: Record<string, any>;
  isTest?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrderPaymentSchema = new Schema<IOrderPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    paymentReference: { type: String, required: true, unique: true, trim: true },
    expectedAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    gateway: {
      type: String,
      enum: Object.values(PaymentGatewayType),
      default: PaymentGatewayType.SEPAY_CORPORATE,
    },
    gatewayTransactionId: { type: String, sparse: true },
    status: {
      type: String,
      enum: Object.values(OrderPaymentStatus),
      default: OrderPaymentStatus.PENDING,
      index: true,
    },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date },
    metadata: { type: Object, default: {} },
    isTest: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

OrderPaymentSchema.index({ gatewayTransactionId: 1 }, { unique: true, sparse: true });
OrderPaymentSchema.index({ orderId: 1, status: 1 });

const OrderPayment: Model<IOrderPayment> =
  models.OrderPayment || mongoose.model<IOrderPayment>('OrderPayment', OrderPaymentSchema);

export default OrderPayment;
