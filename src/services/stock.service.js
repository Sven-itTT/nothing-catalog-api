import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

const INCLUDE_PRODUCT = {
  product: { select: { id: true, name: true, slug: true } },
};

async function assertProductExists(productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (!product) {
    throw new HttpError(400, 'productId does not reference an existing product', {
      field: 'productId',
    });
  }
}

function assertBalance(quantity, reserved) {
  if (reserved > quantity) {
    throw new HttpError(400, 'reserved cannot be greater than quantity', {
      field: 'reserved',
    });
  }
  return { available: quantity - reserved };
}

export async function listStock() {
  const items = await prisma.stock.findMany({
    orderBy: { product: { name: 'asc' } },
    include: INCLUDE_PRODUCT,
  });
  return items.map((item) => ({ ...item, ...assertBalance(item.quantity, item.reserved) }));
}

export async function getStock(id) {
  const item = await prisma.stock.findUnique({ where: { id }, include: INCLUDE_PRODUCT });
  if (!item) throw new HttpError(404, 'Stock record not found');
  return { ...item, ...assertBalance(item.quantity, item.reserved) };
}

export async function createStock({ productId, quantity, reserved = 0 }) {
  await assertProductExists(productId);
  assertBalance(quantity, reserved);
  const item = await prisma.stock.create({
    data: { productId, quantity, reserved },
    include: INCLUDE_PRODUCT,
  });
  return { ...item, ...assertBalance(item.quantity, item.reserved) };
}

export async function updateStock(id, data) {
  const current = await prisma.stock.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, 'Stock record not found');

  const quantity = data.quantity ?? current.quantity;
  const reserved = data.reserved ?? current.reserved;
  assertBalance(quantity, reserved);

  const item = await prisma.stock.update({
    where: { id },
    data: { quantity, reserved },
    include: INCLUDE_PRODUCT,
  });
  return { ...item, ...assertBalance(item.quantity, item.reserved) };
}

export async function deleteStock(id) {
  await prisma.stock.delete({ where: { id } });
  return { id, deleted: true };
}
