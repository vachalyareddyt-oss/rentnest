import { Property } from '../models/Property.js';
import { Enquiry } from '../models/Enquiry.js';
import { Booking } from '../models/Booking.js';
import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { createNotification } from '../services/notificationService.js';

export async function getOwnerDashboardStats(req, res, next) {
  try {
    const ownerId = req.user._id;
    const [
      totalProperties,
      approvedProperties,
      pendingProperties,
      rejectedProperties,
      totalEnquiries,
      pendingRequests,
      approvedRequests,
      conversations,
    ] = await Promise.all([
      Property.countDocuments({ owner: ownerId }),
      Property.countDocuments({ owner: ownerId, approvalStatus: 'approved' }),
      Property.countDocuments({ owner: ownerId, approvalStatus: 'pending' }),
      Property.countDocuments({ owner: ownerId, approvalStatus: 'rejected' }),
      Enquiry.countDocuments({ owner: ownerId }),
      Booking.countDocuments({ owner: ownerId, status: 'Pending' }),
      Booking.countDocuments({ owner: ownerId, status: 'Approved' }),
      Conversation.find({ owner: ownerId }).select('unreadOwner'),
    ]);

    const unreadMessages = conversations.reduce((sum, c) => sum + (c.unreadOwner || 0), 0);

    return res.json({
      stats: {
        totalProperties,
        approvedProperties,
        pendingProperties,
        rejectedProperties,
        totalEnquiries,
        pendingRequests,
        approvedRequests,
        unreadMessages,
      },
      verification: req.user.ownerVerification,
    });
  } catch (err) {
    next(err);
  }
}

export async function getVerificationStatus(req, res) {
  return res.json({ verification: req.user.ownerVerification });
}

export async function submitVerification(req, res, next) {
  try {
    const { idProofType, idProofNumber, address, ownershipNotes } = req.body || {};
    if (!idProofType || !idProofNumber || !address) {
      return res.status(400).json({
        message: 'ID proof type, ID proof number, and address are required.',
      });
    }

    req.user.ownerVerification = {
      status: 'pending',
      idProofType: String(idProofType).trim(),
      idProofNumber: String(idProofNumber).trim(),
      address: String(address).trim(),
      ownershipNotes: String(ownershipNotes || '').trim(),
      submittedAt: new Date(),
      adminNotes: '',
    };
    await req.user.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    admins.forEach((admin) =>
      createNotification({
        userId: admin._id,
        type: 'verification',
        title: 'Owner Verification Request',
        message: `${req.user.fullName} submitted verification details for review.`,
        link: '/admin/dashboard?tab=verifications',
      })
    );

    return res.json({
      message: 'Verification request submitted. An administrator will review it shortly.',
      user: req.user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}
