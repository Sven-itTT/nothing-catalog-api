import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePagination } from '../utils/pagination.js';
import * as productService from '../services/product.service.js';
import * as attributeService from '../services/attribute.service.js';

export const list = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const result = await productService.listProducts({
    page,
    limit,
    categoryId: req.query.categoryId,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  });
  res.status(200).json(result);
});

export const getById = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(req.params.id);
  res.status(200).json({ data: product });
});

export const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.validated);
  res.status(201).json({ data: product });
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.validated);
  res.status(200).json({ data: product });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await productService.deleteProduct(req.params.id);
  res.status(200).json({ data: result });
});

export const listAttributes = asyncHandler(async (req, res) => {
  await productService.getProduct(req.params.id);
  const attributes = await attributeService.getProductAttributes(req.params.id);
  res.status(200).json({ data: attributes });
});
