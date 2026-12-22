import mongoose from 'mongoose';

const ownerVerificationSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
    idProofType: { type: String, trim: true, default: '' },
    idProofNumber: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    ownershipNotes: { type: String, trim: true, default: '' },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    adminNotes: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    username: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['tenant', 'owner', 'admin'],
      default: 'tenant',
      index: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    preferredCity: {
      type: String,
      trim: true,
      default: '',
    },
    ownerVerification: {
      type: ownerVerificationSchema,
      default: () => ({ status: 'none' }),
    },
    isDemoUser: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    _id: this._id,
    fullName: this.fullName,
    username: this.username,
    email: this.email,
    phone: this.phone,
    role: this.role,
    mustChangePassword: this.mustChangePassword,
    isActive: this.isActive,
    avatar: this.avatar,
    bio: this.bio,
    preferredCity: this.preferredCity,
    ownerVerification: this.ownerVerification,
    isDemoUser: this.isDemoUser,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);
