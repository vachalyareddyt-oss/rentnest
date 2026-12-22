import dotenv from 'dotenv';
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  allowedOrigins: [
    ...(process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ],
  mongoUri: process.env.MONGO_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB !== 'false',
  jwtSecret: process.env.JWT_SECRET || 'rentnest_fallback_dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminUsername: (process.env.ADMIN_USERNAME || 'Shashank').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@rentnest.local').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminName: process.env.ADMIN_NAME || 'Shashank',
  uploadDriver: process.env.UPLOAD_DRIVER || 'local',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};
