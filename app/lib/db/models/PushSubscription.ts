import mongoose, { Schema, Document } from 'mongoose';

export interface IPushSubscriptionDocument extends Document {
  cafeSlug: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  lastVisitAt: Date;
  lastNotifiedAt?: Date;
}

const PushSubscriptionSchema = new Schema<IPushSubscriptionDocument>(
  {
    cafeSlug: { type: String, required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    lastVisitAt: { type: Date, default: () => new Date(), index: true },
    lastNotifiedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.models.PushSubscription ||
  mongoose.model<IPushSubscriptionDocument>('PushSubscription', PushSubscriptionSchema);
