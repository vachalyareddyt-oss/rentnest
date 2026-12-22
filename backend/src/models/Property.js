import mongoose from 'mongoose';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    caption: { type: String, default: '' },
  },
  { _id: false }
);

const model3DSchema = new mongoose.Schema(
  {
    available: { type: Boolean, default: false },
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    format: { type: String, enum: ['glb', 'gltf', ''], default: '' },
    label: { type: String, default: '' },
    sizeBytes: { type: Number, default: 0 },
    isArchitecturalPreview: { type: Boolean, default: false },
  },
  { _id: false }
);

export const ADVANTAGE_TYPES = [
  'School',
  'Park',
  'Office / IT Park',
  'Hospital',
  'Metro / Transit',
  'Supermarket',
  'College',
];

const nearbyAdvantageSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ADVANTAGE_TYPES,
      required: true,
    },
    name: { type: String, required: true, trim: true },
    distance: { type: String, required: true, trim: true },
  },
  { _id: false }
);

export const PROPERTY_CATEGORIES = [
  'Residential',
  'Commercial',
  'Land & Plots',
  'Apartment',
  'Independent House',
  'Villa',
  'Studio Apartment',
  'PG Accommodation',
];

export const BHK_OPTIONS = ['Studio', '1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'N/A'];
export const FURNISHING_OPTIONS = ['Unfurnished', 'Semi-Furnished', 'Furnished'];
export const AVAILABILITY_OPTIONS = ['Available', 'Rented', 'Sold', 'Unavailable'];

const propertySchema = new mongoose.Schema(
  {
    propertyCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
      maxlength: 3000,
    },
    category: {
      type: String,
      enum: PROPERTY_CATEGORIES,
      required: true,
      index: true,
    },
    listingType: {
      type: String,
      enum: ['rent', 'sale'],
      required: true,
      index: true,
    },
    bhk: {
      type: String,
      enum: BHK_OPTIONS,
      default: '2 BHK',
      index: true,
    },
    furnishing: {
      type: String,
      enum: FURNISHING_OPTIONS,
      default: 'Semi-Furnished',
      index: true,
    },
    carpetArea: {
      type: Number,
      required: true,
      min: 50,
    },
    areaUnit: {
      type: String,
      enum: ['sq.ft', 'sq.yd', 'sq.m'],
      default: 'sq.ft',
    },
    rentAmount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    salePrice: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: 0,
    },
    maintenanceCharges: {
      type: Number,
      default: 0,
      min: 0,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    locality: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      trim: true,
      default: '',
    },
    amenities: {
      type: [String],
      default: [],
    },
    nearbyAdvantages: {
      type: [nearbyAdvantageSchema],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    model3D: {
      type: model3DSchema,
      default: () => ({ available: false }),
    },
    availability: {
      type: String,
      enum: AVAILABILITY_OPTIONS,
      default: 'Available',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    adminNotes: {
      type: String,
      default: '',
      trim: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    isPopular: { type: Boolean, default: false, index: true },
    isBudgetFriendly: { type: Boolean, default: false, index: true },
    isFamilyFriendly: { type: Boolean, default: false, index: true },
    isStudentFriendly: { type: Boolean, default: false, index: true },
    isPremium: { type: Boolean, default: false, index: true },
    isDemoData: { type: Boolean, default: false, index: true },
    contactName: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    contactEmail: { type: String, trim: true, default: '' },
    viewsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

propertySchema.index({
  title: 'text',
  description: 'text',
  city: 'text',
  locality: 'text',
  address: 'text',
  category: 'text',
});

propertySchema.index({ approvalStatus: 1, availability: 1, listingType: 1, city: 1 });

export const Property = mongoose.model('Property', propertySchema);
