import mongoose from 'mongoose';
import path from 'path';
import {
  Property,
  PROPERTY_CATEGORIES,
  BHK_OPTIONS,
  FURNISHING_OPTIONS,
  AVAILABILITY_OPTIONS,
} from '../models/Property.js';
import { createNotification } from '../services/notificationService.js';
import { User } from '../models/User.js';

function parseArrayField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPublicPropertyFilter(query) {
  const filter = { approvalStatus: 'approved' };

  const {
    keyword,
    q,
    city,
    locality,
    category,
    listingType,
    bhk,
    furnishing,
    minPrice,
    maxPrice,
    availability,
    featured,
    popular,
    budget,
    family,
    student,
    premium,
    has3d,
    commercial,
  } = query;

  const searchTerm = (keyword || q || '').trim();
  if (searchTerm) {
    const rx = new RegExp(escapeRegex(searchTerm), 'i');
    filter.$or = [
      { title: rx },
      { description: rx },
      { city: rx },
      { locality: rx },
      { state: rx },
      { address: rx },
      { category: rx },
      { propertyCode: rx },
    ];
  }

  if (city && city !== 'All') {
    filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, 'i');
  }
  if (locality && locality !== 'All') {
    filter.locality = new RegExp(escapeRegex(locality.trim()), 'i');
  }
  if (category && category !== 'All') {
    filter.category = category;
  }
  if (listingType && ['rent', 'sale'].includes(listingType.toLowerCase())) {
    filter.listingType = listingType.toLowerCase();
  }
  if (bhk && bhk !== 'All') {
    filter.bhk = bhk;
  }
  if (furnishing && furnishing !== 'All') {
    filter.furnishing = furnishing;
  }
  if (availability && availability !== 'All') {
    filter.availability = availability;
  }
  if (featured === 'true') filter.isFeatured = true;
  if (popular === 'true') filter.isPopular = true;
  if (budget === 'true') filter.isBudgetFriendly = true;
  if (family === 'true') filter.isFamilyFriendly = true;
  if (student === 'true') filter.isStudentFriendly = true;
  if (premium === 'true') filter.isPremium = true;
  if (has3d === 'true') filter['model3D.available'] = true;
  if (commercial === 'true') {
    filter.category = { $in: ['Commercial', 'Land & Plots'] };
  }

  const min = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
  const max = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
  if ((min !== null && !Number.isNaN(min)) || (max !== null && !Number.isNaN(max))) {
    const priceCond = {};
    if (min !== null && !Number.isNaN(min)) priceCond.$gte = min;
    if (max !== null && !Number.isNaN(max)) priceCond.$lte = max;

    if (filter.listingType === 'rent') {
      filter.rentAmount = priceCond;
    } else if (filter.listingType === 'sale') {
      filter.salePrice = priceCond;
    } else {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { listingType: 'rent', rentAmount: priceCond },
          { listingType: 'sale', salePrice: priceCond },
        ],
      });
    }
  }

  return filter;
}

export async function getProperties(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = buildPublicPropertyFilter(req.query);
    const sortParam = req.query.sort || 'newest';

    let properties;
    let total;

    if (sortParam === 'price_asc' || sortParam === 'price_desc') {
      const dir = sortParam === 'price_asc' ? 1 : -1;
      const [agg] = await Property.aggregate([
        { $match: filter },
        {
          $addFields: {
            effectivePrice: {
              $cond: [{ $eq: ['$listingType', 'sale'] }, '$salePrice', '$rentAmount'],
            },
          },
        },
        {
          $facet: {
            data: [
              { $sort: { effectivePrice: dir, createdAt: -1 } },
              { $skip: skip },
              { $limit: limit },
            ],
            count: [{ $count: 'total' }],
          },
        },
      ]);
      total = agg?.count?.[0]?.total || 0;
      const ids = (agg?.data || []).map((p) => p._id);
      const docs = await Property.find({ _id: { $in: ids } }).populate(
        'owner',
        'fullName email phone ownerVerification.status avatar isDemoUser'
      );
      const map = new Map(docs.map((d) => [d._id.toString(), d]));
      properties = ids.map((id) => map.get(id.toString())).filter(Boolean);
    } else {
      [properties, total] = await Promise.all([
        Property.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('owner', 'fullName email phone ownerVerification.status avatar isDemoUser'),
        Property.countDocuments(filter),
      ]);
    }

    return res.json({
      properties,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getSuggestions(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    const filter = { approvalStatus: 'approved' };
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ city: rx }, { locality: rx }, { title: rx }, { category: rx }];
    }

    const docs = await Property.find(filter)
      .select('city locality title category listingType')
      .limit(20)
      .lean();

    const cities = [...new Set(docs.map((d) => d.city))];
    const localities = [...new Set(docs.map((d) => `${d.locality}, ${d.city}`))];
    const titles = docs.slice(0, 6).map((d) => ({ id: d._id, title: d.title, city: d.city }));

    return res.json({ cities: cities.slice(0, 8), localities: localities.slice(0, 8), titles });
  } catch (err) {
    next(err);
  }
}

