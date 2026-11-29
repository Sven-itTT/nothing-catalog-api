import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.validated);
  res.status(201).json({ data: user });
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.login(req.validated);
  res.status(200).json({ data: session });
});

export const me = (req, res) => {
  res.status(200).json({ data: req.user });
};
