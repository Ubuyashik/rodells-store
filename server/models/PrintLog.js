import mongoose from 'mongoose';

const printLogSchema = new mongoose.Schema(
  {
    dateKey: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('PrintLog', printLogSchema);
