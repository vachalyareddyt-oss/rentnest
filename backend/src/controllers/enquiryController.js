import { Enquiry } from '../models/Enquiry.js';
import { Property } from '../models/Property.js';
import { createNotification } from '../services/notificationService.js';

export async function createEnquiry(req, res, next) {
  try {
    const { propertyId, tenantName, email, phone, subject, message, preferredMoveInDate } =
      req.body || {};

    if (!propertyId || !subject || !message) {
      return res
        .status(400)
        .json({ message: 'Property, subject, and message are required.' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    const enquiry = await Enquiry.create({
      property: property._id,
      tenant: req.user._id,
      owner: property.owner,
      tenantName: (tenantName || req.user.fullName).trim(),
      email: (email || req.user.email).trim().toLowerCase(),
      phone: (phone || req.user.phone).trim(),
      subject: subject.trim(),
      message: message.trim(),
      preferredMoveInDate: preferredMoveInDate ? new Date(preferredMoveInDate) : undefined,
      status: 'Pending',
    });

    await createNotification({
      userId: property.owner,
      type: 'enquiry',
      title: 'New Property Enquiry',
      message: `${enquiry.tenantName} enquired about "${property.title}".`,
      link: '/dashboard/owner?tab=enquiries',
    });

    return res.status(201).json({
      message: 'Enquiry sent to the property owner successfully.',
      enquiry,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTenantEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ tenant: req.user._id })
      .sort({ createdAt: -1 })
      .populate('property', 'title propertyCode city locality images rentAmount salePrice listingType')
      .populate('owner', 'fullName email phone');
    return res.json({ enquiries });
  } catch (err) {
    next(err);
  }
}

export async function getOwnerEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .populate('property', 'title propertyCode city locality images')
      .populate('tenant', 'fullName email phone');
    return res.json({ enquiries });
  } catch (err) {
    next(err);
  }
}

export async function updateEnquiryStatus(req, res, next) {
  try {
    const enquiry = await Enquiry.findById(req.params.id).populate('property', 'title');
    if (!enquiry) return res.status(404).json({ message: 'Enquiry not found.' });

    const isOwner = enquiry.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to respond to this enquiry.' });
    }

    const { status, ownerReply } = req.body || {};
    const validStatuses = ['Pending', 'Responded', 'Accepted', 'Rejected'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid enquiry status.' });
    }

    if (status) enquiry.status = status;
    if (ownerReply !== undefined) {
      enquiry.ownerReply = String(ownerReply).trim();
      enquiry.repliedAt = new Date();
    }
    await enquiry.save();

    await createNotification({
      userId: enquiry.tenant,
      type: 'enquiry',
      title: `Enquiry ${enquiry.status}`,
      message: `Owner updated your enquiry for "${enquiry.property?.title || 'property'}".`,
      link: '/dashboard/tenant?tab=enquiries',
    });

    return res.json({ message: 'Enquiry updated successfully.', enquiry });
  } catch (err) {
    next(err);
  }
}
