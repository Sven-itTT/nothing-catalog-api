import { Router } from 'express';
import * as controller from '../controllers/category.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { categorySchema } from '../validators/schemas.js';

export const categoryRouter = Router();

const adminOnly = [requireAuth, requireRole('ADMIN')];

categoryRouter.get('/', controller.list);
categoryRouter.get('/:id', validateId, controller.getById);
categoryRouter.post('/', ...adminOnly, validateBody(categorySchema), controller.create);
categoryRouter.patch('/:id', ...adminOnly, validateId, validateBody(categorySchema, { partial: true }), controller.update);
categoryRouter.delete('/:id', ...adminOnly, validateId, controller.remove);
