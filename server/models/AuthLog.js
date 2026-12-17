import mongoose from 'mongoose';

const authLogSchema = new mongoose.Schema(
  {
    username: { type: String, required: true },
    role: { type: String, default: 'guest' },
    action: { type: String, required: true },
    detail: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

authLogSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

export default mongoose.model('AuthLog', authLogSchema);
