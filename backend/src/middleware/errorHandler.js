import multer from 'multer';

export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'Uploaded file is too large. Max size: 5 MB for images, 15 MB for 3D models.',
      });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid identifier format for ${err.path}.` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `A record with this ${field} already exists.`,
    });
  }

  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[Error]', err);
  }
  return res.status(status).json({
    message: err.message || 'An unexpected server error occurred.',
  });
}
