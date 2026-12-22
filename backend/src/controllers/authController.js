import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please provide a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^[+]?[0-9\s-]{8,16}$/, 'Please provide a valid phone number'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(100),
    confirmPassword: z.string(),
    role: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid registration data.',
        errors: parsed.error.issues,
      });
    }

    const { fullName, email, phone, password, role } = parsed.data;
    const normalizedRole = role.toLowerCase();

    if (!['tenant', 'owner'].includes(normalizedRole)) {
      return res.status(403).json({
        message:
          'Only Tenant or Property Owner accounts can be created via public registration.',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      phone,
      passwordHash,
      role: normalizedRole,
      ownerVerification: {
        status: normalizedRole === 'owner' ? 'none' : 'none',
      },
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+passwordHash'
    );
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated by an administrator.',
      });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function adminLogin(req, res, next) {
  try {
    const { username, password } = req.body || {};
    const cleanUsername = String(username || '').trim();
    const cleanPassword = String(password || '');

    if (!cleanUsername || !cleanPassword) {
      return res.status(400).json({ message: 'Admin username and password are required.' });
    }

    const escaped = cleanUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const user = await User.findOne({
      username: new RegExp(`^${escaped}$`, 'i'),
    }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({ message: 'Invalid administrator username or password.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Only administrator accounts can authenticate here.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'This administrator account has been deactivated.',
      });
    }

    const valid = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid administrator username or password.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Administrator login successful.',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user.toSafeObject() });
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = ['fullName', 'phone', 'bio', 'preferredCity'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        req.user[key] = String(req.body[key]).trim();
      }
    }
    if (req.user.fullName.length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }
    await req.user.save();
    return res.json({
      message: 'Profile updated successfully.',
      user: req.user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New passwords do not match.' });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    user.mustChangePassword = false;
    await user.save();

    return res.json({
      message: 'Password changed successfully.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  return res.json({ message: 'Logged out successfully.' });
}
