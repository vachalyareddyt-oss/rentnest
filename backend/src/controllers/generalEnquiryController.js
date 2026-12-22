import { z } from 'zod';
import { GeneralEnquiry } from '../models/GeneralEnquiry.js';
import { User } from '../models/User.js';
import { createNotification } from '../services/notificationService.js';

const generalEnquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address'),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{8,16}$/, 'Please provide a valid phone number'),
  subject: z.string().trim().min(3, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2500),
});

export async function submitGeneralEnquiry(req, res, next) {
  try {
    const parsed = generalEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Please check all required fields.',
      });
    }

    const enquiry = await GeneralEnquiry.create(parsed.data);

    const admins = await User.find({ role: 'admin' }).select('_id');
    admins.forEach((a) =>
      createNotification({
        userId: a._id,
        type: 'enquiry',
        title: 'New General Enquiry',
        message: `${enquiry.fullName}: ${enquiry.subject}`,
        link: '/admin/dashboard?tab=enquiries',
      })
    );

    return res.status(201).json({
      message: 'Thank you! Your enquiry has been received. Our team will get back to you shortly.',
      enquiry,
    });
  } catch (err) {
    next(err);
  }
}

export async function getGeneralEnquiries(_req, res, next) {
  try {
    const enquiries = await GeneralEnquiry.find()
      .sort({ createdAt: -1 })
      .populate('handledBy', 'fullName email');
    return res.json({ enquiries });
  } catch (err) {
    next(err);
  }
}

export async function updateGeneralEnquiry(req, res, next) {
  try {
    const enquiry = await GeneralEnquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ message: 'General enquiry not found.' });

    const { status, adminNotes } = req.body || {};
    if (status && !['New', 'In Review', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }
    if (status) enquiry.status = status;
    if (adminNotes !== undefined) enquiry.adminNotes = String(adminNotes).trim();
    enquiry.handledBy = req.user._id;
    await enquiry.save();

    return res.json({ message: 'General enquiry updated.', enquiry });
  } catch (err) {
    next(err);
  }
}
