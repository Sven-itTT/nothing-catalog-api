import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { config } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

// Verified when the email is unknown, so both failure paths cost about the same.
const DUMMY_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$A64vcS7qQ8pI4ES0w4ORGg$us0oPcs+rX3L/iQHcM3PIjACHw8M+JudyyixbuuRF1g';

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

export async function register({ name, email, password }) {
  const normalizedEmail = email.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) throw new HttpError(409, 'Email is already registered');

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await prisma.user.create({
    data: { name, email: normalizedEmail, passwordHash, role: 'USER' },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  return user;
}

export async function login({ email, password }) {
  const normalizedEmail = email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  const passwordHash = user ? user.passwordHash : DUMMY_HASH;
  const valid = await argon2.verify(passwordHash, password);

  if (!user || !valid) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresIn,
    user: publicUser(user),
  };
}
