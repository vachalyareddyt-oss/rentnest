import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadsRoot = path.resolve(__dirname, '../../uploads');
export const imagesDir = path.join(uploadsRoot, 'images');
export const modelsDir = path.join(uploadsRoot, 'models');

[uploadsRoot, imagesDir, modelsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_MODEL_EXT = new Set(['.glb', '.gltf']);

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MODEL_EXT.has(ext) || file.fieldname === 'model3D') {
      cb(null, modelsDir);
    } else {
      cb(null, imagesDir);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    cb(null, `${safeBase}_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

function propertyFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'model3D') {
    if (!ALLOWED_MODEL_EXT.has(ext)) {
      return cb(new Error('Only .glb or .gltf 3D model files are supported.'));
    }
    return cb(null, true);
  }
  if (file.fieldname === 'images') {
    if (!ALLOWED_IMAGE_EXT.has(ext) || !ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, JPEG, PNG, or WEBP image files are allowed.'));
    }
    return cb(null, true);
  }
  return cb(new Error(`Unexpected upload field: ${file.fieldname}`));
}

export const propertyUpload = multer({
  storage,
  fileFilter: propertyFileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max (individual image size validated below)
    files: 9,
  },
}).fields([
  { name: 'images', maxCount: 8 },
  { name: 'model3D', maxCount: 1 },
]);

export function enforceImageSizeLimit(req, res, next) {
  const images = req.files?.images || [];
  const oversized = images.find((f) => f.size > 5 * 1024 * 1024);
  if (oversized) {
    // remove uploaded files from this request
    [...images, ...(req.files?.model3D || [])].forEach((f) => {
      try {
        if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
      } catch {
        // ignore cleanup error
      }
    });
    return res.status(400).json({
      message: `Image "${oversized.originalname}" exceeds the 5 MB limit.`,
    });
  }
  next();
}
