import { Wishlist } from '../models/Wishlist.js';
import { Property } from '../models/Property.js';

export async function getWishlist(req, res, next) {
  try {
    const items = await Wishlist.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'property',
        populate: { path: 'owner', select: 'fullName ownerVerification.status' },
      });

    const valid = items.filter((item) => item.property);
    return res.json({
      items: valid,
      propertyIds: valid.map((item) => item.property._id.toString()),
    });
  } catch (err) {
    next(err);
  }
}

export async function addToWishlist(req, res, next) {
  try {
    const { propertyId } = req.params;
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const existing = await Wishlist.findOne({ user: req.user._id, property: propertyId });
    if (existing) {
      return res.json({ message: 'Property is already in your wishlist.', item: existing });
    }

    const item = await Wishlist.create({ user: req.user._id, property: propertyId });
    return res.status(201).json({ message: 'Added to wishlist.', item });
  } catch (err) {
    next(err);
  }
}

export async function removeFromWishlist(req, res, next) {
  try {
    const { propertyId } = req.params;
    await Wishlist.deleteOne({ user: req.user._id, property: propertyId });
    return res.json({ message: 'Removed from wishlist.' });
  } catch (err) {
    next(err);
  }
}
