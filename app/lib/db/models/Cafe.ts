import mongoose, { Schema, Document } from 'mongoose';

export interface ICafeDocument extends Document {
  cafeName: string;
  ownerName: string;
  email: string;
  city: string;
  location: string;
  subscriptionPlan: 'Demo (15 Days)' | '1 Month (₹999)' | '1 Year (₹9,999)' | 'Demo (1 Day)' | 'Demo (7 Days)' | '1 Month' | '3 Months' | '6 Months' | '12 Months' | '1 Year' | 'Lifetime';
  startDate: Date;
  endDate: Date;
  slug: string;
  username: string;
  password: string;
  isActive: boolean;
  tokenVersion?: number;
  passwordChangedAt?: Date;
  contactNumber: string;
  taxRate: number;
  showTax: boolean;
  upiQrCode?: string;
  upiId?: string;
  tables?: string[];
  theme?: 'warm-beige' | 'red-black' | 'light-green-creme';
  googleReviewUrl?: string;
}

const CafeSchema = new Schema<ICafeDocument>(
  {
    cafeName: {
      type: String,
      required: [true, 'Cafe name is required'],
      trim: true,
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    subscriptionPlan: {
      type: String,
      enum: ['Demo (15 Days)', '1 Month (₹999)', '1 Year (₹9,999)', 'Demo (1 Day)', 'Demo (7 Days)', '1 Month', '3 Months', '6 Months', '12 Months', '1 Year', 'Lifetime'],
      default: 'Demo (15 Days)',
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordChangedAt: {
      type: Date,
      default: () => new Date(),
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
    },
    taxRate: {
      type: Number,
      default: 0,
    },
    showTax: {
      type: Boolean,
      default: false,
    },
    upiQrCode: {
      type: String,
      default: '',
      trim: true,
    },
    upiId: {
      type: String,
      default: '',
      trim: true,
    },
    tables: {
      type: [String],
      default: [],
    },
    theme: {
      type: String,
      enum: ['warm-beige', 'red-black', 'light-green-creme'],
      default: 'warm-beige',
    },
    googleReviewUrl: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    // Add this line to explicitly set the collection name
    collection: 'cafes',
  }
);

// Create indexes for better query performance
CafeSchema.index({ slug: 1 });
CafeSchema.index({ username: 1 });
CafeSchema.index({ city: 1 });
CafeSchema.index({ isActive: 1 });
CafeSchema.index({ email: 1 });

const Cafe = mongoose.models.Cafe || mongoose.model<ICafeDocument>('Cafe', CafeSchema);
export default Cafe;