import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import logger from '../utils/logger.js';

// Ensure local uploads directory exists
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const isCloudinaryConfigured =
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_CLOUD_NAME !== 'mock_cloud' &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_KEY !== 'mock_api_key' &&
  process.env.CLOUDINARY_API_SECRET &&
  process.env.CLOUDINARY_API_SECRET !== 'mock_api_secret';

let storage;

if (isCloudinaryConfigured) {
  logger.info('Cloudinary credentials detected. Using Cloudinary storage.');
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  // Custom storage engine that uploads to Cloudinary using their SDK directly
  storage = new class CloudinaryStorage {
    async _handleFile(req, file, cb) {
      try {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'society_maintenance',
            resource_type: 'auto',
          },
          (error, result) => {
            if (error) {
              cb(error);
            } else {
              cb(null, {
                path: result.secure_url,
                filename: result.public_id,
              });
            }
          }
        );
        file.stream.pipe(stream);
      } catch (err) {
        cb(err);
      }
    }

    _removeFile(req, file, cb) {
      cloudinary.uploader.destroy(file.filename, (err, res) => {
        cb(err, res);
      });
    }
  }();
} else {
  logger.warn('Cloudinary credentials missing or mock. Falling back to local disk storage in ./uploads');
  // Local storage setup
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
  });
}

// File filter (images and PDFs only)
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images (jpeg, jpg, png, webp, gif) and PDFs are allowed.'));
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter,
});

export { cloudinary };
