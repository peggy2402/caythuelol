import mongoose, { Schema, Document } from 'mongoose';

export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
  BOOSTER = 'BOOSTER',
  CUSTOMER = 'CUSTOMER',
}

export interface IUser extends Document {
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  phoneNumber?: string;
  isEmailVerified: boolean;
  active_session_id?: string | null;
  active_device_id?: string | null;
  active_device_label?: string | null;
  active_session_updated_at?: Date | null;
  wallet_balance: number;
  pending_balance: number;
  loyalty_points?: number;
  total_points_earned?: number;
  isBanned?: boolean;
  isTestAccount?: boolean;
  banned_until?: Date | null;
  ban_reason?: string | null;
  banned_at?: Date | null;
  debt_info?: {
    is_in_debt: boolean;
    reminder_count: number;
    last_reminded_at?: Date;
    ban_deadline?: Date;
  };
  profile: {
    avatar?: string;
    discord_id?: string;
    discord_link_code?: string;
    discord_link_expires_at?: Date;
    push_tokens?: Array<{
      token: string;
      platform: 'ios' | 'android' | 'web';
      deviceName?: string;
      updatedAt: Date;
    }>;
    discord_oauth?: {
      discord_user_id: string;
      username: string;
      global_name?: string;
      avatar?: string;
      access_token_enc?: string;
      refresh_token_enc?: string;
      expires_at?: Date;
      connected_at?: Date;
      scopes?: string[];
    };
    facebook_url?: string;
    bank_info?: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
    };
  };
  avatar?: string;
  booster_info?: {
    bio?: string;
    ingame_name?: string;
    main_games?: string[];
    services?: string[];
    rating?: number;
    completed_orders?: number;
    service_settings?: any;
    isReady?: boolean;
    currentRank?: string;
    highestRank?: string;
    performanceScore?: number;
    tier?: string;
    tierName?: string;
  };
  staff_permissions?: string[];
  vip_info?: {
    is_vip: boolean;
    package_type?: string;
    discount_percent?: number;
    start_date?: Date;
    end_date?: Date;
    note?: string;
  };
  listEventJoined?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    username: { 
      type: String, 
      required: true, 
      unique: true,
      trim: true, // Tự động xóa khoảng trắng đầu/cuối
      // Chỉ cho phép chữ, số, gạch dưới, gạch ngang, chấm. Không cho phép khoảng trắng.
      match: [/^[a-zA-Z0-9_\-\.]+$/, 'Username không được chứa khoảng trắng hoặc ký tự đặc biệt']
    },
    email: { type: String, required: true, unique: true },
    password_hash: { type: String, required: true },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.CUSTOMER,
    },
    phoneNumber: { type: String },
    isEmailVerified: { type: Boolean, default: false },
    active_session_id: { type: String, default: null, index: true },
    active_device_id: { type: String, default: null },
    active_device_label: { type: String, default: null },
    active_session_updated_at: { type: Date, default: null },
    platform: {
      type: String,
      enum: ['EMAIL', 'GOOGLE', 'FACEBOOK'],
      default: 'EMAIL',
    },
    wallet_balance: { type: Number, default: 0 },
    pending_balance: { type: Number, default: 0 },
    loyalty_points: { type: Number, default: 0 },
    total_points_earned: { type: Number, default: 0 },
    isBanned: { type: Boolean, default: false },
    isTestAccount: { type: Boolean, default: false, index: true },
    banned_until: { type: Date, default: null },
    ban_reason: { type: String, default: null },
    banned_at: { type: Date, default: null },
    staff_permissions: {
      type: [String],
      default: ['users', 'disputes', 'deposits', 'cron', 'settings', 'blogs'],
    },
    debt_info: {
      is_in_debt: { type: Boolean, default: false },
      reminder_count: { type: Number, default: 0 },
      last_reminded_at: { type: Date },
      ban_deadline: { type: Date }
    },
    profile: {
      avatar: { type: String, default: '/default-avatar.png' },
      discord_id: { type: String },
      discord_link_code: { type: String },
      telegram_chat_id: { type: String, index: true },
      telegram_link_otp: { type: String },
      telegram_link_otp_expires: { type: Date },
      telegram_pending_chat_id: { type: String },
      discord_link_expires_at: { type: Date },
      push_tokens: [
        {
          token: { type: String, required: true },
          platform: { type: String, enum: ['ios', 'android', 'web'], default: 'android' },
          deviceName: { type: String },
          updatedAt: { type: Date, default: Date.now },
        },
      ],
      discord_oauth: {
        discord_user_id: { type: String },
        username: { type: String },
        global_name: { type: String },
        avatar: { type: String },
        access_token_enc: { type: String },
        refresh_token_enc: { type: String },
        expires_at: { type: Date },
        connected_at: { type: Date },
        scopes: [{ type: String }],
      },
      facebook_url: { type: String },
      bank_info: {
        bankName: { type: String },
        accountNumber: { type: String },
        accountHolder: { type: String },
      }
    },
    booster_info: { type: Schema.Types.Mixed },
    vip_info: {
      is_vip: { type: Boolean, default: false },
      package_type: { type: String },
      discount_percent: { type: Number, default: 0 },
      start_date: { type: Date },
      end_date: { type: Date },
      note: { type: String },
    },
    bookmarks: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    listEventJoined: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);