import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, default: 'Beverages' },
    volumeValue: { type: Number, required: true, min: 0.001 },
    volumeUnit: { type: String, required: true, trim: true, default: 'mL' },
    price: { type: Number, required: true, min: 0 },
    expiryDate: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: '' },
    barcode: { type: String, required: true, unique: true, trim: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

itemSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

export default mongoose.model('Item', itemSchema);
