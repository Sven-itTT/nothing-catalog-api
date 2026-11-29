import { asyncHandler } from '../utils/asyncHandler.js';
import * as categoryService from '../services/category.service.js';

export const list = asyncHandler(async (_req, res) => {
  res.status(200).json({ data: await categoryService.listCategories() });
});

export const getById = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await categoryService.getCategory(req.params.id) });
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await categoryService.createCategory(req.validated) });
});

export const update = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await categoryService.updateCategory(req.params.id, req.validated) });
});

export const remove = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await categoryService.deleteCategory(req.params.id) });
});
