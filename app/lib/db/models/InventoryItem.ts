import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryItemDocument extends Document {
  cafeSlug: string;
  itemName: string;
  quantity: string;
  category: 'Dairy' | 'Vegetables' | 'Groceries' | 'Beverages' | 'Packaging' | 'Other';
  price: number;
  purchaseDate: Date;
  notes?: string;
}

const InventoryItemSchema = new Schema<IInventoryItemDocument>(
  {
    cafeSlug: {
      type: String,
      required: [true, 'Cafe slug is required'],
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    quantity: {
      type: String,
      required: [true, 'Quantity is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Dairy', 'Vegetables', 'Groceries', 'Beverages', 'Packaging', 'Other'],
      default: 'Other',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    purchaseDate: {
      type: Date,
      required: true,
      default: () => new Date(),
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

InventoryItemSchema.index({ cafeSlug: 1, purchaseDate: -1 });

export default mongoose.models.InventoryItem ||
  mongoose.model<IInventoryItemDocument>('InventoryItem', InventoryItemSchema);
