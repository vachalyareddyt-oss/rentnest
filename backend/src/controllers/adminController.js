import { User } from '../models/User.js';
import { Property } from '../models/Property.js';
import { Booking } from '../models/Booking.js';
import { Enquiry } from '../models/Enquiry.js';
import { GeneralEnquiry } from '../models/GeneralEnquiry.js';
import { Wishlist } from '../models/Wishlist.js';
import { createNotification } from '../services/notificationService.js';

export async function getAdminStats(_req, res, next) {
  try {
    const [
      totalUsers,
      totalTenants,
      totalOwners,
      totalProperties,
      approvedProperties,
      pendingProperties,
      rejectedProperties,
      totalBookings,
      pendingVerifications,
      newGeneralEnquiries,
      recentUsers,
      recentProperties,
      recentBookings,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'tenant' }),
      User.countDocuments({ role: 'owner' }),
      Property.countDocuments(),
      Property.countDocuments({ approvalStatus: 'approved' }),
      Property.countDocuments({ approvalStatus: 'pending' }),
      Property.countDocuments({ approvalStatus: 'rejected' }),
      Booking.countDocuments(),
      User.countDocuments({ role: 'owner', 'ownerVerification.status': 'pending' }),
      GeneralEnquiry.countDocuments({ status: 'New' }),
      User.find().sort({ createdAt: -1 }).limit(5).select('fullName email role createdAt'),
      Property.find().sort({ createdAt: -1 }).limit(5).select('title city approvalStatus createdAt propertyCode'),
      Booking.find().sort({ createdAt: -1 }).limit(5).populate('property', 'title').select('tenantName status createdAt'),
    ]);

    const activities = [
      ...recentProperties.map((p) => ({
        id: `p-${p._id}`,
        type: 'property',
        text: `Listing "${p.title}" (${p.propertyCode}) is ${p.approvalStatus}`,
        createdAt: p.createdAt,
      })),
      ...recentBookings.map((b) => ({
        id: `b-${b._id}`,
        type: 'booking',
        text: `${b.tenantName} visit request for "${b.property?.title || 'property'}" — ${b.status}`,
        createdAt: b.createdAt,
      })),
      ...recentUsers.map((u) => ({
        id: `u-${u._id}`,
        type: 'user',
        text: `${u.fullName} registered as ${u.role}`,
        createdAt: u.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    return res.json({
      stats: {
        totalUsers,
        totalTenants,
        totalOwners,
        totalProperties,
        approvedProperties,
        pendingProperties,
        rejectedProperties,
        totalBookings,
        pendingVerifications,
        newGeneralEnquiries,
      },
      activities,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const search = (req.query.search || '').trim();
    const role = req.query.role;
    const filter = {};
    if (role && ['tenant', 'owner', 'admin'].includes(role)) filter.role = role;
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ users: users.map((u) => u.toSafeObject()) });
  } catch (err) {
    next(err);
  }
}

export async function updateUserByAdmin(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const { role, isActive } = req.body || {};
    if (role && ['tenant', 'owner', 'admin'].includes(role)) {
      user.role = role;
    }
    if (typeof isActive === 'boolean') {
      if (user._id.toString() === req.user._id.toString() && !isActive) {
        return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
      }
      user.isActive = isActive;
    }
    await user.save();

    return res.json({ message: 'User updated successfully.', user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

export async function deleteUserByAdmin(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    await Promise.all([
      Wishlist.deleteMany({ user: user._id }),
      Enquiry.deleteMany({ tenant: user._id }),
      user.deleteOne(),
    ]);
    return res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getVerifications(_req, res, next) {
  try {
    const owners = await User.find({
      role: 'owner',
      'ownerVerification.status': { $in: ['pending', 'approved', 'rejected'] },
    }).sort({ 'ownerVerification.submittedAt': -1, updatedAt: -1 });
    return res.json({ owners: owners.map((u) => u.toSafeObject()) });
  } catch (err) {
    next(err);
  }
}

export async function reviewVerification(req, res, next) {
  try {
    const { status, adminNotes } = req.body || {};
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const owner = await User.findById(req.params.userId);
    if (!owner || owner.role !== 'owner') {
      return res.status(404).json({ message: 'Property owner not found.' });
    }

    owner.ownerVerification.status = status;
    owner.ownerVerification.adminNotes = String(adminNotes || '').trim();
    owner.ownerVerification.reviewedAt = new Date();
    owner.ownerVerification.reviewedBy = req.user._id;
    await owner.save();

    await createNotification({
      userId: owner._id,
      type: 'verification',
      title: `Owner Verification ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message:
        status === 'approved'
          ? 'Your owner profile is approved! You can now publish property listings.'
          : `Your verification was rejected. ${owner.ownerVerification.adminNotes || ''}`.trim(),
      link: '/dashboard/owner?tab=verification',
    });

    return res.json({
      message: `Owner verification ${status}.`,
      owner: owner.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllPropertiesAdmin(req, res, next) {
  try {
    const filter = {};
    if (req.query.approvalStatus && ['pending', 'approved', 'rejected'].includes(req.query.approvalStatus)) {
      filter.approvalStatus = req.query.approvalStatus;
    }
    const properties = await Property.find(filter)
      .sort({ createdAt: -1 })
      .populate('owner', 'fullName email ownerVerification.status');
    return res.json({ properties });
  } catch (err) {
    next(err);
  }
}

export async function reviewPropertyAdmin(req, res, next) {
  try {
    const { approvalStatus, adminNotes } = req.body || {};
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'Invalid approval status.' });
    }

    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found.' });

    property.approvalStatus = approvalStatus;
    if (adminNotes !== undefined) property.adminNotes = String(adminNotes).trim();
    await property.save();

    await createNotification({
      userId: property.owner,
      type: 'property',
      title: `Listing ${approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)}`,
      message: `"${property.title}" has been ${approvalStatus} by an administrator.`,
      link: '/dashboard/owner?tab=properties',
    });

    return res.json({ message: `Property marked as ${approvalStatus}.`, property });
  } catch (err) {
    next(err);
  }
}

export async function getAllBookingsAdmin(_req, res, next) {
  try {
    const bookings = await Booking.find()
      .sort({ createdAt: -1 })
      .populate('property', 'title propertyCode city locality')
      .populate('tenant', 'fullName email phone')
      .populate('owner', 'fullName email phone');
    return res.json({ bookings });
  } catch (err) {
    next(err);
  }
}
