import mongoose from 'mongoose';

const generalEnquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 2500 },
    status: {
      type: String,
      enum: ['New', 'In Review', 'Resolved'],
      default: 'New',
      index: true,
    },
    adminNotes: { type: String, default: '', trim: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const GeneralEnquiry = mongoose.model('GeneralEnquiry', generalEnquirySchema);
