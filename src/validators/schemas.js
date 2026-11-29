import { EMAIL_RE, UUID_RE } from '../middleware/validate.js';

export const registerSchema = {
  name: { type: 'string', min: 2, max: 80 },
  email: { type: 'string', max: 160, pattern: EMAIL_RE },
  password: { type: 'string', min: 8, max: 128 },
};

export const loginSchema = {
  email: { type: 'string', max: 160, pattern: EMAIL_RE },
  password: { type: 'string', min: 1, max: 128 },
};

export const categorySchema = {
  slug: { type: 'string', min: 2, max: 80, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  name: { type: 'string', min: 2, max: 120 },
  description: { type: 'string', max: 2000, required: false },
};

export const productSchema = {
  slug: { type: 'string', min: 2, max: 80, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  name: { type: 'string', min: 2, max: 160 },
  description: { type: 'string', max: 4000, required: false },
  price: { type: 'number', min: 0, max: 100000000 },
  categoryId: { type: 'string', pattern: UUID_RE },
};

export const attributeSchema = {
  productId: { type: 'string', pattern: UUID_RE },
  key: { type: 'string', min: 1, max: 64, pattern: /^[a-z0-9_-]+$/ },
  value: { type: 'string', min: 1, max: 255 },
};

export const stockSchema = {
  productId: { type: 'string', pattern: UUID_RE },
  quantity: { type: 'number', integer: true, min: 0, max: 100000000 },
  reserved: { type: 'number', integer: true, min: 0, max: 100000000, required: false },
};

export const stockPatchSchema = {
  quantity: { type: 'number', integer: true, min: 0, max: 100000000 },
  reserved: { type: 'number', integer: true, min: 0, max: 100000000 },
};
