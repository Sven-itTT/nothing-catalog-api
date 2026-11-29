import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { productRouter } from './product.routes.js';
import { categoryRouter } from './category.routes.js';
import { attributeRouter } from './attribute.routes.js';
import { stockRouter } from './stock.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'nothing-catalog-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/products', productRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/attributes', attributeRouter);
apiRouter.use('/stock', stockRouter);
