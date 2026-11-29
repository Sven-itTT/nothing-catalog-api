import { badRequest } from '../utils/httpError.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export { UUID_RE, EMAIL_RE };

/**
 * Centralised body validation. Unknown fields are rejected, so a client cannot
 * smuggle `role` or `passwordHash` into a request.
 */
export function validateBody(schema, { partial = false } = {}) {
  return (req, _res, next) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const errors = [];
    const value = {};

    const unknown = Object.keys(body).filter((key) => !(key in schema));
    if (unknown.length) {
      errors.push({ field: '_body', message: `Unexpected field(s): ${unknown.join(', ')}` });
    }

    for (const [field, rawRule] of Object.entries(schema)) {
      const rule = typeof rawRule === 'string' ? { type: rawRule } : rawRule;
      const type = rule.type || 'string';
      const present = Object.prototype.hasOwnProperty.call(body, field);
      const empty = !present || body[field] === null || body[field] === '';

      if (empty) {
        if (!partial && rule.required !== false) {
          errors.push({ field, message: `${field} is required` });
        }
        continue;
      }

      let input = body[field];

      if (type === 'string') {
        if (typeof input !== 'string') {
          errors.push({ field, message: `${field} must be a string` });
          continue;
        }
        input = input.trim();
        if (rule.min !== undefined && input.length < rule.min) {
          errors.push({ field, message: `${field} must be at least ${rule.min} characters` });
        }
        if (rule.max !== undefined && input.length > rule.max) {
          errors.push({ field, message: `${field} must be at most ${rule.max} characters` });
        }
        if (rule.pattern && !rule.pattern.test(input)) {
          errors.push({ field, message: `${field} has an invalid format` });
        }
        if (rule.enum && !rule.enum.includes(input)) {
          errors.push({ field, message: `${field} must be one of: ${rule.enum.join(', ')}` });
        }
      } else if (type === 'number') {
        const num = Number(input);
        if (typeof input === 'boolean' || !Number.isFinite(num)) {
          errors.push({ field, message: `${field} must be a number` });
          continue;
        }
        if (rule.integer && !Number.isInteger(num)) {
          errors.push({ field, message: `${field} must be an integer` });
        }
        if (rule.min !== undefined && num < rule.min) {
          errors.push({ field, message: `${field} must be >= ${rule.min}` });
        }
        if (rule.max !== undefined && num > rule.max) {
          errors.push({ field, message: `${field} must be <= ${rule.max}` });
        }
        input = num;
      }

      value[field] = input;
    }

    if (!partial && Object.keys(body).length === 0) {
      errors.push({ field: '_body', message: 'Request body is required' });
    }
    if (partial && Object.keys(value).length === 0) {
      errors.push({ field: '_body', message: 'At least one field is required' });
    }

    if (errors.length) return next(badRequest('Validation failed', errors));
    req.validated = value;
    next();
  };
}

export function validateId(req, _res, next) {
  if (!UUID_RE.test(req.params.id || '')) {
    return next(badRequest('Invalid id format', { field: 'id' }));
  }
  next();
}