export async function getMetaStats(_req, res, next) {
  try {
    const approvedFilter = { approvalStatus: 'approved' };
    const [totalProperties, totalCities, rentCount, saleCount, model3DCount, categoryCounts, cityList] =
      await Promise.all([
        Property.countDocuments(approvedFilter),
        Property.distinct('city', approvedFilter),
        Property.countDocuments({ ...approvedFilter, listingType: 'rent' }),
        Property.countDocuments({ ...approvedFilter, listingType: 'sale' }),
        Property.countDocuments({ ...approvedFilter, 'model3D.available': true }),
        Property.aggregate([
          { $match: approvedFilter },
          { $group: { _id: '$category', count: { $sum: 1 } } },
        ]),
        Property.distinct('city', approvedFilter),
      ]);

    const categoryMap = {};
    categoryCounts.forEach((c) => {
      categoryMap[c._id] = c.count;
    });

    return res.json({
      totalProperties,
      totalCities: totalCities.length,
      rentCount,
      saleCount,
      model3DCount,
      categoryCounts: categoryMap,
      cities: cityList.sort(),
      categories: PROPERTY_CATEGORIES,
      bhkOptions: BHK_OPTIONS,
      furnishingOptions: FURNISHING_OPTIONS,
      availabilityOptions: AVAILABILITY_OPTIONS,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPropertyById(req, res, next) {
  try {
    const { id } = req.params;
    let property = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      property = await Property.findById(id).populate(
        'owner',
        'fullName email phone ownerVerification.status avatar bio isDemoUser createdAt'
      );
    } else {
      property = await Property.findOne({ propertyCode: id.toUpperCase() }).populate(
        'owner',
        'fullName email phone ownerVerification.status avatar bio isDemoUser createdAt'
      );
    }

    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = req.user && property.owner._id.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    if (property.approvalStatus !== 'approved' && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'This property listing is not publicly available.' });
    }

    // Increment views asynchronously for non-owner public views
    if (!isOwner && !isAdmin) {
      Property.updateOne({ _id: property._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
    }

    return res.json({ property });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerProperties(req, res, next) {
  try {
    const properties = await Property.find({ owner: req.user._id }).sort({ createdAt: -1 });
    return res.json({ properties });
  } catch (err) {
    next(err);
  }
}

async function generatePropertyCode() {
  const count = await Property.countDocuments();
  let code = `RN-${1001 + count}`;
  let exists = await Property.exists({ propertyCode: code });
  let offset = 1;
  while (exists) {
    code = `RN-${1001 + count + offset}`;
    exists = await Property.exists({ propertyCode: code });
    offset += 1;
  }
  return code;
}

export async function createProperty(req, res, next) {
  try {
    if (req.user.role === 'owner' && req.user.ownerVerification?.status !== 'approved') {
      return res.status(403).json({
        message:
          'Your owner profile must be verified and approved by an administrator before publishing property listings.',
      });
    }

    const body = req.body || {};
    const uploadedImages = (req.files?.images || []).map((f) => ({
      url: `/uploads/images/${f.filename}`,
      publicId: f.filename,
      caption: body.title || 'Property image',
    }));

    const defaultModelForCategory = (cat) => {
      if (cat === 'Land & Plots') return { file: 'land_plot.glb', label: 'Plot & Road Layout 360° 3D View' };
      if (cat === 'Commercial') return { file: 'commercial_space.glb', label: 'Commercial Space 360° 3D View' };
      if (cat === 'Villa') return { file: 'luxury_villa.glb', label: 'Contemporary Villa 360° 3D View' };
      if (cat === 'Independent House') return { file: 'family_house.glb', label: 'Independent Family House 360° 3D View' };
      if (cat === 'Studio Apartment' || cat === 'PG Accommodation') {
        return { file: 'studio_flat.glb', label: 'Furnished Studio Interior 360° 3D View' };
      }
      if (cat === 'Apartment') return { file: 'modern_apartment.glb', label: 'Gated Apartment Tower 360° 3D View' };
      return { file: 'budget_home.glb', label: 'Residential Building 360° 3D View' };
    };

    const uploadedModel = req.files?.model3D?.[0];
    let model3D = { available: false };
    if (uploadedModel) {
      model3D = {
        available: true,
        url: `/uploads/models/${uploadedModel.filename}`,
        publicId: uploadedModel.filename,
        format: path.extname(uploadedModel.originalname).slice(1).toLowerCase() === 'gltf' ? 'gltf' : 'glb',
        label: body.modelLabel || 'Interactive 3D Tour',
        sizeBytes: uploadedModel.size,
        isArchitecturalPreview: false,
      };
    } else if (body.useCategory3DPreview !== 'false') {
      const def = defaultModelForCategory(body.category);
      model3D = {
        available: true,
        url: `/models/${def.file}`,
        publicId: def.file,
        format: 'glb',
        label: def.label,
        sizeBytes: 0,
        isArchitecturalPreview: true,
      };
    }

    let nearbyAdvantages = [];
    if (body.nearbyAdvantages) {
      try {
        const parsed = typeof body.nearbyAdvantages === 'string'
          ? JSON.parse(body.nearbyAdvantages)
          : body.nearbyAdvantages;
        if (Array.isArray(parsed)) {
          nearbyAdvantages = parsed
            .filter((item) => item && item.type && item.name && item.distance)
            .map((item) => ({
              type: String(item.type).trim(),
              name: String(item.name).trim(),
              distance: String(item.distance).trim(),
            }));
        }
      } catch {
        nearbyAdvantages = [];
      }
    }

    const extraImages = parseArrayField(body.imageUrls).map((url) => ({
      url,
      publicId: '',
      caption: body.title || 'Property image',
    }));

    const images = [...uploadedImages, ...extraImages];
    if (images.length === 0) {
      images.push({
        url: '/images/apartment-ext-1.jpg',
        publicId: '',
        caption: body.title || 'Property placeholder',
      });
    }

    const listingType = body.listingType === 'sale' ? 'sale' : 'rent';
    const propertyCode = await generatePropertyCode();

    const property = await Property.create({
      propertyCode,
      owner: req.user._id,
      title: String(body.title || '').trim(),
      description: String(body.description || '').trim(),
      category: body.category,
      listingType,
      bhk: body.bhk || '2 BHK',
      furnishing: body.furnishing || 'Semi-Furnished',
      carpetArea: Number(body.carpetArea) || 500,
      areaUnit: body.areaUnit || 'sq.ft',
      rentAmount: listingType === 'rent' ? Number(body.rentAmount) || 0 : 0,
      salePrice: listingType === 'sale' ? Number(body.salePrice) || 0 : 0,
      securityDeposit: Number(body.securityDeposit) || 0,
      maintenanceCharges: Number(body.maintenanceCharges) || 0,
      address: String(body.address || '').trim(),
      locality: String(body.locality || '').trim(),
      city: String(body.city || '').trim(),
      state: String(body.state || '').trim(),
      pincode: String(body.pincode || '').trim(),
      amenities: parseArrayField(body.amenities),
      nearbyAdvantages,
      images,
      model3D,
      availability: body.availability || 'Available',
      approvalStatus: req.user.role === 'admin' ? 'approved' : 'pending',
      isBudgetFriendly:
        listingType === 'rent' && Number(body.rentAmount) > 0 && Number(body.rentAmount) <= 15000,
      isFamilyFriendly: ['2 BHK', '3 BHK', '4+ BHK'].includes(body.bhk),
      isStudentFriendly:
        ['Studio Apartment', 'PG Accommodation'].includes(body.category) || body.bhk === 'Studio',
      isDemoData: false,
      contactName: body.contactName || req.user.fullName,
      contactPhone: body.contactPhone || req.user.phone,
      contactEmail: body.contactEmail || req.user.email,
    });

    // Notify admins of new pending property
    if (property.approvalStatus === 'pending') {
      const admins = await User.find({ role: 'admin' }).select('_id');
      admins.forEach((admin) =>
        createNotification({
          userId: admin._id,
          type: 'property',
          title: 'New Property Pending Review',
          message: `"${property.title}" (${property.city}) was submitted by ${req.user.fullName}.`,
          link: '/admin/dashboard?tab=properties',
        })
      );
    }

    return res.status(201).json({
      message:
        property.approvalStatus === 'approved'
          ? 'Property published successfully.'
          : 'Property submitted successfully and is pending administrator approval.',
      property,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProperty(req, res, next) {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const isOwner = property.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only edit your own property listings.' });
    }

    const body = req.body || {};
    const fields = [
      'title',
      'description',
      'category',
      'listingType',
      'bhk',
      'furnishing',
      'areaUnit',
      'address',
      'locality',
      'city',
      'state',
      'pincode',
      'availability',
      'contactName',
      'contactPhone',
      'contactEmail',
    ];
    fields.forEach((f) => {
      if (body[f] !== undefined) property[f] = String(body[f]).trim();
    });

    const numericFields = [
      'carpetArea',
      'rentAmount',
      'salePrice',
      'securityDeposit',
      'maintenanceCharges',
    ];
    numericFields.forEach((f) => {
      if (body[f] !== undefined && body[f] !== '') property[f] = Number(body[f]);
    });

    if (body.amenities !== undefined) {
      property.amenities = parseArrayField(body.amenities);
    }

    if (body.nearbyAdvantages !== undefined) {
      try {
        const parsed = typeof body.nearbyAdvantages === 'string'
          ? JSON.parse(body.nearbyAdvantages)
          : body.nearbyAdvantages;
        if (Array.isArray(parsed)) {
          property.nearbyAdvantages = parsed
            .filter((item) => item && item.type && item.name && item.distance)
            .map((item) => ({
              type: String(item.type).trim(),
              name: String(item.name).trim(),
              distance: String(item.distance).trim(),
            }));
        }
      } catch {
        // ignore invalid json
      }
    }

    const uploadedImages = (req.files?.images || []).map((f) => ({
      url: `/uploads/images/${f.filename}`,
      publicId: f.filename,
      caption: property.title,
    }));
    if (uploadedImages.length > 0) {
      const keepExisting = body.replaceImages === 'true' ? [] : property.images;
      property.images = [...keepExisting, ...uploadedImages].slice(0, 8);
    }

    const uploadedModel = req.files?.model3D?.[0];
    if (uploadedModel) {
      property.model3D = {
        available: true,
        url: `/uploads/models/${uploadedModel.filename}`,
        publicId: uploadedModel.filename,
        format: path.extname(uploadedModel.originalname).slice(1).toLowerCase() === 'gltf' ? 'gltf' : 'glb',
        label: body.modelLabel || 'Interactive 3D Tour',
        sizeBytes: uploadedModel.size,
      };
    }

    if (body.removeModel3D === 'true') {
      property.model3D = { available: false, url: '', publicId: '', format: '', label: '', sizeBytes: 0 };
    }

    property.isBudgetFriendly =
      property.listingType === 'rent' && property.rentAmount > 0 && property.rentAmount <= 15000;

    await property.save();

    return res.json({
      message: 'Property updated successfully.',
      property,
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePropertyAvailability(req, res, next) {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found.' });

    const isOwner = property.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update this listing.' });
    }

    const { availability } = req.body || {};
    if (!AVAILABILITY_OPTIONS.includes(availability)) {
      return res.status(400).json({ message: 'Invalid availability status.' });
    }

    property.availability = availability;
    await property.save();
    return res.json({ message: `Availability updated to ${availability}.`, property });
  } catch (err) {
    next(err);
  }
}

export async function deleteProperty(req, res, next) {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found.' });

    const isOwner = property.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only delete your own property listings.' });
    }

    await property.deleteOne();
    return res.json({ message: 'Property deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
