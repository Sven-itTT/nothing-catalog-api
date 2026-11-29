import { Router } from 'express';
import * as controller from '../controllers/stock.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { stockPatchSchema, stockSchema } from '../validators/schemas.js';

export const stockRouter = Router();

const adminOnly = [requireAuth, requireRole('ADMIN')];

// Stock is internal data: readable by any authenticated user, writable by admins only.
stockRouter.get('/', requireAuth, controller.list);
stockRouter.get('/:id', requireAuth, validateId, controller.getById);
stockRouter.post('/', ...adminOnly, validateBody(stockSchema), controller.create);
stockRouter.patch('/:id', ...adminOnly, validateId, validateBody(stockPatchSchema, { partial: true }), controller.update);
stockRouter.delete('/:id', ...adminOnly, validateId, controller.remove);
