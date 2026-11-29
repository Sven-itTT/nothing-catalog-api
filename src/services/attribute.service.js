import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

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

export async function listAttributes({ productId } = {}) {
  return prisma.attribute.findMany({
    where: productId ? { productId } : undefined,
    orderBy: [{ productId: 'asc' }, { key: 'asc' }],
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
}

export async function getProductAttributes(productId) {
  return prisma.attribute.findMany({
    where: { productId },
    orderBy: { key: 'asc' },
  });
}

export async function getAttribute(id) {
  const attribute = await prisma.attribute.findUnique({
    where: { id },
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
  if (!attribute) throw new HttpError(404, 'Attribute not found');
  return attribute;
}

export async function createAttribute(data) {
  await assertProductExists(data.productId);
  return prisma.attribute.create({
    data,
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
}

export async function updateAttribute(id, data) {
  if (data.productId) await assertProductExists(data.productId);
  return prisma.attribute.update({
    where: { id },
    data,
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
}

export async function deleteAttribute(id) {
  await prisma.attribute.delete({ where: { id } });
  return { id, deleted: true };
}
