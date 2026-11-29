import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

export async function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      createdAt: true,
      _count: { select: { products: true } },
    },
  });
}

export async function getCategory(id) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      products: {
        select: { id: true, slug: true, name: true, price: true },
        orderBy: { name: 'asc' },
      },
    },
  });
  if (!category) throw new HttpError(404, 'Category not found');
  return category;
}

export async function createCategory(data) {
  return prisma.category.create({ data });
}

export async function updateCategory(id, data) {
  return prisma.category.update({ where: { id }, data });
}

export async function deleteCategory(id) {
  await prisma.category.delete({ where: { id } });
  return { id, deleted: true };
}
