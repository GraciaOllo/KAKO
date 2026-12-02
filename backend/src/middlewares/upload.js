import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { MAX_IMAGES } from '../models/Product.js';

export const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ALLOWED[file.mimetype]}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (req, file, cb) => {
    if (ALLOWED[file.mimetype]) return cb(null, true);
    const err = new Error('Format d\'image non accepté (JPEG, PNG ou WebP uniquement)');
    err.status = 400;
    cb(err);
  }
});

// Middleware : lit jusqu'à 6 fichiers dans le champ « images » (multipart/form-data)
export function uploadImages(req, res, next) {
  upload.array('images', MAX_IMAGES)(req, res, (err) => {
    if (err) {
      err.status = 400;
      if (err.code === 'LIMIT_FILE_SIZE') err.message = 'Image trop volumineuse (2 Mo maximum)';
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        err.message = `${MAX_IMAGES} images maximum`;
      }
      return next(err);
    }
    next();
  });
}

// Chemins publics (/uploads/xxx.jpg) des fichiers reçus
export const publicPaths = (files = []) => files.map((f) => `/uploads/${f.filename}`);

// Supprime des fichiers du disque (chemins publics ou objets multer) ; ignore les erreurs
export async function removeFiles(items = []) {
  await Promise.all(
    items.map(async (item) => {
      const name = path.basename(typeof item === 'string' ? item : item.filename);
      try {
        await fs.promises.unlink(path.join(UPLOAD_DIR, name));
      } catch {
        /* fichier déjà absent */
      }
    })
  );
}
