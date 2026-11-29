import { asyncHandler } from '../utils/asyncHandler.js';
import * as attributeService from '../services/attribute.service.js';

export const list = asyncHandler(async (req, res) => {
  const items = await attributeService.listAttributes({
    productId: req.query.productId,
  });
  res.status(200).json({ data: items });
});

export const getById = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await attributeService.getAttribute(req.params.id) });
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await attributeService.createAttribute(req.validated) });
});

export const update = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await attributeService.updateAttribute(req.params.id, req.validated) });
});

export const remove = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await attributeService.deleteAttribute(req.params.id) });
});
