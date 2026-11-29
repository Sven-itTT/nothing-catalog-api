import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

const categories = [
  { slug: 'audio', name: 'Audio', description: 'Headphones and earbuds.' },
  { slug: 'wearables', name: 'Wearables', description: 'Watches and connected devices.' },
  { slug: 'phones', name: 'Phones', description: 'Nothing smartphones.' },
];

const products = [
  {
    slug: 'nothing-ear-2',
    name: 'Nothing Ear (2)',
    description: 'Wireless earbuds with adaptive noise cancellation and a transparent design.',
    price: 149.0,
    category: 'audio',
    stock: 42,
    reserved: 3,
    attributes: {
      driver: '11 mm custom dynamic',
      anc: 'Adaptive noise cancellation',
      battery: 'Up to 36 hours with case',
      connectivity: 'Bluetooth 5.3',
    },
  },
  {
    slug: 'nothing-headphone-1',
    name: 'Nothing Headphone (1)',
    description: 'Over-ear headphones with 40 mm drivers and a transparent shell.',
    price: 299.0,
    category: 'audio',
    stock: 18,
    reserved: 1,
    attributes: {
      driver: '40 mm custom dynamic',
      anc: 'Hybrid adaptive ANC',
      battery: 'Up to 80 hours',
      connectivity: 'Bluetooth 5.3 / 3.5 mm',
    },
  },
  {
    slug: 'nothing-watch-pro-2',
    name: 'Nothing Watch Pro 2',
    description: 'AMOLED smartwatch with GPS and a glyph interface.',
    price: 99.0,
    category: 'wearables',
    stock: 65,
    reserved: 5,
    attributes: {
      display: '1.43" AMOLED',
      battery: 'Up to 11 days',
      water_resistance: '5 ATM',
      connectivity: 'Bluetooth 5.3 / GPS',
    },
  },
  {
    slug: 'nothing-phone-2a-plus',
    name: 'Nothing Phone (2a) Plus',
    description: 'Smartphone with Glyph Interface and a MediaTek Dimensity processor.',
    price: 399.0,
    category: 'phones',
    stock: 24,
    reserved: 2,
    attributes: {
      display: '6.7" AMOLED 120 Hz',
      chipset: 'MediaTek Dimensity 7350 Pro',
      camera: '50 MP main / 50 MP front',
      charging: '50 W wired',
    },
  },
];

async function main() {
  const adminHash = await argon2.hash('Admin12345', { type: argon2.argon2id });
  const userHash = await argon2.hash('User12345', { type: argon2.argon2id });

  await prisma.user.upsert({
    where: { email: 'admin@nothing.local' },
    update: { name: 'Admin', passwordHash: adminHash, role: 'ADMIN' },
    create: { name: 'Admin', email: 'admin@nothing.local', passwordHash: adminHash, role: 'ADMIN' },
  });

  await prisma.user.upsert({
    where: { email: 'user@nothing.local' },
    update: { name: 'Demo User', passwordHash: userHash, role: 'USER' },
    create: { name: 'Demo User', email: 'user@nothing.local', passwordHash: userHash, role: 'USER' },
  });

  const categoryIds = {};
  for (const category of categories) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, description: category.description },
      create: category,
    });
    categoryIds[category.slug] = record.id;
  }

  for (const product of products) {
    const { attributes, category, stock, reserved, ...fields } = product;
    const record = await prisma.product.upsert({
      where: { slug: product.slug },
      update: { ...fields, categoryId: categoryIds[category] },
      create: { ...fields, categoryId: categoryIds[category] },
    });

    for (const [key, value] of Object.entries(attributes)) {
      await prisma.attribute.upsert({
        where: { productId_key: { productId: record.id, key } },
        update: { value },
        create: { productId: record.id, key, value },
      });
    }

    await prisma.stock.upsert({
      where: { productId: record.id },
      update: { quantity: stock, reserved },
      create: { productId: record.id, quantity: stock, reserved },
    });
  }

  console.log('Seed complete: 2 users, 3 categories, 4 products, attributes and stock.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
