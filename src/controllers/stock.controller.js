import { asyncHandler } from '../utils/asyncHandler.js';
import * as stockService from '../services/stock.service.js';

export const list = asyncHandler(async (_req, res) => {
  res.status(200).json({ data: await stockService.listStock() });
});

export const getById = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await stockService.getStock(req.params.id) });
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await stockService.createStock(req.validated) });
});

export const update = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await stockService.updateStock(req.params.id, req.validated) });
});

export const remove = asyncHandler(async (req, res) => {
  res.status(200).json({ data: await stockService.deleteStock(req.params.id) });
});
