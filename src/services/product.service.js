import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

const LIST_SELECT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  price: true,
  categoryId: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, slug: true, name: true } },
  _count: { select: { attributes: true } },
};

const DETAIL_INCLUDE = {
  category: { select: { id: true, slug: true, name: true } },
  attributes: { orderBy: { key: 'asc' } },
  stock: true,
};

async function assertCategoryExists(categoryId) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) {
    throw new HttpError(400, 'categoryId does not reference an existing category', {
      field: 'categoryId',
    });
  }
}

export async function listProducts({ page = 1, limit = 20, categoryId, search } = {}) {
  const where = {};
  if (categoryId) where.categoryId = categoryId;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      select: LIST_SELECT,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getProduct(id) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: DETAIL_INCLUDE,
  });
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
}

export async function createProduct(data) {
  await assertCategoryExists(data.categoryId);
  return prisma.product.create({
    data,
    include: DETAIL_INCLUDE,
  });
}

export async function updateProduct(id, data) {
  if (data.categoryId) await assertCategoryExists(data.categoryId);
  return prisma.product.update({
    where: { id },
    data,
    include: DETAIL_INCLUDE,
  });
}

export async function deleteProduct(id) {
  await prisma.product.delete({ where: { id } });
  return { id, deleted: true };
}
