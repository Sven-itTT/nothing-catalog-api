import { Router } from 'express';
import * as controller from '../controllers/attribute.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateId } from '../middleware/validate.js';
import { attributeSchema } from '../validators/schemas.js';

export const attributeRouter = Router();

const adminOnly = [requireAuth, requireRole('ADMIN')];

attributeRouter.get('/', controller.list);
attributeRouter.get('/:id', validateId, controller.getById);
attributeRouter.post('/', ...adminOnly, validateBody(attributeSchema), controller.create);
attributeRouter.patch('/:id', ...adminOnly, validateId, validateBody(attributeSchema, { partial: true }), controller.update);
attributeRouter.delete('/:id', ...adminOnly, validateId, controller.remove);
