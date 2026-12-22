import { Booking } from '../models/Booking.js';
import { Property } from '../models/Property.js';
import { createNotification } from '../services/notificationService.js';

export async function createBooking(req, res, next) {
  try {
    const {
      propertyId,
      tenantName,
      tenantEmail,
      contactNumber,
      preferredVisitDate,
      preferredMoveInDate,
      message,
    } = req.body || {};

    if (!propertyId || !preferredVisitDate) {
      return res
        .status(400)
        .json({ message: 'Property and preferred visit date are required.' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const booking = await Booking.create({
      property: property._id,
      tenant: req.user._id,
      owner: property.owner,
      tenantName: (tenantName || req.user.fullName).trim(),
      tenantEmail: (tenantEmail || req.user.email).trim().toLowerCase(),
      contactNumber: (contactNumber || req.user.phone).trim(),
      preferredVisitDate: new Date(preferredVisitDate),
      preferredMoveInDate: preferredMoveInDate ? new Date(preferredMoveInDate) : undefined,
      message: (message || '').trim(),
      status: 'Pending',
    });

    await createNotification({
      userId: property.owner,
      type: 'booking',
      title: 'New Property Visit Request',
      message: `${booking.tenantName} requested a visit to "${property.title}".`,
      link: '/dashboard/owner?tab=bookings',
    });

    return res.status(201).json({
      message: 'Property visit request submitted successfully.',
      booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTenantBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ tenant: req.user._id })
      .sort({ createdAt: -1 })
      .populate('property', 'title propertyCode city locality images rentAmount salePrice listingType availability')
      .populate('owner', 'fullName email phone');
    return res.json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .populate('property', 'title propertyCode city locality images')
      .populate('tenant', 'fullName email phone');
    return res.json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate('property', 'title');
    if (!booking) return res.status(404).json({ message: 'Booking request not found.' });

    const isOwner = booking.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to manage this booking.' });
    }

    const { status, ownerNotes } = req.body || {};
    const validStatuses = ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status.' });
    }

    booking.status = status;
    if (ownerNotes !== undefined) booking.ownerNotes = String(ownerNotes).trim();
    await booking.save();

    await createNotification({
      userId: booking.tenant,
      type: 'booking',
      title: `Visit Request ${status}`,
      message: `Your visit request for "${booking.property?.title || 'property'}" is now ${status}.`,
      link: '/dashboard/tenant?tab=bookings',
    });

    return res.json({ message: `Booking marked as ${status}.`, booking });
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate('property', 'title');
    if (!booking) return res.status(404).json({ message: 'Booking request not found.' });

    if (booking.tenant.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this booking.' });
    }

    if (!['Pending', 'Approved'].includes(booking.status)) {
      return res.status(400).json({
        message: `Bookings with status "${booking.status}" cannot be cancelled.`,
      });
    }

    booking.status = 'Cancelled';
    booking.cancelledBy = req.user._id;
    await booking.save();

    await createNotification({
      userId: booking.owner,
      type: 'booking',
      title: 'Visit Request Cancelled',
      message: `${booking.tenantName} cancelled the visit request for "${booking.property?.title || 'property'}".`,
      link: '/dashboard/owner?tab=bookings',
    });

    return res.json({ message: 'Booking request cancelled.', booking });
  } catch (err) {
    next(err);
  }
}
