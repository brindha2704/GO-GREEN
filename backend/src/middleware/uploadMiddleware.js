const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

// Ensure destination directories exist
const uploadDir = path.resolve(__dirname, '../../uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const categoryUploadDir = path.resolve(__dirname, '../../uploads/categories');
if (!fs.existsSync(categoryUploadDir)) {
  fs.mkdirSync(categoryUploadDir, { recursive: true });
}

// Storage configuration for products
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExt = rawExt === '.jpeg' ? '.jpg' : rawExt;
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `product-${uniqueSuffix}${safeExt}`);
  },
});

// Storage configuration for categories
const categoryStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(categoryUploadDir)) {
      fs.mkdirSync(categoryUploadDir, { recursive: true });
    }
    cb(null, categoryUploadDir);
  },
  filename: (req, file, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExt = rawExt === '.jpeg' ? '.jpg' : rawExt;
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `category-${uniqueSuffix}${safeExt}`);
  },
});

// File filter (extension and MIME-type validation)
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/jfif',
  'image/png',
  'image/x-png',
  'image/webp',
]);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);
  const isMimeAllowed = ALLOWED_MIME_TYPES.has(mime) || mime === 'application/octet-stream' || !mime;

  if (!isExtAllowed || !isMimeAllowed) {
    const error = new Error('Only JPG, JPEG, PNG, and WebP image formats are allowed.');
    error.code = 'INVALID_FILE_TYPE';
    return cb(error, false);
  }

  cb(null, true);
}

// Multer instance without fixed file size restriction
const upload = multer({
  storage,
  fileFilter,
});

const uploadCategory = multer({
  storage: categoryStorage,
  fileFilter,
});

/**
 * Validates the file content signature (Magic Bytes) for JPG, PNG, and WebP.
 * Deletes file and returns { valid: false, error } on failure.
 */
function verifyMagicBytes(filePath) {
  let fd = null;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    fd = null;

    if (bytesRead < 4) {
      throw new Error('File content too short to be a valid image.');
    }

    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
    const isPng =
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a;
    const isWebp =
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Ignore unlink error
      }
      return {
        valid: false,
        error:
          'Invalid file content: The uploaded file does not match a valid JPG, PNG, or WebP image signature.',
      };
    }
    return { valid: true };
  } catch (readErr) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // Ignore close error
      }
    }
    try {
      fs.unlinkSync(filePath);
    } catch {
      // Ignore unlink error
    }
    return {
      valid: false,
      error: 'Failed to verify uploaded image content signature.',
    };
  }
}

/**
 * Express middleware to handle single image upload on field 'image' for products
 * Includes magic bytes content signature verification.
 */
function uploadProductImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({
          success: false,
          error: `Upload error: ${err.message}`,
        });
      }
      return res.status(400).json({
        success: false,
        error: err.message || 'File upload failed.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please select an image file to upload (field name: "image").',
      });
    }

    const verification = verifyMagicBytes(req.file.path);
    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        error: verification.error,
      });
    }

    next();
  });
}

/**
 * Express middleware to handle multiple product images (up to 5) on field 'images' (or 'image')
 * Includes magic bytes content signature verification on each uploaded file.
 */
function uploadProductImages(req, res, next) {
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'image', maxCount: 5 },
  ])(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            success: false,
            error: 'You can upload a maximum of 5 images per product.',
          });
        }
        return res.status(400).json({
          success: false,
          error: `Upload error: ${err.message}`,
        });
      }
      return res.status(400).json({
        success: false,
        error: err.message || 'File upload failed.',
      });
    }

    const files = [
      ...(req.files?.images || []),
      ...(req.files?.image || []),
    ];

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please select at least one image file to upload.',
      });
    }

    if (files.length > 5) {
      for (const f of files) {
        try {
          fs.unlinkSync(f.path);
        } catch {
          // ignore unlink error
        }
      }
      return res.status(400).json({
        success: false,
        error: 'You can upload a maximum of 5 images per product.',
      });
    }

    for (const file of files) {
      const verification = verifyMagicBytes(file.path);
      if (!verification.valid) {
        for (const f of files) {
          try {
            fs.unlinkSync(f.path);
          } catch {
            // ignore unlink error
          }
        }
        return res.status(400).json({
          success: false,
          error: `Invalid file "${file.originalname}": ${verification.error}`,
        });
      }
    }

    req.verifiedFiles = files;
    next();
  });
}

/**
 * Express middleware to handle single image upload on field 'image' for categories
 * Includes magic bytes content signature verification.
 */
function uploadCategoryImage(req, res, next) {
  uploadCategory.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({
          success: false,
          error: `Upload error: ${err.message}`,
        });
      }
      return res.status(400).json({
        success: false,
        error: err.message || 'File upload failed.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please select an image file to upload (field name: "image").',
      });
    }

    const verification = verifyMagicBytes(req.file.path);
    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        error: verification.error,
      });
    }

    next();
  });
}

module.exports = {
  uploadProductImage,
  uploadProductImages,
  uploadCategoryImage,
  uploadDir,
  categoryUploadDir,
};

