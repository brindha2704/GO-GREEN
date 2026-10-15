import coirMat1 from '../assets/images/coir-mat-1.jpg';
import coirMat2 from '../assets/images/coir-mat-2.jpg';
import coirMat3 from '../assets/images/coir-mat-3.jpg';
import coirMat4 from '../assets/images/coir-mat-4.jpg';

import coirPot1 from '../assets/images/coir-pot-1.jpg';
import coirPot2 from '../assets/images/coir-pot-2.jpg';
import coirPot3 from '../assets/images/coir-pot-3.jpg';
import coirPot4 from '../assets/images/coir-pot-4.jpg';

import coirRoll1 from '../assets/images/coir-roll-1.jpg';
import coirRoll2 from '../assets/images/coir-roll-2.jpg';
import coirRoll3 from '../assets/images/coir-roll-3.jpg';
import coirRoll4 from '../assets/images/coir-roll-4.jpg';

import coirLinear1 from '../assets/images/coir-linear-1.jpg';
import coirLinear2 from '../assets/images/coir-linear-2.jpg';
import coirLinear3 from '../assets/images/coir-linear-3.jpg';
import coirLinear4 from '../assets/images/coir-linear-4.jpg';

import { API_ORIGIN } from '../services/api';

const imageMap = {
  'coir-mat-1': coirMat1,
  'coir-mat-2': coirMat2,
  'coir-mat-3': coirMat3,
  'coir-mat-4': coirMat4,
  'coir-pot-1': coirPot1,
  'coir-pot-2': coirPot2,
  'coir-pot-3': coirPot3,
  'coir-pot-4': coirPot4,
  'coir-roll-1': coirRoll1,
  'coir-roll-2': coirRoll2,
  'coir-roll-3': coirRoll3,
  'coir-roll-4': coirRoll4,
  'coir-linear-1': coirLinear1,
  'coir-linear-2': coirLinear2,
  'coir-linear-3': coirLinear3,
  'coir-linear-4': coirLinear4,
};

/**
 * Resolves a database image string or URL to a valid asset URL.
 * Handles:
 * 1. Uploaded images (/uploads/products/...) -> prepends backend API_ORIGIN
 * 2. External HTTP/HTTPS/data URLs -> returns as-is
 * 3. Static bundled assets (/src/assets/images/... or coir-*) -> returns Vite bundled asset
 * 4. Missing/invalid paths -> returns coirMat1 fallback
 * @param {string} imgPath
 * @returns {string}
 */
export function resolveProductImage(imgPath) {
  if (!imgPath || typeof imgPath !== 'string' || !imgPath.trim()) return coirMat1;
  const trimmed = imgPath.trim();

  // 1. External full URLs, Base64 data URLs, or local Blob object URLs
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  const baseOrigin = API_ORIGIN || 'http://localhost:5000';

  // 2. Uploaded backend paths (e.g. /uploads/products/product-123.jpg or uploads/products/...)
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${baseOrigin}${cleanPath}`;
  }

  // 3. Standalone uploaded product filename stored in DB (e.g. product-179197...jpg)
  if (
    trimmed.startsWith('product-') &&
    (trimmed.endsWith('.jpg') || trimmed.endsWith('.png') || trimmed.endsWith('.webp') || trimmed.endsWith('.jpeg'))
  ) {
    return `${baseOrigin}/uploads/products/${trimmed}`;
  }

  // 4. Legacy static bundled assets in frontend/src/assets/images/
  const match = trimmed.match(/coir-[a-z]+-[0-9]+/i);
  if (match && imageMap[match[0].toLowerCase()]) {
    return imageMap[match[0].toLowerCase()];
  }

  // 5. Root-relative public assets (e.g. /logo.jpg, /vite.svg)
  if (trimmed.startsWith('/') && !trimmed.startsWith('/src/')) {
    return trimmed;
  }

  return coirMat1;
}

export function resolveImageGallery(imagesArray, fallbackImage) {
  let list;
  if (Array.isArray(imagesArray) && imagesArray.length > 0) {
    list = imagesArray
      .filter((img) => img && typeof img === 'string' && img.trim())
      .map((img) => resolveProductImage(img));
  } else if (fallbackImage) {
    list = [resolveProductImage(fallbackImage)];
  } else {
    list = [resolveProductImage(null)];
  }
  const uniqueList = Array.from(new Set(list));
  return uniqueList.length > 0 ? uniqueList : [resolveProductImage(null)];
}
