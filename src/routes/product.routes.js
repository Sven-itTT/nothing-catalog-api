import { Router } from 'express';
import * as controller from '../controllers/product.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { productSchema } from '../validators/schemas.js';

export const productRouter = Router();

const adminOnly = [requireAuth, requireRole('ADMIN')];

// Public reads
productRouter.get('/', controller.list);
productRouter.get('/:id', validateId, controller.getById);
productRouter.get('/:id/attributes', validateId, controller.listAttributes);

// Admin-only writes
productRouter.post('/', ...adminOnly, validateBody(productSchema), controller.create);
productRouter.patch('/:id', ...adminOnly, validateId, validateBody(productSchema, { partial: true }), controller.update);
productRouter.delete('/:id', ...adminOnly, validateId, controller.remove);
