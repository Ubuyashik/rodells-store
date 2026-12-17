import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'store' },
    storeName: { type: String, default: "Rodell's Store" },
    storeSubtitle: { type: String, default: 'Retail Pricing & Barcode System' },
    currency: { type: String, default: '$' },
    warningDays: { type: Number, default: 14 },
    kioskPinEnabled: { type: Boolean, default: false },
    kioskPin: { type: String, default: '1234' },
  },
  { timestamps: true }
);

settingSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

export default mongoose.model('Setting', settingSchema);
